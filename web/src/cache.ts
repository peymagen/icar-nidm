import { Redis } from "ioredis";

/** Minimal TTL cache used by the fetcher. Redis in prod (shared with the API,
 *  which DELs keys on write); in-memory fallback for dev / when REDIS_URL is unset
 *  or Redis is unreachable. */
export interface Cache {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSeconds: number): Promise<void>;
  del(key: string): Promise<void>;
  readonly kind: string;
}

class MemoryCache implements Cache {
  readonly kind = "memory";
  private m = new Map<string, { value: string; expires: number }>();
  async get(key: string) {
    const e = this.m.get(key);
    if (!e) return null;
    if (e.expires < Date.now()) { this.m.delete(key); return null; }
    return e.value;
  }
  async set(key: string, value: string, ttlSeconds: number) {
    this.m.set(key, { value, expires: Date.now() + ttlSeconds * 1000 });
  }
  async del(key: string) { this.m.delete(key); }
}

/**
 * Build the cache. With a REDIS_URL, reads/writes Redis while it is ready and
 * transparently falls back to an in-process map whenever it is not — so a Redis
 * blip never breaks page serving. Note: in-memory mode is per-process, so
 * cross-process invalidation from the API only works with Redis configured.
 */
export function makeCache(redisUrl?: string): Cache {
  if (!redisUrl) return new MemoryCache();

  const fallback = new MemoryCache();
  const client = new Redis(redisUrl, {
    lazyConnect: false,
    maxRetriesPerRequest: 2,
    retryStrategy: (times: number) => (times > 5 ? null : Math.min(times * 200, 2000)),
  });
  client.on("error", (e: Error) => console.warn("Redis error (web tier):", e.message));
  client.on("connect", () => console.log("✓ Redis connected (web tier)"));
  const ready = () => client.status === "ready";

  return {
    kind: "redis",
    async get(key) { return ready() ? client.get(key) : fallback.get(key); },
    async set(key, value, ttlSeconds) {
      if (ready()) await client.set(key, value, "EX", ttlSeconds);
      else await fallback.set(key, value, ttlSeconds);
    },
    async del(key) { if (ready()) await client.del(key); else await fallback.del(key); },
  };
}
