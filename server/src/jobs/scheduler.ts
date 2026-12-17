import { exec } from "../db";
import { config } from "../config";
import { redisClient, kv } from "../redis";
import { sweepGold } from "../utils/membership";
import { purgeExpiredArchive } from "../utils/archive";

/**
 * Scheduled housekeeping (replaces the former per-request "lazy sweep" in the animal routes):
 *   1. listings older than 15 days → status 'expired' (they stay in the DB: part of the 10-year archive)
 *   2. lapsed Gold memberships → free, and their animals leave the Express Deal
 *   3. archived rows past ARCHIVE_RETENTION_YEARS → purged
 *   4. stale OTP rows (legacy table) → removed
 * Runs once at boot and then every SWEEP_INTERVAL_MINUTES. A short Redis lock keeps several API instances from
 * running the same tick; the last result is kept in Redis for the admin console.
 */
export interface MaintenanceResult { at: string; ms: number; expired: number; purged: Record<string, number>; trigger: "boot" | "timer" | "manual" }

const LOCK = "maint:lock", LAST = "maint:last";
let timer: NodeJS.Timeout | null = null;
let running = false;

export async function runMaintenance(trigger: MaintenanceResult["trigger"] = "manual"): Promise<MaintenanceResult | null> {
  if (running) return null;
  if (redisClient && redisClient.status === "ready") {
    const got = await redisClient.set(LOCK, String(process.pid), "EX", 300, "NX");
    if (!got) return null; // another instance is on it
  }
  running = true;
  const t0 = Date.now();
  try {
    const e = await exec("UPDATE animals SET status='expired' WHERE expires_at < CURDATE() AND status='active'");
    await sweepGold();
    const purged = await purgeExpiredArchive();
    await exec("DELETE FROM otps WHERE expires_at < DATE_SUB(NOW(), INTERVAL 1 DAY)").catch(() => undefined);
    const result: MaintenanceResult = { at: new Date().toISOString(), ms: Date.now() - t0, expired: e.affectedRows, purged, trigger };
    await kv.set(LAST, JSON.stringify(result), 60 * 60 * 24 * 30).catch(() => undefined);
    if (trigger !== "timer" || e.affectedRows || Object.keys(purged).length)
      console.log(`✓ maintenance (${trigger}): ${e.affectedRows} listing(s) expired, purged ${JSON.stringify(purged)} in ${result.ms} ms`);
    return result;
  } catch (err) {
    console.error("✗ maintenance failed:", (err as Error).message);
    return null;
  } finally {
    running = false;
    if (redisClient && redisClient.status === "ready") await redisClient.del(LOCK).catch(() => undefined);
  }
}

export async function lastMaintenance(): Promise<MaintenanceResult | null> {
  const raw = await kv.get(LAST).catch(() => null);
  try { return raw ? (JSON.parse(raw) as MaintenanceResult) : null; } catch { return null; }
}

export function startScheduler() {
  const minutes = config.maintenance.intervalMinutes;
  if (!(minutes > 0)) { console.log("· maintenance scheduler disabled (SWEEP_INTERVAL_MINUTES=0)"); return; }
  setTimeout(() => runMaintenance("boot"), 3000).unref();
  timer = setInterval(() => runMaintenance("timer"), minutes * 60_000);
  timer.unref();
  console.log(`✓ maintenance scheduler every ${minutes} min (archive retention ${config.maintenance.retentionYears} y)`);
}

export function stopScheduler() { if (timer) clearInterval(timer); timer = null; }
