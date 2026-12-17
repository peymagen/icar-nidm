import type { Fetcher } from "@dhenuhaat/seo";
import { seoCacheKey } from "@dhenuhaat/seo";
import type { Cache } from "./cache.ts";

export interface FetcherOpts {
  apiBase: string;
  timeoutMs: number;
  ttlMs: number;
  negTtlMs: number;
  cache: Cache;
  /** Injectable for tests; defaults to the global fetch. */
  fetchImpl?: typeof fetch;
}

/**
 * Build the server-side JSON fetcher resolveMeta() uses for dynamic routes.
 *
 * Cached by the shared key convention (so the API can invalidate by id), timed
 * out, and FAIL-OPEN: an explicit 404 is cached as a short-lived negative; a
 * timeout / network error returns null WITHOUT caching (never poisons on a blip).
 */
export function makeFetcher(opts: FetcherOpts): Fetcher {
  const doFetch = opts.fetchImpl ?? fetch;

  return async (apiPath: string): Promise<unknown | null> => {
    const key = seoCacheKey(apiPath);

    const cached = await opts.cache.get(key);
    if (cached != null) return JSON.parse(cached); // "null" ⇒ cached negative

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs);
    try {
      const r = await doFetch(opts.apiBase + apiPath, { signal: ctrl.signal, headers: { accept: "application/json" } });
      const data: unknown | null = r.ok ? await r.json() : null; // 404 → negative
      await opts.cache.set(key, JSON.stringify(data), Math.round((data ? opts.ttlMs : opts.negTtlMs) / 1000));
      return data;
    } catch {
      return null; // timeout / transient error: do not cache
    } finally {
      clearTimeout(timer);
    }
  };
}
