import crypto from "crypto";
import { config } from "../config";

// razorpay has no bundled types we depend on; load lazily so the app runs
// even before `npm install` of the optional SDK in a minimal setup.
let instance: any = null;
if (config.razorpay.enabled) {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const Razorpay = require("razorpay");
  instance = new Razorpay({ key_id: config.razorpay.keyId, key_secret: config.razorpay.keySecret });
  console.log("✓ Razorpay configured");
}

export interface CreatedOrder {
  mock: boolean;
  orderId: string;
  amount: number;       // paise
  currency: string;
  keyId: string;
}

/** Create a Razorpay order. In mock mode (no keys) returns a fake order. */
export async function createOrder(amountInr: number, receipt: string): Promise<CreatedOrder> {
  const amount = Math.round(amountInr * 100);
  if (!instance) {
    return { mock: true, orderId: "mock_" + Date.now(), amount, currency: "INR", keyId: "" };
  }
  const order = await instance.orders.create({ amount, currency: "INR", receipt });
  return { mock: false, orderId: order.id, amount, currency: "INR", keyId: config.razorpay.keyId };
}

/**
 * Verify the checkout signature returned by Razorpay.
 * A mock order (no gateway configured) is honoured ONLY when mock payments are explicitly
 * enabled (ALLOW_MOCK_PAYMENTS) and no real keys are set — so a demo user can't silently
 * grant themselves Gold / a subscription with no real payment, and a spoofed "mock_" order
 * can never bypass a live gateway in production.
 */
export function verifySignature(orderId: string, paymentId: string, signature: string): boolean {
  if (orderId.startsWith("mock_")) return config.razorpay.allowMock && !config.razorpay.enabled;
  if (!config.razorpay.enabled) return false;
  const expected = crypto
    .createHmac("sha256", config.razorpay.keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  return expected === signature;
}
