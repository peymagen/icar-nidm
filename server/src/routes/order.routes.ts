import { Router } from "express";
import { RowDataPacket } from "mysql2";
import { query, exec } from "../db";
import { requireAuth } from "../middleware/auth";
import { sendMail, templates } from "../services/mail";
import { asLang } from "../services/i18n";
import { sendSms, smsTemplates } from "../services/sms";

const router = Router();

/**
 * Place an input order. Ordering + COD is allowed ONLY for inputs/machinery.
 * `items` = [{ product_id, qty }]. GST 5% + flat delivery fee.
 */
router.post("/", requireAuth, async (req, res) => {
  const { items, address, phone, gps_photo, gps_lat, gps_lon } = req.body;
  // No money is collected on the portal for inputs: COD, or paid directly to the supplier by the method the supplier states.
  const payment_method: "cod" | "supplier" = req.body.payment_method === "supplier" ? "supplier" : "cod";
  if (!Array.isArray(items) || items.length === 0)
    return res.status(400).json({ error: "No items" });

  const ids = items.map((i: any) => Number(i.product_id));
  const products = await query<RowDataPacket[]>(
    `SELECT p.id, p.name, p.price, p.brand, p.supplier_id, COALESCE(u.farm_name, u.name, p.brand) AS supplier_name
       FROM products p LEFT JOIN users u ON u.id=p.supplier_id
      WHERE p.archived_at IS NULL AND p.id IN (${ids.map(() => "?").join(",")})`,
    ids
  );
  const pmap = new Map(products.map((p) => [p.id, p]));
  // Per-supplier grouping (client decision, CONFLICTS §B.7): every supplier fulfils and collects payment
  // separately, so one order may only contain products of one supplier (supplier account, else brand).
  const keyOf = (p: RowDataPacket) => (p.supplier_id ? `u:${p.supplier_id}` : `b:${p.brand || ""}`);
  const keys = new Set(products.map(keyOf));
  if (keys.size > 1) return res.status(400).json({ error: "All items in one order must be from the same supplier" });
  const supplier_key = products[0] ? keyOf(products[0]) : null;
  const supplier = products[0]?.supplier_name || products[0]?.brand || null;

  let subtotal = 0;
  const lines = items
    .map((i: any) => {
      const prod = pmap.get(Number(i.product_id));
      if (!prod) return null;
      const qty = Math.max(1, Number(i.qty) || 1);
      subtotal += prod.price * qty;
      return { product_id: prod.id, name: prod.name, qty, price: prod.price };
    })
    .filter(Boolean) as any[];

  if (!lines.length) return res.status(400).json({ error: "No valid items" });

  const cfg = await query<RowDataPacket[]>(
    "SELECT k, v FROM site_content WHERE k IN ('order.gst_percent','order.delivery_fee')"
  );
  const cmap = Object.fromEntries(cfg.map((r) => [r.k, Number(r.v)]));
  const gst = Math.round(subtotal * ((cmap["order.gst_percent"] ?? 5) / 100));
  const delivery = cmap["order.delivery_fee"] ?? 150;
  const total = subtotal + gst + delivery;
  const orderNo = "NDRI-ORD-" + Math.floor(10000 + Math.random() * 89999);

  const r = await exec(
    `INSERT INTO orders (order_no,buyer_id,address,phone,gps_photo,gps_lat,gps_lon,payment_method,supplier,supplier_key,subtotal,gst,delivery_fee,total,status)
     VALUES (:no,:bid,:addr,:phone,:gps,:lat,:lon,:pm,:supplier,:skey,:sub,:gst,:del,:tot,'placed')`,
    {
      no: orderNo, bid: req.user!.id, addr: address || null, phone: phone || null,
      gps: gps_photo || null, lat: gps_lat ?? null, lon: gps_lon ?? null, pm: payment_method, supplier, skey: supplier_key, sub: subtotal, gst, del: delivery, tot: total,
    }
  );
  for (const l of lines) {
    await exec(
      "INSERT INTO order_items (order_id,product_id,name,qty,price) VALUES (:oid,:pid,:name,:qty,:price)",
      { oid: r.insertId, pid: l.product_id, name: l.name, qty: l.qty, price: l.price }
    );
  }

  const me = await query<RowDataPacket[]>("SELECT email, phone, lang FROM users WHERE id=:id", { id: req.user!.id });
  const bl = asLang(me[0]?.lang);
  if (me[0]?.email) sendMail(me[0].email, templates.order(orderNo, total, bl, payment_method));
  sendSms(phone || me[0]?.phone, smsTemplates.order(orderNo, total, bl, payment_method));

  res.status(201).json({ id: r.insertId, order_no: orderNo, supplier, subtotal, gst, delivery, total });
});

/** Buyer's orders. */
router.get("/mine", requireAuth, async (req, res) => {
  const orders = await query<RowDataPacket[]>(
    "SELECT id,order_no,buyer_id,address,phone,gps_lat,gps_lon,payment_method,supplier,supplier_key,subtotal,gst,delivery_fee,total,status,created_at, (gps_photo IS NOT NULL) AS has_photo FROM orders WHERE buyer_id=:id ORDER BY created_at DESC",
    { id: req.user!.id }
  );
  for (const o of orders as any[]) {
    o.items = await query<RowDataPacket[]>(
      "SELECT * FROM order_items WHERE order_id=:oid", { oid: o.id }
    );
  }
  res.json(orders);
});

export default router;
