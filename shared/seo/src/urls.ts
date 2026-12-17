import type { Lang } from "./types.ts";
import { absoluteUrl } from "./l10n.ts";

export interface Alternate {
  hreflang: string;
  href: string;
}

const withLang = (url: string, lang: Lang): string =>
  lang === "hi" ? url + (url.includes("?") ? "&" : "?") + "lang=hi" : url;

/**
 * Canonical / share URL for a page in a given language. Hindi carries `?lang=hi`
 * so a link shared from Hindi renders a Hindi card — social crawlers do not send
 * `Accept-Language: hi`, so the language has to live in the URL.
 */
export function langUrl(origin: string, canonicalPath: string, lang: Lang): string {
  return withLang(absoluteUrl(origin, canonicalPath), lang);
}

/**
 * hreflang alternates for a page: en-IN, hi-IN and x-default. The same set is
 * emitted on every language variant so search engines can cross-reference them.
 */
export function hreflangAlternates(origin: string, canonicalPath: string): Alternate[] {
  const base = absoluteUrl(origin, canonicalPath);
  return [
    { hreflang: "en-IN", href: base },
    { hreflang: "hi-IN", href: withLang(base, "hi") },
    { hreflang: "x-default", href: base },
  ];
}
