import { Request, Response, NextFunction } from "express";
import { config, isDev } from "../config";
import { redisClient } from "../redis";

/**
 * Code-side hardening towards the NIC-CERT Website Security Guidelines / GIGW 3.0 cybersecurity pillar.
 * Everything here is dependency-free so it cannot drift with third-party defaults:
 *   - securityHeaders(): HSTS (prod), nosniff, frame denial, referrer / permissions policy, no X-Powered-By
 *   - forceHttps():      redirect plain HTTP behind the reverse proxy (prod)
 *   - csrfGuard():       state-changing requests must come from our own front-end (custom header + Origin check).
 *                        The custom header (X-Requested-With) cannot be forged by a cross-site <form>/<img> and is
 *                        only sent after a CORS pre-flight we control, so this blocks CSRF on its own — in same-origin
 *                        deploys SameSite=lax cookies add a second layer; in cross-site mode (SESSION_CROSS_SITE)
 *                        the cookie is SameSite=None and this header+Origin check is the sole CSRF defence.
 *   - rateLimit():       fixed-window limiter per IP (Redis when available, else in-process)
 *   - lockout helpers:   progressive lockout of login / OTP by identifier + IP
 */

export function securityHeaders(req: Request, res: Response, next: NextFunction) {
  res.removeHeader("X-Powered-By");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");                      // hyperlinking policy: no framing
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(self), geolocation=(self), microphone=(), payment=(self)");
  res.setHeader("X-DNS-Prefetch-Control", "off");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  res.setHeader("Cross-Origin-Resource-Policy", "same-site");
  // The API only ever returns JSON; a restrictive CSP stops any accidental HTML from executing.
  res.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
  res.setHeader("Cache-Control", "no-store");
  if (!isDev && config.security.forceHttps)
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  next();
}

export function forceHttps(req: Request, res: Response, next: NextFunction) {
  if (isDev || !config.security.forceHttps) return next();
  const proto = (req.get("x-forwarded-proto") || req.protocol || "").split(",")[0].trim();
  if (proto === "https") return next();
  if (req.method === "GET" || req.method === "HEAD") return res.redirect(308, `https://${req.get("host")}${req.originalUrl}`);
  return res.status(403).json({ error: "HTTPS required" });
}

const SAFE = new Set(["GET", "HEAD", "OPTIONS"]);
export function csrfGuard(req: Request, res: Response, next: NextFunction) {
  if (SAFE.has(req.method)) return next();
  // 1) the browser only attaches a custom header to same-origin / CORS-approved requests
  const marker = req.get("x-requested-with");
  // 2) and the Origin (or Referer) must be our own front-end
  const origin = req.get("origin") || (req.get("referer") || "").replace(/^(https?:\/\/[^/]+).*$/, "$1");
  const allowed = new Set([config.clientOrigin, `${req.protocol}://${req.get("host")}`, `https://${req.get("host")}`]);
  if (marker === "DhenuHaat" && (!origin || allowed.has(origin))) return next();
  if (isDev && !origin && !marker && req.get("user-agent")?.startsWith("curl")) return next(); // local API probes
  return res.status(403).json({ error: "Cross-site request blocked" });
}

/* ---------------- rate limiting ---------------- */
const mem = new Map<string, { n: number; exp: number }>();
async function bump(key: string, windowSec: number): Promise<number> {
  if (redisClient && redisClient.status === "ready") {
    const n = await redisClient.incr(key);
    if (n === 1) await redisClient.expire(key, windowSec);
    return n;
  }
  const now = Date.now();
  const e = mem.get(key);
  if (!e || e.exp < now) { mem.set(key, { n: 1, exp: now + windowSec * 1000 }); return 1; }
  e.n += 1; return e.n;
}
async function current(key: string): Promise<number> {
  if (redisClient && redisClient.status === "ready") return Number(await redisClient.get(key)) || 0;
  const e = mem.get(key); return e && e.exp > Date.now() ? e.n : 0;
}
async function clear(key: string) {
  if (redisClient && redisClient.status === "ready") await redisClient.del(key); else mem.delete(key);
}
setInterval(() => { const now = Date.now(); for (const [k, v] of mem) if (v.exp < now) mem.delete(k); }, 60_000).unref();

export const clientIp = (req: Request) => (req.ip || req.socket.remoteAddress || "unknown").replace(/^::ffff:/, "");

/** Fixed-window limiter: at most `max` requests per `windowSec` per IP for the routes it is mounted on. */
export function rateLimit(name: string, max: number, windowSec: number, opts: { writesOnly?: boolean } = {}) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!config.security.rateLimit) return next();
    if (opts.writesOnly && SAFE.has(req.method)) return next();   // e.g. GET /api/auth/me on every page load
    try {
      const n = await bump(`rl:${name}:${clientIp(req)}`, windowSec);
      res.setHeader("X-RateLimit-Limit", String(max));
      res.setHeader("X-RateLimit-Remaining", String(Math.max(0, max - n)));
      if (n > max) {
        res.setHeader("Retry-After", String(windowSec));
        return res.status(429).json({ error: "Too many requests, please try again later" });
      }
    } catch { /* never block on limiter failure */ }
    next();
  };
}

/* ---------------- login / OTP lockout ---------------- */
const LOCK_MAX = () => config.security.lockoutAttempts;
const LOCK_SEC = () => config.security.lockoutMinutes * 60;
const lockKey = (scope: string, id: string, ip: string) => `lock:${scope}:${id.toLowerCase()}:${ip}`;

/** Minutes remaining if this identifier/IP pair is locked out, else 0. */
export async function lockedFor(scope: string, id: string, ip: string): Promise<number> {
  const n = await current(lockKey(scope, id, ip));
  if (n < LOCK_MAX()) return 0;
  if (redisClient && redisClient.status === "ready") {
    const ttl = await redisClient.ttl(lockKey(scope, id, ip));
    return Math.max(1, Math.ceil(ttl / 60));
  }
  const e = mem.get(lockKey(scope, id, ip));
  return e ? Math.max(1, Math.ceil((e.exp - Date.now()) / 60000)) : 0;
}
export async function recordFailure(scope: string, id: string, ip: string): Promise<number> {
  const n = await bump(lockKey(scope, id, ip), LOCK_SEC());
  return Math.max(0, LOCK_MAX() - n);
}
export const clearFailures = (scope: string, id: string, ip: string) => clear(lockKey(scope, id, ip));
