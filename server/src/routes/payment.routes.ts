import { Router } from "express";
import { exec, query } from "../db";
import { RowDataPacket } from "mysql2";
import { requireAuth } from "../middleware/auth";
import { createOrder, verifySignature } from "../services/razorpay";
import { goldTerms, grantGold } from "../utils/membership";
import { config } from "../config";

const router = Router();

// Client decision (CONFLICTS §B.6): the portal collects money ONLY for NDRI Gold and the certificate fee.
// Inputs are COD / paid to the supplier directly; animals are settled directly with the seller.
// Server-side price list — never trust a client-sent amount. Amounts come from site_content (Admin → Site Content).
// "gold" = NDRI Gold = Express Animal Deal: one purchase, per the client's decision (CONFLICTS §B.4).
async function prices(): Promise<Record<string, number>> {
  const [{ price }, fee] = await Promise.all([
    goldTerms(),
    query<RowDataPacket[]>("SELECT v FROM site_content WHERE k='certificate.fee'"),
  ]);
  return { gold: price, certificate: Number(fee[0]?.v) || 1000 };
}

/** The subscription price for the current user's chosen vendor plan. */
async function vendorPlanPrice(userId: number): Promise<number | undefined> {
  const rows = await query<RowDataPacket[]>(
    `SELECT p.price FROM vendors v JOIN vendor_plans p ON p.plan_key=v.plan
      WHERE v.user_id=:uid AND v.archived_at IS NULL`,
    { uid: userId }
  );
  return rows.length ? Number(rows[0].price) : undefined;
}

/** Create a payment order for a given purpose + reference id. */
router.post("/order", requireAuth, async (req, res) => {
  // No real gateway and mock payments not explicitly enabled: refuse up front with a clear
  // message, so nobody silently activates a paid feature for free (see ALLOW_MOCK_PAYMENTS).
  if (!config.razorpay.enabled && !config.razorpay.allowMock)
    return res.status(503).json({ error: "Online payments are not available on this environment." });

  const { purpose, refId } = req.body as { purpose: string; refId?: number };
  const amount = purpose === "vendor_subscription"
    ? await vendorPlanPrice(req.user!.id)
    : (await prices())[purpose];
  if (!amount) return res.status(400).json({ error: "Unknown payment purpose" });
  const order = await createOrder(amount, `${purpose}:${refId || "-"}:${req.user!.id}`);
  res.json({ ...order, purpose, refId });
});

/** Verify the payment, then apply its side-effect. */
router.post("/verify", requireAuth, async (req, res) => {
  const { orderId, paymentId, signature, purpose, refId } = req.body;
  if (!verifySignature(orderId, paymentId || "", signature || ""))
    return res.status(400).json({ error: "Payment verification failed" });

  const uid = req.user!.id;
  if (purpose === "certificate") {
    const r = await exec(
      "UPDATE certificates SET status='submitted' WHERE id=:id AND seller_id=:sid AND status='applied'",
      { id: refId, sid: uid }
    );
    if (!r.affectedRows) return res.status(404).json({ error: "Application not found" });
  } else if (purpose === "gold") {
    await grantGold(uid);
    // Bought from a listing's "Add to Deal" button: place that animal in the Express Deal straight away.
    if (refId) await exec("UPDATE animals SET in_deal=1 WHERE id=:id AND seller_id=:sid", { id: refId, sid: uid });
  } else if (purpose === "vendor_subscription") {
    // Vendor goes live immediately on payment (client decision 2026-12-14): activate for the plan's period.
    const r = await exec(
      `UPDATE vendors v JOIN vendor_plans p ON p.plan_key=v.plan
          SET v.subscription_status='active',
              v.subscription_expiry=DATE_ADD(CURDATE(), INTERVAL p.period_days DAY)
        WHERE v.user_id=:uid`,
      { uid }
    );
    if (!r.affectedRows) return res.status(404).json({ error: "Vendor profile not found" });
  } else {
    return res.status(400).json({ error: "Unknown payment purpose" });
  }
  res.json({ ok: true });
});

/** Public config so the client knows whether a real gateway is active. */
router.get("/config", async (_req, res) => {
  res.json({ razorpayEnabled: config.razorpay.enabled, keyId: config.razorpay.keyId || null, prices: await prices(), gold: await goldTerms() });
});

export default router;
