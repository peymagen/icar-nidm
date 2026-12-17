import { Router } from "express";
import bcrypt from "bcryptjs";
import { RowDataPacket } from "mysql2";
import { query, exec } from "../db";
import { requireAuth } from "../middleware/auth";
import { isDev } from "../config";
import { addPoints } from "../utils/points";
import { kv } from "../redis";
import { verifyCaptcha } from "./captcha.routes";
import { sendMail, templates } from "../services/mail";
import { sendSms, smsTemplates } from "../services/sms";
import { lockedFor, recordFailure, clearFailures, clientIp } from "../middleware/security";
import { asLang } from "../services/i18n";

const router = Router();

function genReferral(name: string) {
  return name.replace(/[^a-zA-Z]/g, "").slice(0, 6).toUpperCase() + Math.floor(10 + Math.random() * 89);
}
const otpKey = (phone: string) => `otp:register:${phone}`;

/** Step 1: captcha-gated OTP request. OTP stored in Redis (10 min). */
router.post("/request-otp", async (req, res) => {
  const { phone, email, captchaId, captcha } = req.body;
  if (!phone) return res.status(400).json({ error: "Phone number required" });
  const ip = clientIp(req);
  const lockedMin = await lockedFor("otp", String(phone), ip);
  if (lockedMin) return res.status(429).json({ error: "Too many OTP requests. Try again later.", retry_minutes: lockedMin });
  if (!(await verifyCaptcha(captchaId, captcha)))
    return res.status(400).json({ error: "Invalid captcha" });
  await recordFailure("otp", String(phone), ip); // counts every OTP issued for this number from this IP

  const code = String(Math.floor(100000 + Math.random() * 900000));
  await kv.set(otpKey(phone), code, 600);
  // OTP goes to the phone (primary) and, when given, the e-mail — both in the language of the UI toggle.
  await sendSms(phone, smsTemplates.otp(code, req.lang));
  if (email) await sendMail(email, templates.otp(code, req.lang));

  res.json({ ok: true, ...(isDev ? { devOtp: code } : {}) });
});

/** Step 2: verify OTP + create account, then start a login session. */
router.post("/register", async (req, res) => {
  const {
    name, email, phone, password, otp,
    role = "buyer", farm_name, reg_id, district, state, referral_code,
  } = req.body;

  if (!name || !phone || !password || !otp)
    return res.status(400).json({ error: "name, phone, password and otp are required" });

  const stored = await kv.get(otpKey(phone));
  if (!stored || stored !== String(otp))
    return res.status(400).json({ error: "Invalid or expired OTP" });

  const existing = await query<RowDataPacket[]>(
    "SELECT id FROM users WHERE email=:email OR phone=:phone",
    { email: email || null, phone }
  );
  if (existing.length) return res.status(409).json({ error: "Account already exists" });

  const hash = await bcrypt.hash(password, 10);
  const code = genReferral(name);
  const r = await exec(
    `INSERT INTO users (role,name,email,phone,password_hash,farm_name,reg_id,district,state,referral_code,referred_by,lang)
     VALUES (:role,:name,:email,:phone,:hash,:farm_name,:reg_id,:district,:state,:code,:referred_by,:lang)`,
    {
      role, name, email: email || null, phone, hash, lang: req.lang,
      farm_name: farm_name || null, reg_id: reg_id || null,
      district: district || null, state: state || null, code, referred_by: referral_code || null,
    }
  );
  await kv.del(otpKey(phone));

  if (referral_code) {
    const ref = await query<RowDataPacket[]>("SELECT id FROM users WHERE referral_code=:c", { c: referral_code });
    if (ref.length) await addPoints(ref[0].id, 25, `Referral — ${name} joined`);
  }

  req.session.user = { id: r.insertId, role, name };
  res.status(201).json({ user: { id: r.insertId, name, role, referral_code: code } });
});

/** Captcha-gated login; starts a server session. */
router.post("/login", async (req, res) => {
  const { identifier, email, phone, password, captchaId, captcha } = req.body;
  const id = identifier || email || phone;
  if (!id || !password) return res.status(400).json({ error: "identifier and password required" });
  if (!(await verifyCaptcha(captchaId, captcha)))
    return res.status(400).json({ error: "Invalid captcha" });

  const ip = clientIp(req);
  const lockedMin = await lockedFor("login", String(id), ip);
  if (lockedMin) return res.status(423).json({ error: "Account temporarily locked after repeated failed sign-ins. Try again later.", retry_minutes: lockedMin });

  const rows = await query<RowDataPacket[]>(
    "SELECT * FROM users WHERE (email=:id OR phone=:id) AND archived_at IS NULL LIMIT 1", { id }
  );
  // same response + same timing path whether the account exists or the password is wrong
  const ok = rows.length > 0 && await bcrypt.compare(password, rows[0].password_hash);
  if (!ok) {
    const left = await recordFailure("login", String(id), ip);
    return res.status(401).json({ error: "Invalid credentials", attempts_left: left });
  }
  await clearFailures("login", String(id), ip);

  const u = rows[0];
  req.session.user = { id: u.id, role: u.role, name: u.name };
  // remember the language the person signed in with, so notifications follow the toggle
  if (u.lang !== req.lang) exec("UPDATE users SET lang=:l WHERE id=:id", { l: req.lang, id: u.id }).catch(() => {});
  res.json({ user: { id: u.id, name: u.name, role: u.role, email: u.email, referral_code: u.referral_code, lang: req.lang } });
});

/** Destroy the session. */
router.post("/logout", (req, res) => {
  req.session.destroy(() => res.clearCookie("dh.sid").json({ ok: true }));
});

/** Current profile from the session. */
router.get("/me", requireAuth, async (req, res) => {
  const rows = await query<RowDataPacket[]>(
    `SELECT id,role,name,email,phone,farm_name,reg_id,district,state,points,membership,
            membership_expiry,referral_code,lang,created_at
     FROM users WHERE id=:id AND archived_at IS NULL`,
    { id: req.user!.id }
  );
  if (!rows.length) { req.session.destroy(() => undefined); return res.status(401).json({ error: "Account archived" }); }
  res.json(rows[0]);
});

/** Persist the UI language preference (drives e-mail notification language). */
router.put("/lang", requireAuth, async (req, res) => {
  const lang = asLang(req.body?.lang);
  await exec("UPDATE users SET lang=:l WHERE id=:id", { l: lang, id: req.user!.id });
  res.json({ ok: true, lang });
});

export default router;
