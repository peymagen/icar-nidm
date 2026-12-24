/**
 * @dhenuhaat/seo — framework-agnostic SEO/OG meta computation.
 *
 * Shared by the client (renders PageMeta via react-helmet-async) and the web
 * tier (injects PageMeta into index.html server-side). Pure functions, no
 * runtime dependencies, ORIGIN-agnostic. See individual modules for details.
 */
export type { Lang, PageMeta, AnimalMetaInput, CertificateMetaInput, Fetcher, } from "./types.ts";
export { BRAND, TYPE_LABEL, typeLabel, formatINR, formatDate, truncate, localeFor, pickLang, absoluteUrl, } from "./l10n.ts";
export { animalToMeta } from "./animal.ts";
export { certificateToMeta } from "./certificate.ts";
export { STATIC_ROUTES, staticToMeta } from "./static-routes.ts";
export { DYNAMIC_ROUTES, resolveMeta } from "./resolve.ts";
export type { ResolveResult } from "./resolve.ts";
export { SEO_CACHE_PREFIX, seoCacheKey, animalCacheKey, certificateCacheKey } from "./keys.ts";
export { langUrl, hreflangAlternates } from "./urls.ts";
export type { Alternate } from "./urls.ts";
//# sourceMappingURL=index.d.ts.map