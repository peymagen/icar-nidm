import { Router } from "express";
import { RowDataPacket } from "mysql2";
import { query } from "../db";

/**
 * Read-only CMS / reference endpoints. Every piece of page copy, tile,
 * filter option and policy page is served from MySQL (no hardcoded copy in UI).
 */
const router = Router();

/** All site copy as { key: { v, v_hi } }. */
router.get("/content", async (_req, res) => {
  const rows = await query<RowDataPacket[]>("SELECT k, v, v_hi FROM site_content");
  const map: Record<string, { v: string; v_hi: string | null }> = {};
  for (const r of rows) map[r.k] = { v: r.v, v_hi: r.v_hi };
  res.json(map);
});

/** UI translation dictionary { "English": "हिन्दी" }. */
router.get("/translations", async (_req, res) => {
  const rows = await query<RowDataPacket[]>("SELECT en, hi FROM ui_translations");
  const map: Record<string, string> = {};
  for (const r of rows) map[r.en] = r.hi;
  res.json(map);
});

router.get("/research-centres", async (_req, res) => {
  res.json(await query<RowDataPacket[]>("SELECT * FROM research_centres WHERE archived_at IS NULL ORDER BY sort_order, id"));
});

router.get("/breeds", async (_req, res) => {
  res.json(await query<RowDataPacket[]>(
    `SELECT b.*, (SELECT COUNT(*) FROM animals a WHERE a.breed=b.name AND a.status='active' AND a.archived_at IS NULL) AS count
       FROM breeds b ORDER BY b.sort_order, b.name`
  ));
});

router.get("/regions", async (_req, res) => {
  res.json(await query<RowDataPacket[]>("SELECT * FROM regions ORDER BY sort_order, state, district"));
});

router.get("/faqs", async (_req, res) => {
  res.json(await query<RowDataPacket[]>("SELECT * FROM faqs WHERE archived_at IS NULL ORDER BY sort_order, id"));
});

router.get("/kms", async (_req, res) => {
  res.json(await query<RowDataPacket[]>("SELECT * FROM kms_resources WHERE archived_at IS NULL ORDER BY sort_order, published_on DESC"));
});

/** A single KMS article (blog) by slug, for its on-site page /kms/:slug. */
router.get("/kms/:slug", async (req, res) => {
  const rows = await query<RowDataPacket[]>(
    "SELECT * FROM kms_resources WHERE slug=:slug AND archived_at IS NULL LIMIT 1", { slug: req.params.slug });
  if (!rows.length) return res.status(404).json({ error: "Resource not found" });
  res.json(rows[0]);
});

router.get("/pages/:slug", async (req, res) => {
  const rows = await query<RowDataPacket[]>("SELECT * FROM static_pages WHERE slug=:slug", { slug: req.params.slug });
  if (!rows.length) return res.status(404).json({ error: "Page not found" });
  res.json(rows[0]);
});

export default router;
