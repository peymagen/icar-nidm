import type { Lang } from "./types.ts";
/** Brand name per language. */
export declare const BRAND: Record<Lang, string>;
/** Animal-type label per language. Breed and place names are kept as stored
 *  (there is no *_hi column for them). */
export declare const TYPE_LABEL: Record<Lang, Record<string, string>>;
export declare function typeLabel(animalType: string | undefined, lang: Lang): string;
export declare const formatINR: (n: number) => string;
export declare function formatDate(d: string, lang: Lang): string;
/** Truncate to a hard character budget, appending an ellipsis when cut. */
export declare function truncate(s: string, max: number): string;
export declare const localeFor: (lang: Lang) => "en_IN" | "hi_IN";
/**
 * Resolve the request language. An explicit value (e.g. a `?lang=` query) wins;
 * otherwise the first `hi`/`en` found in an Accept-Language header; else `en`.
 */
export declare function pickLang(explicit?: string | null, acceptLanguage?: string | null): Lang;
/** Join a root-relative path with an origin; pass absolute URLs through unchanged. */
export declare function absoluteUrl(origin: string, pathOrUrl: string): string;
//# sourceMappingURL=l10n.d.ts.map