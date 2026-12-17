import { Router } from "express";
import svgCaptcha from "svg-captcha";
import crypto from "crypto";
import { kv } from "../redis";
import { config } from "../config";

const router = Router();

/** Issue a captcha: returns an id + inline SVG. Answer stored in Redis (5 min). */
router.get("/", async (_req, res) => {
  if (!config.captchaEnabled) return res.json({ enabled: false });
  const c = svgCaptcha.create({ size: 5, noise: 3, color: true, ignoreChars: "0o1il", background: "#eef5fb" });
  const id = crypto.randomUUID();
  await kv.set(`captcha:${id}`, c.text.toLowerCase(), 300);
  res.json({ enabled: true, id, svg: c.data });
});

export default router;

/** Validate a captcha answer. Returns true when captcha is disabled. */
export async function verifyCaptcha(id?: string, answer?: string): Promise<boolean> {
  if (!config.captchaEnabled) return true;
  if (!id || !answer) return false;
  const stored = await kv.get(`captcha:${id}`);
  if (!stored) return false;
  await kv.del(`captcha:${id}`); // single use
  return stored === String(answer).trim().toLowerCase();
}
