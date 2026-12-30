import { Router } from "express";
import { RowDataPacket } from "mysql2";
import { query, exec } from "../db";
import { requireAuth, requireRole } from "../middleware/auth";
import { autoHindi, trMany, invalidateDictionary, asLang } from "../services/i18n";
import { bhashiniEnabled, bhashiniStatus } from "../services/bhashini";
import { sendMail, templates } from "../services/mail";
import { sendSms, smsTemplates } from "../services/sms";
import { kv } from "../redis";

import { config } from "../config";
import { archiveRow, restoreRow, listArchived, exportArchived, isArchivable, ARCHIVABLE } from "../utils/archive";
import { runMaintenance, lastMaintenance } from "../jobs/scheduler";

const router = Router();
router.use(requireAuth, requireRole("admin"));

/** URL-safe slug from a title or an admin-typed slug (ASCII only, so Hindi titles still need a typed slug). */
function slugify(s: string): string {
  return (s || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}

/** Dashboard counters. */
router.get("/stats", async (_req, res) => {
  const [users, vendors, animals, products, certs, orders, enquiries] = await Promise.all([
    query<RowDataPacket[]>("SELECT COUNT(*) c FROM users WHERE archived_at IS NULL"),
    query<RowDataPacket[]>("SELECT COUNT(*) c FROM vendors WHERE archived_at IS NULL"),
    query<RowDataPacket[]>("SELECT COUNT(*) c FROM animals WHERE archived_at IS NULL"),
    query<RowDataPacket[]>("SELECT COUNT(*) c FROM products WHERE archived_at IS NULL"),
    query<RowDataPacket[]>("SELECT COUNT(*) c FROM certificates"),
    query<RowDataPacket[]>("SELECT COUNT(*) c FROM orders"),
    query<RowDataPacket[]>("SELECT COUNT(*) c FROM enquiries"),
  ]);
  res.json({
    users: users[0].c, vendors: vendors[0].c, animals: animals[0].c, products: products[0].c,
    certificates: certs[0].c, orders: orders[0].c, enquiries: enquiries[0].c,
  });
});

/* -------- User management console (RBAC) -------- */
router.get("/users", async (_req, res) => {
  const rows = await query<RowDataPacket[]>(
    `SELECT id,role,name,email,phone,farm_name,district,state,points,membership,created_at
       FROM users WHERE archived_at IS NULL ORDER BY created_at DESC`
  );
  res.json(rows);
});

router.put("/users/:id/role", async (req, res) => {
  const { role } = req.body;
  if (!["buyer", "seller", "vet", "supplier", "admin"].includes(role))
    return res.status(400).json({ error: "Invalid role" });
  await exec("UPDATE users SET role=:role WHERE id=:id", { role, id: req.params.id });
  res.json({ ok: true });
});

/* -------- Vendor / supplier management (T&C: NDRI may suspend or remove) -------- */
router.get("/vendors", async (_req, res) => {
  const rows = await query<RowDataPacket[]>(
    `SELECT v.id, v.user_id, v.company_name, v.category, v.plan, v.gstin,
            v.subscription_status, v.subscription_expiry, v.status,
            v.support_phone, v.support_email, v.created_at,
            u.name AS director_name, u.phone, u.email,
            p.name AS plan_name, p.price AS plan_price,
            (SELECT COUNT(*) FROM products pr WHERE pr.supplier_id=v.user_id AND pr.archived_at IS NULL) AS product_count
       FROM vendors v JOIN users u ON u.id=v.user_id
       LEFT JOIN vendor_plans p ON p.plan_key=v.plan
      WHERE v.archived_at IS NULL
      ORDER BY v.created_at DESC`
  );
  res.json(rows);
});

/** Suspend or re-activate a vendor. Suspended vendors' products are hidden from the store. */
router.put("/vendors/:id/status", async (req, res) => {
  const { status } = req.body;
  if (!["active", "suspended"].includes(status)) return res.status(400).json({ error: "Invalid status" });
  const r = await exec("UPDATE vendors SET status=:status WHERE id=:id AND archived_at IS NULL", { status, id: req.params.id });
  if (!r.affectedRows) return res.status(404).json({ error: "Vendor not found" });
  res.json({ ok: true, status });
});

/** Remove a vendor: suspend (hides products), then archive the supplier account (10-year retention). */
router.delete("/vendors/:id", async (req, res) => {
  const rows = await query<RowDataPacket[]>("SELECT user_id FROM vendors WHERE id=:id AND archived_at IS NULL", { id: req.params.id });
  if (!rows.length) return res.status(404).json({ error: "Vendor not found" });
  await exec("UPDATE vendors SET status='suspended' WHERE id=:id", { id: req.params.id });
  await archiveRow("vendors", req.params.id, req.user!.id);
  await archiveRow("users", rows[0].user_id, req.user!.id);
  res.json({ ok: true, archived: true });
});

router.delete("/users/:id", async (req, res) => {
  if (Number(req.params.id) === req.user!.id)
    return res.status(400).json({ error: "You cannot delete your own account" });
  await archiveRow("users", req.params.id, req.user!.id); // soft: 10-year archival, restorable
  res.json({ ok: true, archived: true });
});

/**
 * Per-user activity drill-down: everything a user/seller/supplier/vendor has on
 * the portal — listed animals, listed products, enquiries (sent & received) and
 * orders (placed & received as a supplier). Powers the Admin "view details" panel.
 */
router.get("/users/:id/activity", async (req, res) => {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ error: "Invalid user id" });
  const users = await query<RowDataPacket[]>(
    `SELECT id,role,name,email,phone,farm_name,reg_id,district,state,points,membership,created_at
       FROM users WHERE id=:id`, { id });
  if (!users.length) return res.status(404).json({ error: "User not found" });
  const sk = `u:${id}`;
  const [vendor, animals, products, enquiriesSent, enquiriesReceived, ordersPlaced, ordersReceived] = await Promise.all([
    query<RowDataPacket[]>(
      `SELECT v.id, v.company_name, v.category, v.plan, v.status, v.subscription_status, v.subscription_expiry,
              p.name AS plan_name
         FROM vendors v LEFT JOIN vendor_plans p ON p.plan_key=v.plan
        WHERE v.user_id=:id AND v.archived_at IS NULL`, { id }),
    query<RowDataPacket[]>(
      `SELECT a.id, a.title, a.title_hi, a.breed, a.animal_type, a.price, a.status, a.in_deal, a.created_at,
              (SELECT COUNT(*) FROM enquiries e WHERE e.animal_id=a.id) AS enquiry_count
         FROM animals a WHERE a.seller_id=:id AND a.archived_at IS NULL ORDER BY a.created_at DESC`, { id }),
    query<RowDataPacket[]>(
      `SELECT id, name, name_hi, category, brand, price, mrp, unit, stock, image_url, created_at
         FROM products WHERE supplier_id=:id AND archived_at IS NULL ORDER BY created_at DESC`, { id }),
    query<RowDataPacket[]>(
      `SELECT e.id, e.message, e.offer_price, e.status, e.created_at,
              a.title AS animal_title, a.title_hi AS animal_title_hi, a.ear_tag,
              s.name AS seller_name, s.farm_name
         FROM enquiries e JOIN animals a ON a.id=e.animal_id JOIN users s ON s.id=e.seller_id
        WHERE e.buyer_id=:id ORDER BY e.created_at DESC`, { id }),
    query<RowDataPacket[]>(
      `SELECT e.id, e.message, e.offer_price, e.status, e.created_at,
              a.title AS animal_title, a.title_hi AS animal_title_hi, a.ear_tag,
              b.name AS buyer_name, b.phone AS buyer_phone
         FROM enquiries e JOIN animals a ON a.id=e.animal_id JOIN users b ON b.id=e.buyer_id
        WHERE e.seller_id=:id ORDER BY e.created_at DESC`, { id }),
    query<RowDataPacket[]>(
      `SELECT o.id, o.order_no, o.supplier, o.payment_method, o.total, o.status, o.created_at,
              (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id=o.id) AS item_count
         FROM orders o WHERE o.buyer_id=:id ORDER BY o.created_at DESC`, { id }),
    query<RowDataPacket[]>(
      `SELECT o.id, o.order_no, o.payment_method, o.total, o.status, o.created_at,
              u.name AS buyer_name, u.phone AS buyer_phone,
              (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id=o.id) AS item_count
         FROM orders o LEFT JOIN users u ON u.id=o.buyer_id
        WHERE o.supplier_key=:sk ORDER BY o.created_at DESC`, { sk }),
  ]);
  res.json({ user: users[0], vendor: vendor[0] || null, animals, products, enquiriesSent, enquiriesReceived, ordersPlaced, ordersReceived });
});

/* -------- Certificate approvals queue -------- */
router.get("/certificates", async (_req, res) => {
  const rows = await query<RowDataPacket[]>(
    `SELECT c.*, u.farm_name, u.name AS seller_name
       FROM certificates c JOIN users u ON u.id=c.seller_id
      ORDER BY FIELD(c.status,'applied','submitted','under_process','issued','rejected'), c.created_at DESC`
  );
  res.json(rows);
});

/* -------- Animals (every listing, any status — active/expired/inactive/sold) -------- */
router.get("/animals", async (_req, res) => {
  const rows = await query<RowDataPacket[]>(
    `SELECT a.id, a.title, a.title_hi, a.ear_tag, a.animal_type, a.breed, a.price, a.status,
            a.in_deal, a.expires_at, a.created_at, a.district, a.state,
            u.name AS seller_name, u.farm_name,
            (SELECT COUNT(*) FROM enquiries e WHERE e.animal_id=a.id) AS enquiry_count
       FROM animals a JOIN users u ON u.id=a.seller_id
      WHERE a.archived_at IS NULL
      ORDER BY a.created_at DESC`
  );
  res.json(rows);
});

const ANIMAL_STATUSES = ["active", "inactive", "sold"];
/** Admin overrides a listing's status (active refreshes the 15-day validity). */
router.put("/animals/:id/status", async (req, res) => {
  const status = String(req.body?.status || "");
  if (!ANIMAL_STATUSES.includes(status)) return res.status(400).json({ error: "Invalid status" });
  const set = status === "active"
    ? "status='active', sold_at=NULL, expires_at=DATE_ADD(CURDATE(),INTERVAL 15 DAY)"
    : status === "sold" ? "status='sold', sold_at=NOW()" : "status='inactive'";
  const r = await exec(`UPDATE animals SET ${set} WHERE id=:id AND archived_at IS NULL`, { id: req.params.id });
  if (!r.affectedRows) return res.status(404).json({ error: "Animal not found" });
  if (status === "sold")
    await exec("UPDATE enquiries SET status='closed' WHERE animal_id=:id AND status IN ('new','contacted','answered')", { id: req.params.id });
  await kv.del(`seo:cache:/animals/${req.params.id}`);
  res.json({ ok: true, status });
});
router.delete("/animals/:id", async (req, res) => {
  await archiveRow("animals", req.params.id, req.user!.id);
  await kv.del(`seo:cache:/animals/${req.params.id}`);
  res.json({ ok: true, archived: true });
});

/* -------- Products (every input/machinery item, with supplier & stock state) -------- */
router.get("/products", async (_req, res) => {
  const rows = await query<RowDataPacket[]>(
    `SELECT p.id, p.name, p.name_hi, p.category, p.brand, p.price, p.mrp, p.unit, p.stock, p.status, p.image_url, p.created_at,
            p.supplier_id, u.name AS supplier_name, u.farm_name,
            v.company_name, v.status AS vendor_status, v.subscription_status
       FROM products p
       LEFT JOIN users u ON u.id=p.supplier_id
       LEFT JOIN vendors v ON v.user_id=p.supplier_id AND v.archived_at IS NULL
      WHERE p.archived_at IS NULL
      ORDER BY p.created_at DESC`
  );
  res.json(rows);
});

const PRODUCT_STATUSES = ["active", "inactive"];
/** Admin pauses or re-activates any product (active = listed & orderable, inactive = hidden from the store). */
router.put("/products/:id/status", async (req, res) => {
  const status = String(req.body?.status || "");
  if (!PRODUCT_STATUSES.includes(status)) return res.status(400).json({ error: "Invalid status" });
  const r = await exec("UPDATE products SET status=:st WHERE id=:id AND archived_at IS NULL", { st: status, id: req.params.id });
  if (!r.affectedRows) return res.status(404).json({ error: "Product not found" });
  res.json({ ok: true, status });
});

/* -------- Orders (all input orders across the portal) -------- */
router.get("/orders", async (_req, res) => {
  const rows = await query<RowDataPacket[]>(
    `SELECT o.id,o.order_no,o.buyer_id,o.phone,o.payment_method,o.supplier,o.supplier_key,
            o.subtotal,o.gst,o.delivery_fee,o.total,o.status,o.created_at,
            u.name AS buyer_name,
            (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id=o.id) AS item_count
       FROM orders o LEFT JOIN users u ON u.id=o.buyer_id
      ORDER BY o.created_at DESC`
  );
  res.json(rows);
});

const ORDER_STATUSES = ["placed", "confirmed", "dispatched", "delivered", "cancelled"];
/** Admin overrides an order's fulfilment status. */
router.put("/orders/:id/status", async (req, res) => {
  const status = String(req.body?.status || "");
  if (!ORDER_STATUSES.includes(status)) return res.status(400).json({ error: "Invalid status" });
  const r = await exec("UPDATE orders SET status=:st WHERE id=:id", { st: status, id: req.params.id });
  if (!r.affectedRows) return res.status(404).json({ error: "Order not found" });
  // Notify the buyer, and the supplier who fulfils the order, of the status change.
  const rows = await query<RowDataPacket[]>(
    "SELECT o.order_no, o.phone, o.supplier_key, u.email, u.phone AS user_phone, u.lang FROM orders o JOIN users u ON u.id=o.buyer_id WHERE o.id=:id",
    { id: req.params.id }
  );
  if (rows.length) {
    const o = rows[0];
    const bl = asLang(o.lang);
    if (o.email) sendMail(o.email, templates.orderStatus(o.order_no, status, bl));
    sendSms(o.phone || o.user_phone, smsTemplates.orderStatus(o.order_no, status, bl));
    // The supplier is a user account only when supplier_key is 'u:<id>' (otherwise it is a brand).
    const supplierId = String(o.supplier_key || "").startsWith("u:") ? Number(o.supplier_key.slice(2)) : 0;
    if (supplierId) {
      const sup = await query<RowDataPacket[]>("SELECT email, phone, lang FROM users WHERE id=:id AND archived_at IS NULL", { id: supplierId });
      if (sup.length) {
        const sl = asLang(sup[0].lang);
        if (sup[0].email) sendMail(sup[0].email, templates.orderStatusSupplier(o.order_no, status, sl));
        sendSms(sup[0].phone, smsTemplates.orderStatusSupplier(o.order_no, status, sl));
      }
    }
  }
  res.json({ ok: true, status });
});

/* -------- Enquiries (all buyer→seller animal enquiries) -------- */
router.get("/enquiries", async (_req, res) => {
  const rows = await query<RowDataPacket[]>(
    `SELECT e.id,e.animal_id,e.message,e.offer_price,e.status,e.created_at,
            a.title AS animal_title, a.title_hi AS animal_title_hi, a.ear_tag,
            b.name AS buyer_name, b.phone AS buyer_phone, b.district AS buyer_district, b.state AS buyer_state,
            s.name AS seller_name, s.farm_name
       FROM enquiries e
       JOIN animals a ON a.id=e.animal_id
       JOIN users b ON b.id=e.buyer_id
       JOIN users s ON s.id=e.seller_id
      ORDER BY e.created_at DESC`
  );
  res.json(rows);
});

const ENQUIRY_STATUSES = ["new", "contacted", "answered", "closed"];
/** Admin overrides an enquiry's status. */
router.put("/enquiries/:id/status", async (req, res) => {
  const status = String(req.body?.status || "");
  if (!ENQUIRY_STATUSES.includes(status)) return res.status(400).json({ error: "Invalid status" });
  const r = await exec("UPDATE enquiries SET status=:st WHERE id=:id", { st: status, id: req.params.id });
  if (!r.affectedRows) return res.status(404).json({ error: "Enquiry not found" });
  // Notify the buyer who sent the enquiry, and the seller who received it, of the status change.
  const rows = await query<RowDataPacket[]>(
    `SELECT a.title,
            b.email AS buyer_email, b.phone AS buyer_phone, b.lang AS buyer_lang,
            s.email AS seller_email, s.phone AS seller_phone, s.lang AS seller_lang
       FROM enquiries e JOIN animals a ON a.id=e.animal_id
       JOIN users b ON b.id=e.buyer_id JOIN users s ON s.id=e.seller_id
      WHERE e.id=:id`,
    { id: req.params.id }
  );
  if (rows.length) {
    const e = rows[0];
    const bl = asLang(e.buyer_lang);
    if (e.buyer_email) sendMail(e.buyer_email, templates.enquiryStatus(e.title, status, bl));
    sendSms(e.buyer_phone, smsTemplates.enquiryStatus(e.title, status, bl));
    const sl = asLang(e.seller_lang);
    if (e.seller_email) sendMail(e.seller_email, templates.enquiryStatusSeller(e.title, status, sl));
    sendSms(e.seller_phone, smsTemplates.enquiryStatusSeller(e.title, status, sl));
  }
  res.json({ ok: true, status });
});

/* -------- CMS: Latest Updates ticker -------- */
router.post("/updates", async (req, res) => {
  const { text, text_hi, posted_on } = await autoHindi(req.body, ["text"]);
  if (!text) return res.status(400).json({ error: "text required" });
  const r = await exec(
    "INSERT INTO updates (text,text_hi,posted_on) VALUES (:t,:th,:d)",
    { t: text, th: text_hi || null, d: posted_on || new Date().toISOString().slice(0, 10) }
  );
  res.status(201).json({ id: r.insertId });
});

router.delete("/updates/:id", async (req, res) => {
  await archiveRow("updates", req.params.id, req.user!.id);
  res.json({ ok: true, archived: true });
});

/* -------- CMS: Products (inputs) -------- */
router.post("/products", async (req, res) => {
  const b = await autoHindi(req.body, ["name", "description", "unit", "payment_info"]);
  const cols = ["name", "name_hi", "category", "brand", "supplier_url", "payment_info", "payment_info_hi", "price", "mrp", "unit", "unit_hi", "rating", "rating_count", "stock", "batch", "image_url", "description", "description_hi"]
    .filter((f) => b[f] !== undefined);
  const r = await exec(
    `INSERT INTO products (${cols.join(",")}) VALUES (${cols.map((c) => ":" + c).join(",")})`,
    Object.fromEntries(cols.map((c) => [c, b[c]]))
  );
  res.status(201).json({ id: r.insertId });
});

router.delete("/products/:id", async (req, res) => {
  await archiveRow("products", req.params.id, req.user!.id);
  res.json({ ok: true, archived: true });
});

/* -------- CMS: site copy, research tiles, FAQs, pages -------- */
router.get("/content", async (_req, res) => {
  res.json(await query<RowDataPacket[]>("SELECT * FROM site_content ORDER BY k"));
});
router.put("/content/:k", async (req, res) => {
  const { v, v_hi } = await autoHindi(req.body, ["v"]);
  await exec(
    "INSERT INTO site_content (k,v,v_hi) VALUES (:k,:v,:v_hi) ON DUPLICATE KEY UPDATE v=VALUES(v), v_hi=VALUES(v_hi)",
    { k: req.params.k, v: v ?? "", v_hi: v_hi ?? null }
  );
  res.json({ ok: true });
});
/** Bulk upsert UI translations: { items: [{ en, hi }] } */
router.put("/translations", async (req, res) => {
  const items: { en: string; hi: string }[] = Array.isArray(req.body?.items) ? req.body.items : [];
  for (const it of items) {
    if (!it?.en) continue;
    await exec("INSERT INTO ui_translations (en,hi) VALUES (:en,:hi) ON DUPLICATE KEY UPDATE hi=VALUES(hi)", { en: String(it.en).slice(0, 400), hi: String(it.hi ?? "") });
  }
  invalidateDictionary();
  res.json({ ok: true, count: items.length });
});
router.delete("/translations", async (req, res) => {
  await exec("DELETE FROM ui_translations WHERE en=:en", { en: String(req.body?.en || "") });
  invalidateDictionary();
  res.json({ ok: true });
});
/** Bhashini: fill every dictionary row that still has no Hindi. */
router.post("/translations/auto", async (_req, res) => {
  if (!bhashiniEnabled()) return res.status(503).json({ error: "Bhashini is not configured", ...bhashiniStatus() });
  const rows = await query<RowDataPacket[]>("SELECT en FROM ui_translations WHERE hi='' LIMIT 500");
  const hi = await trMany(rows.map((r) => r.en), "hi");
  let filled = 0;
  for (let i = 0; i < rows.length; i++) {
    if (hi[i] && hi[i] !== rows[i].en) { await exec("UPDATE ui_translations SET hi=:hi WHERE en=:en", { hi: hi[i], en: rows[i].en }); filled++; }
  }
  invalidateDictionary();
  res.json({ ok: true, filled, remaining: rows.length - filled, ...bhashiniStatus() });
});
/** Bhashini: fill the empty *_hi columns of every CMS / listing table. */
const BACKFILL: Array<[string, string, string]> = [
  ["animals", "title", "title_hi"], ["animals", "description", "description_hi"],
  ["products", "name", "name_hi"], ["products", "description", "description_hi"], ["products", "unit", "unit_hi"], ["products", "payment_info", "payment_info_hi"],
  ["product_categories", "description", "description_hi"],
  ["static_pages", "title", "title_hi"], ["static_pages", "body", "body_hi"],
  ["faqs", "question", "question_hi"], ["faqs", "answer", "answer_hi"],
  ["updates", "text", "text_hi"], ["research_centres", "title", "title_hi"],
  ["kms_resources", "title", "title_hi"], ["kms_resources", "description", "description_hi"], ["kms_resources", "body", "body_hi"],
  ["breeds", "name", "name_hi"], ["regions", "state", "state_hi"], ["site_content", "v", "v_hi"],
];
router.post("/i18n/backfill", async (_req, res) => {
  if (!bhashiniEnabled()) return res.status(503).json({ error: "Bhashini is not configured", ...bhashiniStatus() });
  const report: Record<string, number> = {};
  for (const [table, en, hi] of BACKFILL) {
    const pk = table === "site_content" ? "k" : "id";
    let rows: RowDataPacket[] = [];
    try {
      rows = await query<RowDataPacket[]>(
        `SELECT ${pk} AS pk, ${en} AS src FROM ${table} WHERE (${hi} IS NULL OR ${hi}='') AND ${en} IS NOT NULL AND ${en}<>'' LIMIT 200`);
    } catch { continue; }
    if (!rows.length) continue;
    const out = await trMany(rows.map((r) => r.src), "hi");
    let n = 0;
    for (let i = 0; i < rows.length; i++) {
      if (out[i] && out[i] !== rows[i].src) { await exec(`UPDATE ${table} SET ${hi}=:v WHERE ${pk}=:pk`, { v: out[i], pk: rows[i].pk }); n++; }
    }
    if (n) report[`${table}.${hi}`] = n;
  }
  res.json({ ok: true, filled: report, ...bhashiniStatus() });
});

router.post("/research-centres", async (req, res) => {
  const { title, title_hi, image_url, link, sort_order } = await autoHindi(req.body, ["title"]);
  const r = await exec(
    "INSERT INTO research_centres (title,title_hi,image_url,link,sort_order) VALUES (:title,:title_hi,:image_url,:link,:sort_order)",
    { title, title_hi: title_hi || null, image_url: image_url || null, link: link || null, sort_order: sort_order || 0 }
  );
  res.status(201).json({ id: r.insertId });
});
router.delete("/research-centres/:id", async (req, res) => {
  await archiveRow("research_centres", req.params.id, req.user!.id); res.json({ ok: true, archived: true });
});
/* -------- CMS: Knowledge Management (KMS) resources -------- */
router.post("/kms", async (req, res) => {
  const b = await autoHindi(req.body, ["title", "description", "body"]);
  const kinds = ["blog", "audio", "video", "guide"];
  if (!b.title) return res.status(400).json({ error: "title required" });
  const slug = slugify(b.slug || (b.body ? b.title : ""));  // on-site article page when a slug (or a body to build one) is given
  const r = await exec(
    `INSERT INTO kms_resources (kind,slug,title,title_hi,description,description_hi,body,body_hi,url,image_url,published_on,sort_order)
     VALUES (:kind,:slug,:title,:title_hi,:description,:description_hi,:body,:body_hi,:url,:image_url,:published_on,:sort_order)`,
    {
      kind: kinds.includes(b.kind) ? b.kind : "blog", slug: slug || null, title: b.title, title_hi: b.title_hi || null,
      description: b.description || null, description_hi: b.description_hi || null, body: b.body || null, body_hi: b.body_hi || null,
      url: b.url || null, image_url: b.image_url || null,
      published_on: b.published_on || new Date().toISOString().slice(0, 10), sort_order: Number(b.sort_order) || 0,
    }
  );
  res.status(201).json({ id: r.insertId });
});
router.put("/kms/:id", async (req, res) => {
  const b = await autoHindi(req.body, ["title", "description", "body"]);
  if (b.slug !== undefined) b.slug = slugify(b.slug) || null;
  const cols = ["kind", "slug", "title", "title_hi", "description", "description_hi", "body", "body_hi", "url", "image_url", "published_on", "sort_order"].filter((c) => b[c] !== undefined);
  if (!cols.length) return res.status(400).json({ error: "Nothing to update" });
  await exec(`UPDATE kms_resources SET ${cols.map((c) => `${c}=:${c}`).join(",")} WHERE id=:id`,
    { ...Object.fromEntries(cols.map((c) => [c, b[c] === "" ? null : b[c]])), id: req.params.id });
  res.json({ ok: true });
});
router.delete("/kms/:id", async (req, res) => {
  await archiveRow("kms_resources", req.params.id, req.user!.id); res.json({ ok: true, archived: true });
});

router.post("/faqs", async (req, res) => {
  const { question, question_hi, answer, answer_hi, sort_order } = await autoHindi(req.body, ["question", "answer"]);
  const r = await exec(
    "INSERT INTO faqs (question,question_hi,answer,answer_hi,sort_order) VALUES (:question,:question_hi,:answer,:answer_hi,:sort_order)",
    { question, question_hi: question_hi || null, answer, answer_hi: answer_hi || null, sort_order: sort_order || 0 }
  );
  res.status(201).json({ id: r.insertId });
});
router.delete("/faqs/:id", async (req, res) => {
  await archiveRow("faqs", req.params.id, req.user!.id); res.json({ ok: true, archived: true });
});

/* -------- Archive (10-year retention) + maintenance job -------- */
router.get("/archive", async (_req, res) => {
  res.json({ items: await listArchived(), types: Object.fromEntries(Object.entries(ARCHIVABLE).map(([k, v]) => [k, v.ui])), retention_years: config.maintenance.retentionYears });
});
router.post("/archive/:table/:id/restore", async (req, res) => {
  if (!isArchivable(req.params.table)) return res.status(400).json({ error: "Unknown archive type" });
  const ok = await restoreRow(req.params.table, req.params.id);
  if (!ok) return res.status(404).json({ error: "Archived record not found" });
  res.json({ ok: true });
});
router.get("/archive/export", async (_req, res) => {
  const data = await exportArchived();
  res.setHeader("Content-Disposition", `attachment; filename="dhenuhaat-archive-${new Date().toISOString().slice(0, 10)}.json"`);
  res.json({ exported_at: new Date().toISOString(), retention_years: config.maintenance.retentionYears, ...data });
});
router.get("/jobs", async (_req, res) => {
  res.json({ last: await lastMaintenance(), interval_minutes: config.maintenance.intervalMinutes, retention_years: config.maintenance.retentionYears });
});
router.post("/jobs/run", async (_req, res) => {
  const r = await runMaintenance("manual");
  if (!r) return res.status(409).json({ error: "Maintenance is already running" });
  res.json(r);
});
router.put("/pages/:slug", async (req, res) => {
  const { title, title_hi, body, body_hi } = await autoHindi(req.body, ["title", "body"]);
  await exec(
    `INSERT INTO static_pages (slug,title,title_hi,body,body_hi) VALUES (:slug,:title,:title_hi,:body,:body_hi)
     ON DUPLICATE KEY UPDATE title=VALUES(title), title_hi=VALUES(title_hi), body=VALUES(body), body_hi=VALUES(body_hi)`,
    { slug: req.params.slug, title, title_hi: title_hi || null, body, body_hi: body_hi || null }
  );
  res.json({ ok: true });
});

export default router;
