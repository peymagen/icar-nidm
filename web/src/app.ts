import express, { type Request, type Response, type NextFunction } from "express";
import { pickLang, resolveMeta } from "@dhenuhaat/seo";
import { config } from "./config.ts";
import { injectMeta } from "./render.ts";
import { makeFetcher } from "./fetcher.ts";
import { makeCache } from "./cache.ts";
import { shouldInject } from "./bots.ts";

/**
 * The web tier. Serves the built SPA and, for crawler requests (or INJECT_FOR=all),
 * injects per-route OG/meta from @dhenuhaat/seo. It NEVER serves /api — that is a
 * separate hardened service; NGINX routes /api there and everything else here.
 */
export function createApp(template: string) {
  const app = express();
  app.disable("x-powered-by");

  // Security headers mirroring the static host (NIC-CERT WSG). NOT the API's
  // `default-src 'none'` — this tier serves HTML. The page's own CSP meta
  // (injected at client build) stays in the template.
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });

  // Real static files (assets hashed → immutable; everything else revalidates).
  app.use(
    express.static(config.dist, {
      index: false,
      setHeaders: (res, filePath) => {
        res.setHeader(
          "Cache-Control",
          /[\\/]assets[\\/]/.test(filePath) && !filePath.endsWith(".html")
            ? "public, max-age=31536000, immutable"
            : "no-cache",
        );
      },
    }),
  );

  const cache = makeCache(config.redisUrl);
  console.log(`  cache=${cache.kind}`);
  const fetcher = makeFetcher({
    apiBase: config.apiBase,
    timeoutMs: config.fetchTimeoutMs,
    ttlMs: config.cacheTtlMs,
    negTtlMs: config.negTtlMs,
    cache,
  });

  // SPA fallback for everything that is not a static file.
  app.use(async (req: Request, res: Response) => {
    if (req.method !== "GET" && req.method !== "HEAD") return res.status(405).send("Method Not Allowed");
    if (req.path.startsWith("/api/")) return res.status(404).json({ error: "API is served separately" });

    let html = template;
    let status = 200;

    if (shouldInject(req, config.injectFor)) {
      const lang = pickLang(typeof req.query.lang === "string" ? req.query.lang : null, req.get("accept-language"));
      const { meta, notFound, label } = await resolveMeta(req.path, lang, fetcher);
      if (meta) html = injectMeta(template, meta, config.origin);
      else if (notFound) status = 404;
      if (label) console.log(`[meta] ${label} ${req.path} [${lang}] → ${meta ? "injected" : "default"}`);
    }

    res.status(status).set("Content-Type", "text/html; charset=utf-8").set("Cache-Control", "no-cache").send(html);
  });

  return app;
}
