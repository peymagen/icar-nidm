import { RowDataPacket } from "mysql2";
import { query, exec } from "../db";
import { grantGold, goldTerms } from "./membership";

/** Ledger reason written when points are redeemed (kept in the UI dictionary so it reads in Hindi too). */
export const REDEEM_REASON = "Points redeemed for NDRI Gold (Express Animal Deal)";

/**
 * Add points to a user and record the ledger entry.
 * Business rule (Round-1 + client decisions of 2026-12-14): on reaching `gold.points_threshold`
 * the points are REDEEMED — Gold (= Express Animal Deal, validity `gold.period_days`) is granted
 * or extended at no cost and the balance is reset to zero. This applies every time the threshold
 * is reached, so an active Gold seller keeps earning towards the next free period.
 */
export async function addPoints(userId: number, delta: number, reason: string) {
  await exec("UPDATE users SET points = points + :delta WHERE id=:id", { delta, id: userId });
  await exec(
    "INSERT INTO point_ledger (user_id,delta,reason) VALUES (:id,:delta,:reason)",
    { id: userId, delta, reason }
  );
  await redeemIfEligible(userId);
}

/** Redeem the balance for Gold when it has reached the threshold. Returns true when a redemption happened. */
export async function redeemIfEligible(userId: number): Promise<boolean> {
  const [rows, { threshold }] = await Promise.all([
    query<RowDataPacket[]>("SELECT points FROM users WHERE id=:id", { id: userId }),
    goldTerms(),
  ]);
  const points = Number(rows[0]?.points) || 0;
  if (!rows.length || points < threshold) return false;

  await grantGold(userId);
  // Reset: the whole balance is consumed (client decision), recorded as a negative ledger line.
  await exec("UPDATE users SET points = 0 WHERE id=:id", { id: userId });
  await exec(
    "INSERT INTO point_ledger (user_id,delta,reason) VALUES (:id,:delta,:reason)",
    { id: userId, delta: -points, reason: REDEEM_REASON }
  );
  return true;
}
