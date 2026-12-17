import session from "express-session";
import RedisStore from "connect-redis";
import { config, isDev } from "./config";
import { redisClient } from "./redis";

declare module "express-session" {
  interface SessionData {
    user?: { id: number; role: "buyer" | "seller" | "vet" | "supplier" | "admin"; name: string };
  }
}

/**
 * Redis-backed login sessions (httpOnly cookie). Falls back to the default
 * in-memory store when Redis is not configured — fine for dev, not for prod.
 */
export function sessionMiddleware() {
  const store =
    redisClient
      ? new RedisStore({ client: redisClient as any, prefix: "dh:sess:" })
      : undefined;

  if (!store) console.warn("⚠ Using in-memory session store (set REDIS_URL for production)");

  return session({
    store,
    name: "dh.sid",
    secret: config.session.secret,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: !isDev, // requires HTTPS in production
      maxAge: config.session.ttlHours * 3600 * 1000,
    },
  });
}
