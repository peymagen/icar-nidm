import { api } from "./client";

declare global { interface Window { Razorpay?: any } }

function loadScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

/**
 * Pay for a purpose (certificate | gold). "gold" = NDRI Gold = Express Animal Deal; pass an animal id as refId
 * to place that listing in the Deal as soon as the payment succeeds.
 * - If Razorpay is configured on the server, opens the hosted checkout.
 * - If it's in mock mode (no keys), verifies directly so dev flows still work.
 * Resolves true on success.
 */
export async function pay(purpose: "certificate" | "gold" | "vendor_subscription", refId?: number): Promise<boolean> {
  const { data: order } = await api.post("/payments/order", { purpose, refId });

  // Mock mode (no gateway keys) — skip checkout, apply side-effect.
  if (order.mock || !order.keyId) {
    await api.post("/payments/verify", { orderId: order.orderId, purpose, refId });
    return true;
  }

  const ok = await loadScript();
  if (!ok) throw new Error("Could not load Razorpay");

  return new Promise((resolve, reject) => {
    const rz = new window.Razorpay({
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      order_id: order.orderId,
      name: "DHENUHAAT · ICAR-NDRI",
      description: purpose.replace("_", " "),
      handler: async (resp: any) => {
        try {
          await api.post("/payments/verify", {
            orderId: order.orderId,
            paymentId: resp.razorpay_payment_id,
            signature: resp.razorpay_signature,
            purpose, refId,
          });
          resolve(true);
        } catch (e) { reject(e); }
      },
      modal: { ondismiss: () => resolve(false) },
      theme: { color: "#2ea3f2" },
    });
    rz.open();
  });
}
