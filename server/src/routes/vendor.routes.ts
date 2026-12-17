import { Router } from "express";
import bcrypt from "bcryptjs";
import { RowDataPacket } from "mysql2";
import { query, exec } from "../db";
import { requireAuth, requireRole } from "../middleware/auth";
import { kv } from "../redis";
import { autoHindi } from "../services/i18n";

const router = Router();

const otpKey = (phone: string) => `otp:register:${phone}`;
const genReferral = (name: string) =>
  name.replace(/[^a-zA-Z]/g, "").slice(0, 6).toUpperCase() + Math.floor(10 + Math.random() * 89);

// last-4 only: full Aadhaar / PAN are never stored (GIGW/WSG).
const last4digits = (v: unknown) => String(v ?? "").replace(/\D/g, "").slice(-4) || null;
const last4alnum = (v: unknown) => String(v ?? "").replace(/[^A-Za-z0-9]/g, "").slice(-4).toUpperCase() || null;

// Columns a vendor owns and may set/update (auth fields handled separately).
const VENDOR_COLS = [
  "category", "director_name", "director_phone", "director_email", "aadhaar_doc",
  "company_name", "company_address", "company_pincode", "company_brief", "gstin", "pan_doc", "other_doc",
  "bank_name", "account_number", "account_holder", "ifsc", "upi", "cancelled_cheque", "qr_code",
  "support_phone", "support_email", "plan",
];

/** Public: subscription plans for Step 5. */
router.get("/plans", async (_req, res) => {
  const rows = await query<RowDataPacket[]>(
    "SELECT plan_key,name,name_hi,price,period_days,features,features_hi FROM vendor_plans WHERE active=1 ORDER BY sort_order, price"
  );
  res.json(rows);
});

/** Step 2→6: verify OTP + captcha, create the supplier account + vendor profile, start a session. */
router.post("/register", async (req, res) => {
  const b = req.body || {};
  const { name, email, phone, password, otp } = b;

  if (!name || !phone || !password || !otp)
    return res.status(400).json({ error: "name, phone, password and OTP are required" });
  if (!b.agreed_terms)
    return res.status(400).json({ error: "You must accept the Terms & Conditions to register" });
  if (!b.category || !b.plan)
    return res.status(400).json({ error: "Product category and a subscription plan are required" });

  // OTP possession is the gate (the OTP request was already captcha-gated), matching /auth/register.
  const stored = await kv.get(otpKey(phone));
  if (!stored || stored !== String(otp))
    return res.status(400).json({ error: "Invalid or expired OTP" });

  // Plan must exist.
  const plan = await query<RowDataPacket[]>("SELECT plan_key FROM vendor_plans WHERE plan_key=:k AND active=1", { k: b.plan });
  if (!plan.length) return res.status(400).json({ error: "Unknown subscription plan" });

  const existing = await query<RowDataPacket[]>(
    "SELECT id FROM users WHERE email=:email OR phone=:phone", { email: email || null, phone }
  );
  if (existing.length) return res.status(409).json({ error: "An account with this phone or email already exists" });

  const translated = await autoHindi(b, ["company_brief"]);
  const hash = await bcrypt.hash(password, 10);
  const code = genReferral(name);

  // 1) auth account (role = supplier)
  const u = await exec(
    `INSERT INTO users (role,name,email,phone,password_hash,farm_name,district,state,referral_code,lang)
     VALUES ('supplier',:name,:email,:phone,:hash,:company,:district,:state,:code,:lang)`,
    {
      name, email: email || null, phone, hash, code, lang: req.lang,
      company: b.company_name || null, district: b.district || null, state: b.state || null,
    }
  );
  const userId = u.insertId;

  // 2) vendor profile (subscription stays 'pending' until payment)
  const data: Record<string, any> = {
    user_id: userId,
    aadhaar_last4: last4digits(b.aadhaar_last4 ?? b.aadhaar),
    pan_last4: last4alnum(b.pan_last4 ?? b.pan),
    agreed_terms: 1,
    ...Object.fromEntries(VENDOR_COLS.map((c) => [c, translated[c] ?? b[c] ?? null])),
  };
  const cols = Object.keys(data);
  await exec(
    `INSERT INTO vendors (${cols.join(",")}) VALUES (${cols.map((c) => ":" + c).join(",")})`,
    data
  );

  req.session.user = { id: userId, role: "supplier", name };
  res.status(201).json({ user: { id: userId, name, role: "supplier", referral_code: code } });
});

/** Current vendor's own profile (+ resolved plan). */
router.get("/me", requireAuth, requireRole("supplier", "admin"), async (req, res) => {
  const rows = await query<RowDataPacket[]>(
    `SELECT v.*, p.name AS plan_name, p.price AS plan_price, p.period_days AS plan_period
       FROM vendors v LEFT JOIN vendor_plans p ON p.plan_key=v.plan
      WHERE v.user_id=:uid AND v.archived_at IS NULL`,
    { uid: req.user!.id }
  );
  if (!rows.length) return res.status(404).json({ error: "Vendor profile not found" });
  res.json(rows[0]);
});

/** Update own vendor profile. Aadhaar/PAN stay masked to last-4. */
router.put("/me", requireAuth, requireRole("supplier", "admin"), async (req, res) => {
  const b = await autoHindi(req.body || {}, ["company_brief"]);
  const set: Record<string, any> = {};
  for (const c of VENDOR_COLS) if (b[c] !== undefined) set[c] = b[c];
  if (b.aadhaar_last4 !== undefined || b.aadhaar !== undefined) set.aadhaar_last4 = last4digits(b.aadhaar_last4 ?? b.aadhaar);
  if (b.pan_last4 !== undefined || b.pan !== undefined) set.pan_last4 = last4alnum(b.pan_last4 ?? b.pan);
  const keys = Object.keys(set);
  if (!keys.length) return res.status(400).json({ error: "Nothing to update" });
  const r = await exec(
    `UPDATE vendors SET ${keys.map((k) => `${k}=:${k}`).join(",")} WHERE user_id=:uid`,
    { ...set, uid: req.user!.id }
  );
  if (!r.affectedRows) return res.status(404).json({ error: "Vendor profile not found" });
  res.json({ ok: true });
});

export default router;
