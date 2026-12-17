import { Router } from "express";
import { RowDataPacket } from "mysql2";
import { query, exec } from "../db";
import { requireAuth, requireRole } from "../middleware/auth";
import { sendMail, templates } from "../services/mail";
import { asLang } from "../services/i18n";
import { sendSms, smsTemplates } from "../services/sms";
import { kv } from "../redis";

const router = Router();

/** Columns a seller may set when applying (the committee sets grade/report/status itself). */
const APPLY_FIELDS = [
  "animal_id", "animal_name", "ear_tag", "breed",
  "farmer_name", "village", "district", "state", "pincode",
  "animal_type", "id_type", "aadhaar_last4",
  "age_years", "age_months", "weight_kg", "calvings",
  "pregnant", "pregnancy_month", "lactation_yield", "peak_yield", "milk_status",
] as const;

type MediaIn = { url?: string; kind?: string; label?: string; sort_order?: number };

/** Replace a certificate's media (5 angles + ear-tag + video) with the supplied set. */
async function saveMedia(certId: number, media: unknown): Promise<void> {
  if (!Array.isArray(media)) return;
  const rows = (media as MediaIn[])
    .filter((m) => m && typeof m.url === "string" && m.url.trim())
    .map((m, i) => ({
      url: m.url!.trim(),
      kind: m.kind === "video" ? "video" : "photo",
      label: (m.label || "").slice(0, 60),
      sort_order: Number.isFinite(m.sort_order) ? Number(m.sort_order) : i,
    }));
  await exec("DELETE FROM certificate_media WHERE certificate_id=:id", { id: certId });
  for (const r of rows)
    await exec(
      "INSERT INTO certificate_media (certificate_id, url, kind, label, sort_order) VALUES (:id,:url,:kind,:label,:sort_order)",
      { id: certId, ...r }
    );
}

/** Seller applies for an NDRI Breed Purity Certificate (fee paid separately on submission). */
router.post("/", requireAuth, requireRole("seller", "admin"), async (req, res) => {
  const b = req.body || {};
  if (!b.animal_name || !b.breed)
    return res.status(400).json({ error: "animal_name and breed required" });
  if (!b.ear_tag && !b.aadhaar_last4)
    return res.status(400).json({ error: "A tag number or Aadhaar-linked identity is required (no certificate is issued to animals without a verifiable identity)." });

  // The animal's Aadhaar is never stored in full — only the last 4 digits (identity precedent).
  const id_type = b.id_type === "aadhaar" ? "aadhaar" : "tag";
  const aadhaar_last4 = id_type === "aadhaar" ? String(b.aadhaar_last4 || "").replace(/\D/g, "").slice(-4) || null : null;

  const feeRow = await query<RowDataPacket[]>("SELECT v FROM site_content WHERE k='certificate.fee'");
  const amount = Number(feeRow[0]?.v) || 1000;

  const appNo = "NDRI-APP-" + new Date().getFullYear() + "-" + Math.floor(1000 + Math.random() * 8999);

  const cols: string[] = ["seller_id", "application_no", "amount", "status"];
  const params: Record<string, any> = { seller_id: req.user!.id, application_no: appNo, amount, status: "applied" };
  for (const f of APPLY_FIELDS) {
    if (b[f] === undefined) continue;
    if (f === "id_type" || f === "aadhaar_last4") continue;
    cols.push(f);
    params[f] = b[f] === "" ? null : b[f];
  }
  cols.push("id_type", "aadhaar_last4");
  params.id_type = id_type; params.aadhaar_last4 = aadhaar_last4;

  const placeholders = cols.map((c) => `:${c}`).join(",");
  const r = await exec(`INSERT INTO certificates (${cols.join(",")}) VALUES (${placeholders})`, params);
  await saveMedia(r.insertId, b.media);

  res.status(201).json({ id: r.insertId, application_no: appNo, amount });
});

/** Certificates belonging to the logged-in seller. */
router.get("/mine", requireAuth, requireRole("seller", "admin"), async (req, res) => {
  const rows = await query<RowDataPacket[]>(
    "SELECT * FROM certificates WHERE seller_id=:id ORDER BY created_at DESC",
    { id: req.user!.id }
  );
  res.json(rows);
});

/** Uploaded angle photos + video for one application. */
router.get("/:id/media", async (req, res) => {
  const rows = await query<RowDataPacket[]>(
    "SELECT * FROM certificate_media WHERE certificate_id=:id ORDER BY sort_order, id",
    { id: req.params.id }
  );
  res.json(rows);
});

/** Public certificate authenticity lookup + view. */
router.get("/lookup/:no", async (req, res) => {
  const rows = await query<RowDataPacket[]>(
    `SELECT c.*, u.farm_name, u.name AS seller_name
       FROM certificates c JOIN users u ON u.id=c.seller_id
      WHERE c.certificate_no=:no OR c.application_no=:no OR c.ear_tag=:no`,
    { no: req.params.no }
  );
  if (!rows.length) return res.status(404).json({ error: "No matching certificate" });
  res.json(rows[0]);
});

router.get("/:id", async (req, res) => {
  const rows = await query<RowDataPacket[]>(
    `SELECT c.*, u.farm_name, u.name AS seller_name
       FROM certificates c JOIN users u ON u.id=c.seller_id WHERE c.id=:id`,
    { id: req.params.id }
  );
  if (!rows.length) return res.status(404).json({ error: "Not found" });
  res.json(rows[0]);
});

/**
 * NDRI committee advances the application. On "issued" a grade (1–5) is required; the
 * certificate number, evaluation report number and dates are generated here.
 */
router.put("/:id/status", requireAuth, requireRole("admin", "vet"), async (req, res) => {
  const { status, grade, officer, remarks } = req.body;
  const extra: Record<string, any> = { id: req.params.id, status };
  const sets: string[] = ["status=:status"];

  if (officer !== undefined) { sets.push("officer=:officer"); extra.officer = officer || null; }
  if (remarks !== undefined) { sets.push("remarks=:remarks"); extra.remarks = remarks || null; }

  if (status === "issued") {
    const g = Number(grade);
    if (!Number.isInteger(g) || g < 1 || g > 5)
      return res.status(400).json({ error: "A purity grade from 1 to 5 is required to issue the certificate." });
    const year = new Date().getFullYear();
    extra.certNo = "NDRI/BP/" + year + "/KNL-" + Math.floor(10000 + Math.random() * 89999);
    extra.reportNo = "NDRI/BPR/" + year + "/" + Math.floor(1000 + Math.random() * 8999);
    extra.grade = g;
    sets.push(
      "grade=:grade", "certificate_no=:certNo", "report_no=:reportNo",
      "issued_date=CURDATE()", "valid_till=DATE_ADD(CURDATE(),INTERVAL 2 YEAR)"
    );
  }

  const r = await exec(`UPDATE certificates SET ${sets.join(", ")} WHERE id=:id`, extra);
  if (!r.affectedRows) return res.status(404).json({ error: "Not found" });

  // Drop the web tier's cached OG/meta so an issued/updated certificate refreshes
  // its card. Key matches @dhenuhaat/seo `seoCacheKey("/certificates/<id>")`.
  await kv.del(`seo:cache:/certificates/${req.params.id}`);

  const rows = await query<RowDataPacket[]>(
    `SELECT c.animal_name, c.certificate_no, c.grade, u.email, u.phone, u.lang
       FROM certificates c JOIN users u ON u.id=c.seller_id WHERE c.id=:id`,
    { id: req.params.id }
  );
  if (rows[0]) {
    const lang = asLang(rows[0].lang);
    const issued = status === "issued";
    if (rows[0].email)
      sendMail(rows[0].email, issued
        ? await templates.certIssued(rows[0].animal_name, rows[0].certificate_no, lang, rows[0].grade)
        : await templates.certStatus(rows[0].animal_name, status, lang));
    sendSms(rows[0].phone, issued
      ? await smsTemplates.certIssued(rows[0].animal_name, rows[0].certificate_no, lang, rows[0].grade)
      : await smsTemplates.certStatus(rows[0].animal_name, status, lang));
  }
  res.json({ ok: true });
});

export default router;
