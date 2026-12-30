import { Router } from "express";
import { RowDataPacket } from "mysql2";
import { query, exec } from "../db";
import { requireAuth } from "../middleware/auth";
import { sendMail, templates } from "../services/mail";
import { asLang } from "../services/i18n";
import { sendSms, smsTemplates } from "../services/sms";

const router = Router();

/** Buyer submits an enquiry on an animal (lead-generation, no payment). */
router.post("/", requireAuth, async (req, res) => {
  const { animal_id, message, offer_price } = req.body;
  if (!animal_id) return res.status(400).json({ error: "animal_id required" });
  const a = await query<RowDataPacket[]>(
    `SELECT a.seller_id, a.title, a.status, a.expires_at, s.email AS seller_email, s.name AS seller_name, s.lang AS seller_lang, s.phone AS seller_phone
       FROM animals a JOIN users s ON s.id=a.seller_id WHERE a.id=:id AND a.archived_at IS NULL`,
    { id: animal_id }
  );
  if (!a.length) return res.status(404).json({ error: "Animal not found" });
  if (a[0].status !== "active" || (a[0].expires_at && new Date(a[0].expires_at) < new Date(new Date().toDateString())))
    return res.status(409).json({ error: "This listing is no longer available for enquiries" });
  const r = await exec(
    `INSERT INTO enquiries (animal_id,buyer_id,seller_id,message,offer_price)
     VALUES (:aid,:bid,:sid,:msg,:offer)`,
    { aid: animal_id, bid: req.user!.id, sid: a[0].seller_id, msg: message || null, offer: offer_price || null }
  );
  const sl = asLang(a[0].seller_lang);
  if (a[0].seller_email)
    sendMail(a[0].seller_email, templates.enquiry(a[0].seller_name, a[0].title, req.user!.name, message || "(no message)", sl));
  sendSms(a[0].seller_phone, smsTemplates.enquiry(a[0].title, req.user!.name, sl));
  res.status(201).json({ id: r.insertId });
});

/** Enquiries this user received (as seller). */
router.get("/received", requireAuth, async (req, res) => {
  const rows = await query<RowDataPacket[]>(
    `SELECT e.*, a.title AS animal_title, a.title_hi AS animal_title_hi, a.ear_tag, a.photo_url, a.animal_type, b.name AS buyer_name,
            b.district AS buyer_district, b.state AS buyer_state, b.phone AS buyer_phone
       FROM enquiries e
       JOIN animals a ON a.id=e.animal_id
       JOIN users b ON b.id=e.buyer_id
      WHERE e.seller_id=:id ORDER BY e.created_at DESC`,
    { id: req.user!.id }
  );
  res.json(rows);
});

/** Enquiries this user sent (as buyer). */
router.get("/sent", requireAuth, async (req, res) => {
  const rows = await query<RowDataPacket[]>(
    `SELECT e.*, a.title AS animal_title, a.title_hi AS animal_title_hi, a.ear_tag, a.price, a.photo_url, a.animal_type, s.farm_name, s.name AS seller_name
       FROM enquiries e
       JOIN animals a ON a.id=e.animal_id
       JOIN users s ON s.id=e.seller_id
      WHERE e.buyer_id=:id ORDER BY e.created_at DESC`,
    { id: req.user!.id }
  );
  res.json(rows);
});

/** Seller updates enquiry status. */
router.put("/:id/status", requireAuth, async (req, res) => {
  const { status } = req.body;
  const r = await exec(
    "UPDATE enquiries SET status=:status WHERE id=:id AND seller_id=:sid",
    { status, id: req.params.id, sid: req.user!.id }
  );
  if (!r.affectedRows) return res.status(404).json({ error: "Not found or not yours" });
  // Notify the buyer that the seller updated their enquiry.
  const rows = await query<RowDataPacket[]>(
    `SELECT a.title, b.email, b.phone, b.lang
       FROM enquiries e JOIN animals a ON a.id=e.animal_id JOIN users b ON b.id=e.buyer_id
      WHERE e.id=:id`,
    { id: req.params.id }
  );
  if (rows.length) {
    const e = rows[0];
    const bl = asLang(e.lang);
    if (e.email) sendMail(e.email, templates.enquiryStatus(e.title, status, bl));
    sendSms(e.phone, smsTemplates.enquiryStatus(e.title, status, bl));
  }
  res.json({ ok: true });
});

export default router;
