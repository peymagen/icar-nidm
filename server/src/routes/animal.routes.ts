import { Router } from "express";
import { RowDataPacket } from "mysql2";
import { query, exec } from "../db";
import { requireAuth, requireRole, optionalAuth } from "../middleware/auth";
import { addPoints } from "../utils/points";
import { autoHindi } from "../services/i18n";
import { isGoldActive } from "../utils/membership";
import { archiveRow } from "../utils/archive";
import { kv } from "../redis";

const router = Router();

/** Drop the web tier's cached OG/meta for a listing after a content change or
 *  removal. Key matches @dhenuhaat/seo `seoCacheKey("/animals/<id>")`. */
const dropAnimalSeoCache = (id: string | number) => kv.del(`seo:cache:/animals/${id}`);

// Listing expiry and lapsed-Gold sweeps run in jobs/scheduler.ts (every SWEEP_INTERVAL_MINUTES), not per request.
/** Public browse with multi-attribute filters (Round-1 corrected set). */
router.get("/", optionalAuth, async (req, res) => {
  const {
    type, breed, state, district,
    minPrice, maxPrice, minYield, maxYield, minPeak,
    ageMin, ageMax, calvings, stage, pureBreed, q,
    sort = "recent", page = "1", limit = "12",
  } = req.query as Record<string, string>;

  const where: string[] = ["a.status='active'", "a.archived_at IS NULL", "a.expires_at >= CURDATE()"];
  const p: any = {};

  if (type) { where.push("a.animal_type=:type"); p.type = type; }
  if (breed) {
    const list = breed.split(",").map((b, i) => { p["b" + i] = b; return ":b" + i; });
    where.push(`a.breed IN (${list.join(",")})`);
  }
  if (state) { where.push("a.state=:state"); p.state = state; }
  if (district) { where.push("a.district=:district"); p.district = district; }
  if (minPrice) { where.push("a.price>=:minPrice"); p.minPrice = +minPrice; }
  if (maxPrice) { where.push("a.price<=:maxPrice"); p.maxPrice = +maxPrice; }
  if (minYield) { where.push("a.milk_yield_day>=:minYield"); p.minYield = +minYield; }
  if (maxYield) { where.push("a.milk_yield_day<=:maxYield"); p.maxYield = +maxYield; }
  if (minPeak) { where.push("a.peak_yield>=:minPeak"); p.minPeak = +minPeak; }
  if (ageMin) { where.push("a.age_years>=:ageMin"); p.ageMin = +ageMin; }
  if (ageMax) { where.push("a.age_years<=:ageMax"); p.ageMax = +ageMax; }
  if (calvings) { where.push("a.calvings=:calvings"); p.calvings = +calvings; }
  if (stage) { where.push("a.lactation_stage=:stage"); p.stage = stage; }
  if (pureBreed === "1") where.push("a.ndri_pure_breed=1");
  if (q) { where.push("(a.title LIKE :q OR a.breed LIKE :q OR a.ear_tag LIKE :q)"); p.q = `%${q}%`; }

  const order =
    sort === "price_low" ? "a.price ASC" :
    sort === "price_high" ? "a.price DESC" :
    sort === "yield" ? "a.milk_yield_day DESC" :
    "a.in_deal DESC, a.created_at DESC"; // deal animals surface first

  const lim = Math.min(+limit || 12, 48);
  const off = ((+page || 1) - 1) * lim;
  p.lim = lim; p.off = off;

  const rows = await query<RowDataPacket[]>(
    `SELECT a.*, u.name AS seller_name, u.farm_name, u.reg_id
       FROM animals a JOIN users u ON u.id=a.seller_id
      WHERE ${where.join(" AND ")}
      ORDER BY ${order} LIMIT :lim OFFSET :off`,
    p
  );
  const countRows = await query<RowDataPacket[]>(
    `SELECT COUNT(*) AS c FROM animals a WHERE ${where.join(" AND ")}`, p
  );
  res.json({ data: rows, total: countRows[0].c, page: +page || 1, limit: lim });
});

/** Distinct breeds for filter UI. */
router.get("/breeds", async (_req, res) => {
  const rows = await query<RowDataPacket[]>("SELECT DISTINCT breed FROM animals WHERE archived_at IS NULL ORDER BY breed");
  res.json(rows.map((r) => r.breed));
});

/** Filter facets (counts per option) for the Buy Animals sidebar. */
router.get("/facets", async (_req, res) => {
  const [types, yields, stages, states, pure, range] = await Promise.all([
    query<RowDataPacket[]>("SELECT animal_type AS k, COUNT(*) c FROM animals WHERE status='active' AND archived_at IS NULL GROUP BY animal_type"),
    query<RowDataPacket[]>(`SELECT CASE WHEN milk_yield_day<16 THEN '10-15' WHEN milk_yield_day<=20 THEN '16-20' ELSE '20+' END AS k, COUNT(*) c
                            FROM animals WHERE status='active' AND archived_at IS NULL GROUP BY k`),
    query<RowDataPacket[]>("SELECT lactation_stage AS k, COUNT(*) c FROM animals WHERE status='active' AND archived_at IS NULL GROUP BY lactation_stage"),
    query<RowDataPacket[]>("SELECT state AS k, COUNT(*) c FROM animals WHERE status='active' AND archived_at IS NULL GROUP BY state ORDER BY c DESC"),
    query<RowDataPacket[]>("SELECT COUNT(*) c FROM animals WHERE status='active' AND archived_at IS NULL AND ndri_pure_breed=1"),
    query<RowDataPacket[]>("SELECT MIN(price) minPrice, MAX(price) maxPrice, MIN(age_years) minAge, MAX(age_years) maxAge, COUNT(*) total FROM animals WHERE status='active' AND archived_at IS NULL"),
  ]);
  const toMap = (rows: RowDataPacket[]) => Object.fromEntries(rows.map((r) => [r.k, r.c]));
  res.json({ types: toMap(types), yields: toMap(yields), stages: toMap(stages), states: toMap(states), pure: pure[0].c, ...range[0] });
});

/** Gallery for the detail page (Front / Side / Video thumbnails). */
router.get("/:id/media", async (req, res) => {
  const rows = await query<RowDataPacket[]>(
    "SELECT * FROM animal_media WHERE animal_id=:id ORDER BY sort_order, id", { id: req.params.id }
  );
  res.json(rows);
});

/** Seller's own listings. */
router.get("/mine", requireAuth, requireRole("seller", "admin", "vet"), async (req, res) => {
  const rows = await query<RowDataPacket[]>(
    `SELECT a.*, (SELECT COUNT(*) FROM enquiries e WHERE e.animal_id=a.id) AS enquiry_count
       FROM animals a WHERE a.seller_id=:id AND a.archived_at IS NULL ORDER BY a.created_at DESC`,
    { id: req.user!.id }
  );
  res.json(rows);
});

/** Single animal detail. A sold/inactive listing is visible only to its owner (or an admin); to anyone
 *  else it reads as removed, so a shared link to a sold animal no longer exposes it. */
router.get("/:id", optionalAuth, async (req, res) => {
  const rows = await query<RowDataPacket[]>(
    `SELECT a.*, u.name AS seller_name, u.farm_name, u.reg_id, u.district AS seller_district,
            u.state AS seller_state, u.phone AS seller_phone
       FROM animals a JOIN users u ON u.id=a.seller_id WHERE a.id=:id AND a.archived_at IS NULL`,
    { id: req.params.id }
  );
  if (!rows.length) return res.status(404).json({ error: "Animal not found" });
  const a = rows[0];
  const isOwner = req.user && (req.user.id === a.seller_id || req.user.role === "admin");
  if ((a.status === "sold" || a.status === "inactive") && !isOwner)
    return res.status(404).json({ error: "This listing is no longer available", gone: true });
  res.json(a);
});

const animalFields = [
  "ear_tag","title","title_hi","animal_type","breed","age_years","age_months",
  "milk_yield_day","lactation_yield","peak_yield","calvings","lactation_no","lactation_stage",
  "pregnant","pregnancy_month","has_calf","calf_sex","calf_age_months",
  "body_weight","coat_color","horn_type","temperament","dam_yield","sire_id_ref",
  "vaccination","health_status","village","pincode","aadhaar_last4",
  "brucella_free","award_winner","price","district","state","ndri_pure_breed",
  "breed_purity_certified","photo_url","video_url","description","description_hi",
];

type MediaIn = { url?: string; kind?: string; label?: string; sort_order?: number };

/** Replace an animal's gallery/certificate media with the supplied set (only when `media` is sent). */
async function saveMedia(animalId: number, media: unknown): Promise<void> {
  if (!Array.isArray(media)) return;
  const rows = (media as MediaIn[])
    .filter((m) => m && typeof m.url === "string" && m.url.trim())
    .map((m, i) => ({
      url: m.url!.trim(),
      kind: ["photo", "video", "certificate"].includes(String(m.kind)) ? String(m.kind) : "photo",
      label: (m.label || "").slice(0, 60),
      sort_order: Number.isFinite(m.sort_order) ? Number(m.sort_order) : i,
    }));
  await exec("DELETE FROM animal_media WHERE animal_id=:id", { id: animalId });
  for (const r of rows)
    await exec(
      "INSERT INTO animal_media (animal_id, url, kind, label, sort_order) VALUES (:id,:url,:kind,:label,:sort_order)",
      { id: animalId, ...r }
    );
}

/** Create a listing (active for 15 days). Earns listing reward points. */
router.post("/", requireAuth, requireRole("seller", "admin"), async (req, res) => {
  const b = await autoHindi(req.body, ["title", "description"]);
  const cols = animalFields.filter((f) => b[f] !== undefined);
  const r = await exec(
    `INSERT INTO animals (seller_id, ${cols.join(",")}, status, expires_at)
     VALUES (:seller_id, ${cols.map((c) => ":" + c).join(",")}, 'active',
             DATE_ADD(CURDATE(), INTERVAL 15 DAY))`,
    { seller_id: req.user!.id, ...Object.fromEntries(cols.map((c) => [c, b[c]])) }
  );
  await saveMedia(r.insertId, b.media);
  await addPoints(req.user!.id, 10, "New animal listed");
  res.status(201).json({ id: r.insertId });
});

/** Edit listing info / price (owner only). */
router.put("/:id", requireAuth, requireRole("seller", "admin"), async (req, res) => {
  const b = await autoHindi(req.body, ["title", "description"]);
  const cols = animalFields.filter((f) => b[f] !== undefined);
  const hasMedia = Array.isArray(b.media);
  if (!cols.length && !hasMedia) return res.status(400).json({ error: "Nothing to update" });
  // Confirm ownership (and existence) before touching media, even when only media changed.
  const own = await query<RowDataPacket[]>(
    "SELECT id FROM animals WHERE id=:id AND seller_id=:sid AND archived_at IS NULL",
    { id: req.params.id, sid: req.user!.id }
  );
  if (!own.length) return res.status(404).json({ error: "Not found or not yours" });
  if (cols.length)
    await exec(
      `UPDATE animals SET ${cols.map((c) => `${c}=:${c}`).join(",")}
         WHERE id=:id AND seller_id=:sid`,
      { ...Object.fromEntries(cols.map((c) => [c, b[c]])), id: req.params.id, sid: req.user!.id }
    );
  if (hasMedia) await saveMedia(Number(req.params.id), b.media);
  await dropAnimalSeoCache(req.params.id);
  res.json({ ok: true });
});

/** Add / remove from Express Animal Deal (top placement). Adding needs an active NDRI Gold membership (= the Deal plan). */
router.put("/:id/deal", requireAuth, requireRole("seller", "admin"), async (req, res) => {
  const on = req.body.in_deal ? 1 : 0;
  if (on && !(await isGoldActive(req.user!.id)))
    return res.status(402).json({ error: "Gold membership required for the Express Animal Deal", gold_required: true });
  // NOTE: real flow charges ₹100 via Razorpay before enabling — payment not wired.
  const r = await exec(
    "UPDATE animals SET in_deal=:on WHERE id=:id AND seller_id=:sid",
    { on, id: req.params.id, sid: req.user!.id }
  );
  if (!r.affectedRows) return res.status(404).json({ error: "Not found or not yours" });
  res.json({ ok: true, in_deal: !!on });
});

/** Re-upload / renew for another 15 days. */
router.post("/:id/renew", requireAuth, requireRole("seller", "admin"), async (req, res) => {
  const r = await exec(
    `UPDATE animals SET status='active', expires_at=DATE_ADD(CURDATE(),INTERVAL 15 DAY)
       WHERE id=:id AND seller_id=:sid`,
    { id: req.params.id, sid: req.user!.id }
  );
  if (!r.affectedRows) return res.status(404).json({ error: "Not found or not yours" });
  res.json({ ok: true });
});

/**
 * Change a listing's lifecycle state (owner only):
 *   sold     → mark the animal sold; it leaves public browse and open enquiries are closed
 *   inactive → pause the listing (hidden, but kept so it can be re-activated)
 *   active   → (re)activate / re-list for another 15 days (clears any sold mark)
 */
router.put("/:id/status", requireAuth, requireRole("seller", "admin"), async (req, res) => {
  const status = String(req.body.status);
  if (!["active", "inactive", "sold"].includes(status))
    return res.status(400).json({ error: "status must be active, inactive or sold" });

  const set =
    status === "active"
      ? "status='active', sold_at=NULL, expires_at=DATE_ADD(CURDATE(),INTERVAL 15 DAY)"
      : status === "sold"
      ? "status='sold', sold_at=NOW()"
      : "status='inactive'";
  const r = await exec(
    `UPDATE animals SET ${set} WHERE id=:id AND seller_id=:sid AND archived_at IS NULL`,
    { id: req.params.id, sid: req.user!.id }
  );
  if (!r.affectedRows) return res.status(404).json({ error: "Not found or not yours" });
  // Once sold, pending leads are no longer actionable — close them so neither side keeps chasing.
  if (status === "sold")
    await exec(
      "UPDATE enquiries SET status='closed' WHERE animal_id=:id AND status IN ('new','contacted','answered')",
      { id: req.params.id }
    );
  await dropAnimalSeoCache(req.params.id);
  res.json({ ok: true, status });
});

/** Remove a listing from the marketplace. Archived (10-year retention), never deleted; admin can restore. */
router.delete("/:id", requireAuth, requireRole("seller", "admin"), async (req, res) => {
  const own = await query<RowDataPacket[]>("SELECT id FROM animals WHERE id=:id AND seller_id=:sid AND archived_at IS NULL",
    { id: req.params.id, sid: req.user!.id });
  if (!own.length) return res.status(404).json({ error: "Not found or not yours" });
  await archiveRow("animals", req.params.id, req.user!.id, "seller");
  await dropAnimalSeoCache(req.params.id);
  res.json({ ok: true, archived: true });
});

export default router;
