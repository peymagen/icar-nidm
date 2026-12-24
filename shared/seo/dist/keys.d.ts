/**
 * Cache-key convention shared by the web tier (which writes entries) and the
 * API (which deletes them on write). Keyed by the API path the web tier fetches,
 * so one entry serves both languages (the raw row is cached, mapped per request).
 *
 *   seoCacheKey("/animals/42")      → "seo:cache:/animals/42"
 *   seoCacheKey("/certificates/1")  → "seo:cache:/certificates/1"
 *
 * The API deletes the same key via animalCacheKey(id) / certificateCacheKey(id).
 */
export declare const SEO_CACHE_PREFIX = "seo:cache:";
export declare const seoCacheKey: (apiPath: string) => string;
export declare const animalCacheKey: (id: number | string) => string;
export declare const certificateCacheKey: (id: number | string) => string;
//# sourceMappingURL=keys.d.ts.map