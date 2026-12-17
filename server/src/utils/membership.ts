import { RowDataPacket } from "mysql2";
import { query, exec } from "../db";

/**
 * NDRI Gold = Express Animal Deal (one product, per the client's decision on CONFLICTS §B.4).
 * A seller gets Gold by paying `gold.price` (₹100) or by reaching `gold.points_threshold` points.
 * While Gold is active the seller can place any listing in the Express Animal Deal (top placement).
 */

/** Price (₹) and validity (days) of Gold, both editable in Admin → Site Content. */
export async function goldTerms(): Promise<{ price: number; days: number; threshold: number }> {
  const rows = await query<RowDataPacket[]>(
    "SELECT k, v FROM site_content WHERE k IN ('gold.price','gold.period_days','gold.points_threshold')"
  );
  const m = Object.fromEntries(rows.map((r) => [r.k, Number(r.v)]));
  return { price: m["gold.price"] || 100, days: m["gold.period_days"] || 30, threshold: m["gold.points_threshold"] || 100 };
}

/** Activate / extend Gold for a user from today (or from the current expiry when still active). */
export async function grantGold(userId: number) {
  const { days } = await goldTerms();
  await exec(
    `UPDATE users SET membership='gold',
       membership_expiry=DATE_ADD(GREATEST(CURDATE(), COALESCE(membership_expiry, CURDATE())), INTERVAL :days DAY)
     WHERE id=:id`,
    { id: userId, days }
  );
}

export async function isGoldActive(userId: number): Promise<boolean> {
  const rows = await query<RowDataPacket[]>(
    "SELECT 1 FROM users WHERE id=:id AND membership='gold' AND (membership_expiry IS NULL OR membership_expiry>=CURDATE())",
    { id: userId }
  );
  return rows.length > 0;
}

/** Expire lapsed Gold memberships and pull their animals out of the Express Deal. Cheap; run with the listing sweep. */
export async function sweepGold() {
  await exec("UPDATE users SET membership='free' WHERE membership='gold' AND membership_expiry IS NOT NULL AND membership_expiry<CURDATE()");
  await exec("UPDATE animals a JOIN users u ON u.id=a.seller_id SET a.in_deal=0 WHERE a.in_deal=1 AND u.membership<>'gold'");
}
