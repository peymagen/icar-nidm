import { absoluteUrl } from "./l10n.js";
const withLang = (url, lang) => lang === "hi" ? url + (url.includes("?") ? "&" : "?") + "lang=hi" : url;
/**
 * Canonical / share URL for a page in a given language. Hindi carries `?lang=hi`
 * so a link shared from Hindi renders a Hindi card — social crawlers do not send
 * `Accept-Language: hi`, so the language has to live in the URL.
 */
export function langUrl(origin, canonicalPath, lang) {
    return withLang(absoluteUrl(origin, canonicalPath), lang);
}
/**
 * hreflang alternates for a page: en-IN, hi-IN and x-default. The same set is
 * emitted on every language variant so search engines can cross-reference them.
 */
export function hreflangAlternates(origin, canonicalPath) {
    const base = absoluteUrl(origin, canonicalPath);
    return [
        { hreflang: "en-IN", href: base },
        { hreflang: "hi-IN", href: withLang(base, "hi") },
        { hreflang: "x-default", href: base },
    ];
}
//# sourceMappingURL=urls.js.map