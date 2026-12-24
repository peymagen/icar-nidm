import type { Lang } from "./types.ts";
export interface Alternate {
    hreflang: string;
    href: string;
}
/**
 * Canonical / share URL for a page in a given language. Hindi carries `?lang=hi`
 * so a link shared from Hindi renders a Hindi card — social crawlers do not send
 * `Accept-Language: hi`, so the language has to live in the URL.
 */
export declare function langUrl(origin: string, canonicalPath: string, lang: Lang): string;
/**
 * hreflang alternates for a page: en-IN, hi-IN and x-default. The same set is
 * emitted on every language variant so search engines can cross-reference them.
 */
export declare function hreflangAlternates(origin: string, canonicalPath: string): Alternate[];
//# sourceMappingURL=urls.d.ts.map