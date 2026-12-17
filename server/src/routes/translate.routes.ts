import { Router } from "express";
import { optionalAuth } from "../middleware/auth";
import { trMany, asLang } from "../services/i18n";
import { bhashiniStatus } from "../services/bhashini";
import { smsStatus } from "../services/sms";

const router = Router();

/** Is machine translation available? The client uses this to decide whether to request translations of user text. */
router.get("/status", (_req, res) => res.json({ ...bhashiniStatus(), sms: smsStatus() }));

/**
 * Translate dynamic (user-written) text for the Hindi UI: listing titles, enquiry messages,
 * health notes, certificate remarks… Resolution: dictionary → MT cache → Bhashini → source.
 * Body: { texts: string[], target?: "hi" }  → { items: string[] } aligned with the input.
 */
router.post("/", optionalAuth, async (req, res) => {
  const target = asLang(req.body?.target || "hi");
  const raw: unknown[] = Array.isArray(req.body?.texts) ? req.body.texts : [];
  const texts = raw.slice(0, 60).map((t) => String(t ?? "").slice(0, 1000));
  const items = await trMany(texts, target);
  res.json({ items, ...bhashiniStatus() });
});

export default router;
