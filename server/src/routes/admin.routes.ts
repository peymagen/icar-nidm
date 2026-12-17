import { Router } from "express";
import { RowDataPacket } from "mysql2";
import { query, exec } from "../db";
import { requireAuth, requireRole } from "../middleware/auth";
import { autoHindi, trMany, invalidateDictionary } from "../services/i18n";
import { bhashiniEnabled, bhashiniStatus } from "../services/bhashini";

import { config } from "../config";
import { archiveRow, restoreRow, listArchived, exportArchived, isArchivable, ARCHIVABLE } from "../utils/archive";
import { runMaintenance, lastMaintenance } from "../jobs/scheduler";

const router = Router();
router.use(requireAuth, requireRole("admin"));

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

/* -------- Certificate approvals queue -------- */
router.get("/certificates", async (_req, res) => {
  const rows = await query<RowDataPacket[]>(
    `SELECT c.*, u.farm_name, u.name AS seller_name
       FROM certificates c JOIN users u ON u.id=c.seller_id
      ORDER BY FIELD(c.status,'applied','submitted','under_process','issued','rejected'), c.created_at DESC`
  );
  res.json(rows);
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
  ["kms_resources", "title", "title_hi"], ["kms_resources", "description", "description_hi"],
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
  const { title, title_hi, trl, image_url, link, sort_order } = await autoHindi(req.body, ["title"]);
  const r = await exec(
    "INSERT INTO research_centres (title,title_hi,trl,image_url,link,sort_order) VALUES (:title,:title_hi,:trl,:image_url,:link,:sort_order)",
    { title, title_hi: title_hi || null, trl: trl || null, image_url: image_url || null, link: link || null, sort_order: sort_order || 0 }
  );
  res.status(201).json({ id: r.insertId });
});
router.delete("/research-centres/:id", async (req, res) => {
  await archiveRow("research_centres", req.params.id, req.user!.id); res.json({ ok: true, archived: true });
});
/* -------- CMS: Knowledge Management (KMS) resources -------- */
router.post("/kms", async (req, res) => {
  const b = await autoHindi(req.body, ["title", "description"]);
  const kinds = ["blog", "audio", "video", "guide"];
  if (!b.title) return res.status(400).json({ error: "title required" });
  const r = await exec(
    `INSERT INTO kms_resources (kind,title,title_hi,description,description_hi,url,published_on,sort_order)
     VALUES (:kind,:title,:title_hi,:description,:description_hi,:url,:published_on,:sort_order)`,
    {
      kind: kinds.includes(b.kind) ? b.kind : "blog", title: b.title, title_hi: b.title_hi || null,
      description: b.description || null, description_hi: b.description_hi || null, url: b.url || null,
      published_on: b.published_on || new Date().toISOString().slice(0, 10), sort_order: Number(b.sort_order) || 0,
    }
  );
  res.status(201).json({ id: r.insertId });
});
router.put("/kms/:id", async (req, res) => {
  const b = await autoHindi(req.body, ["title", "description"]);
  const cols = ["kind", "title", "title_hi", "description", "description_hi", "url", "published_on", "sort_order"].filter((c) => b[c] !== undefined);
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
