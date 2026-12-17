import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

/**
 * Web-tier config (env-overridable). Resolving DIST relative to this module
 * works from both src/ (dev, Node TS) and dist/ (built) — both are two levels
 * under the repo root, so "../../client/dist" lands on the client build.
 */
export const config = {
  port: Number(process.env.PORT) || 8080,
  dist: process.env.DIST || path.resolve(here, "../../client/dist"),
  apiBase: (process.env.API_BASE || "http://localhost:4000/api").replace(/\/$/, ""),
  /** Shared with the API for cross-process cache invalidation; empty → in-memory cache. */
  redisUrl: process.env.REDIS_URL || "",
  /** Absolute origin for og:url / og:image — the real production domain in prod. */
  origin: (process.env.ORIGIN || "https://dhenuhaat.ndri.res.in").replace(/\/$/, ""),
  /** Who gets injected meta: "bots" (default) or "all". */
  injectFor: (process.env.INJECT_FOR === "all" ? "all" : "bots") as "bots" | "all",
  fetchTimeoutMs: Number(process.env.FETCH_TIMEOUT_MS) || 2500,
  cacheTtlMs: (Number(process.env.SEO_CACHE_TTL) || 300) * 1000,
  negTtlMs: (Number(process.env.SEO_NEG_TTL) || 30) * 1000,
};
