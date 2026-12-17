import { Router } from "express";
import { RowDataPacket } from "mysql2";
import { query, exec } from "../db";
import { requireAuth, requireRole } from "../middleware/auth";
import { autoHindi } from "../services/i18n";
import { archiveRow } from "../utils/archive";

const router = Router();

const CATEGORIES = ["feed", "veterinary", "equipment", "other"];
// Fields a vendor may set on their own product.
const PRODUCT_COLS = [
  "name", "name_hi", "category", "brand", "price", "mrp", "unit", "unit_hi",
  "stock", "batch", "image_url", "description", "description_hi",
  "payment_info", "payment_info_hi", "supplier_url",
];

/** The current supplier's vendor row, or null. Admins have no vendor row (returns null). */
async function myVendor(userId: number) {
  const rows = await query<RowDataPacket[]>(
    "SELECT category, company_name, upi, subscription_status FROM vendors WHERE user_id=:uid AND archived_at IS NULL",
    { uid: userId }
  );
  return rows[0] || null;
}

/** Browse inputs & machinery. Filter by category, min rating, search; sort. */
router.get("/", async (req, res) => {
  const { category, minRating, q, sort = "recommended", page = "1", limit = "12", supplier_id, brand } =
    req.query as Record<string, string>;
  const where: string[] = [
    "archived_at IS NULL",
    // hide products of suspended vendors (admin action; T&C point 5)
    "(supplier_id IS NULL OR supplier_id NOT IN (SELECT user_id FROM vendors WHERE status='suspended' AND archived_at IS NULL))",
  ];
  const p: any = {};
  // same-supplier picker at checkout: products of one supplier account, or of one brand when no account is linked
  if (supplier_id) { where.push("supplier_id=:sid"); p.sid = +supplier_id; }
  else if (brand) { where.push("brand=:brand AND supplier_id IS NULL"); p.brand = brand; }
  if (category) { where.push("category=:category"); p.category = category; }
  if (minRating && !isNaN(+minRating)) { where.push("rating>=:minRating"); p.minRating = +minRating; }
  if (q) { where.push("(name LIKE :q OR brand LIKE :q)"); p.q = `%${q}%`; }

  const order =
    sort === "price_low" ? "price ASC" :
    sort === "price_high" ? "price DESC" :
    sort === "rating" ? "rating DESC" :
    "rating_count DESC";

  const lim = Math.min(+limit || 12, 48);
  const off = ((+page || 1) - 1) * lim;
  p.lim = lim; p.off = off;

  const rows = await query<RowDataPacket[]>(
    `SELECT * FROM products WHERE ${where.join(" AND ")} ORDER BY ${order} LIMIT :lim OFFSET :off`, p
  );
  const c = await query<RowDataPacket[]>(
    `SELECT COUNT(*) AS c FROM products WHERE ${where.join(" AND ")}`, p
  );
  res.json({ data: rows, total: c[0].c });
});

router.get("/categories", async (_req, res) => {
  const rows = await query<RowDataPacket[]>(
    `SELECT c.slug, c.label, c.label_hi, c.description, c.description_hi, c.icon, c.sort_order,
            CASE WHEN c.slug='animals'
                 THEN (SELECT COUNT(*) FROM animals a WHERE a.status='active' AND a.archived_at IS NULL)
                 ELSE (SELECT COUNT(*) FROM products p WHERE p.category=c.slug AND p.archived_at IS NULL) END AS count
       FROM product_categories c ORDER BY c.sort_order`
  );
  res.json(rows);
});

/** Supplier's own catalogue (incl. out-of-stock), newest first. */
router.get("/mine", requireAuth, requireRole("supplier", "admin"), async (req, res) => {
  const rows = await query<RowDataPacket[]>(
    "SELECT * FROM products WHERE supplier_id=:sid AND archived_at IS NULL ORDER BY created_at DESC",
    { sid: req.user!.id }
  );
  res.json(rows);
});

/** Create a product. Supplier must have an active subscription to publish. */
router.post("/", requireAuth, requireRole("supplier", "admin"), async (req, res) => {
  const vendor = await myVendor(req.user!.id);
  if (req.user!.role === "supplier") {
    if (!vendor) return res.status(403).json({ error: "Vendor profile not found" });
    if (vendor.subscription_status !== "active")
      return res.status(402).json({ error: "An active subscription is required to publish products", subscription_required: true });
  }
  const b = await autoHindi(req.body || {}, ["name", "description"]);
  if (!b.name || !(Number(b.price) > 0)) return res.status(400).json({ error: "Product name and a price are required" });
  const category = CATEGORIES.includes(b.category) ? b.category : vendor?.category || "feed";
  const data: Record<string, any> = {
    supplier_id: req.user!.id,
    ...Object.fromEntries(PRODUCT_COLS.map((c) => [c, b[c] ?? null])),
    category,
    brand: b.brand || vendor?.company_name || null,
    payment_info: b.payment_info || (vendor?.upi ? `UPI: ${vendor.upi} · Cash on Delivery` : "Cash on Delivery"),
  };
  const cols = Object.keys(data);
  const r = await exec(
    `INSERT INTO products (${cols.join(",")}) VALUES (${cols.map((c) => ":" + c).join(",")})`, data
  );
  res.status(201).json({ id: r.insertId });
});

/** Update own product. */
router.put("/:id", requireAuth, requireRole("supplier", "admin"), async (req, res) => {
  const b = await autoHindi(req.body || {}, ["name", "description"]);
  const set: Record<string, any> = {};
  for (const c of PRODUCT_COLS) if (b[c] !== undefined) set[c] = c === "category" && !CATEGORIES.includes(b[c]) ? undefined : b[c];
  Object.keys(set).forEach((k) => set[k] === undefined && delete set[k]);
  const keys = Object.keys(set);
  if (!keys.length) return res.status(400).json({ error: "Nothing to update" });
  const r = await exec(
    `UPDATE products SET ${keys.map((k) => `${k}=:${k}`).join(",")} WHERE id=:id AND supplier_id=:sid AND archived_at IS NULL`,
    { ...set, id: req.params.id, sid: req.user!.id }
  );
  if (!r.affectedRows) return res.status(404).json({ error: "Not found or not yours" });
  res.json({ ok: true });
});

/** Remove own product (archived, 10-year retention). */
router.delete("/:id", requireAuth, requireRole("supplier", "admin"), async (req, res) => {
  const own = await query<RowDataPacket[]>(
    "SELECT id FROM products WHERE id=:id AND supplier_id=:sid AND archived_at IS NULL",
    { id: req.params.id, sid: req.user!.id }
  );
  if (!own.length) return res.status(404).json({ error: "Not found or not yours" });
  await archiveRow("products", req.params.id, req.user!.id, "supplier");
  res.json({ ok: true, archived: true });
});

router.get("/:id", async (req, res) => {
  const rows = await query<RowDataPacket[]>("SELECT * FROM products WHERE id=:id AND archived_at IS NULL", { id: req.params.id });
  if (!rows.length) return res.status(404).json({ error: "Product not found" });
  res.json(rows[0]);
});

export default router;
