import Redis from "ioredis";
import { config } from "./config";

/**
 * Shared Redis client. If REDIS_URL is empty or Redis is unreachable we fall
 * back to an in-memory store so the app still runs in dev. Sessions, OTPs and
 * captcha all go through the `kv` helper below.
 */
export let redisClient: Redis | null = null;

if (config.redisUrl) {
  redisClient = new Redis(config.redisUrl, {
    lazyConnect: false,
    maxRetriesPerRequest: 2,
    retryStrategy: (times) => (times > 5 ? null : Math.min(times * 200, 2000)),
  });
  redisClient.on("error", (e) => console.warn("Redis error:", e.message));
  redisClient.on("connect", () => console.log("✓ Redis connected"));
}

// ---- Minimal TTL key-value abstraction (Redis or in-memory) ----
interface MemEntry { value: string; expires: number }
const mem = new Map<string, MemEntry>();

export const kv = {
  async set(key: string, value: string, ttlSeconds: number) {
    if (redisClient && redisClient.status === "ready") {
      await redisClient.set(key, value, "EX", ttlSeconds);
    } else {
      mem.set(key, { value, expires: Date.now() + ttlSeconds * 1000 });
    }
  },
  async get(key: string): Promise<string | null> {
    if (redisClient && redisClient.status === "ready") {
      return redisClient.get(key);
    }
    const e = mem.get(key);
    if (!e) return null;
    if (e.expires < Date.now()) { mem.delete(key); return null; }
    return e.value;
  },
  async del(key: string) {
    if (redisClient && redisClient.status === "ready") await redisClient.del(key);
    else mem.delete(key);
  },
};
