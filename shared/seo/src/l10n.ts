import type { Lang } from "./types.ts";

/** Brand name per language. */
export const BRAND: Record<Lang, string> = { en: "DHENUHAAT", hi: "धेनुहाट" };

/** Animal-type label per language. Breed and place names are kept as stored
 *  (there is no *_hi column for them). */
export const TYPE_LABEL: Record<Lang, Record<string, string>> = {
  en: { cow: "Cow", buffalo: "Buffalo", heifer: "Heifer" },
  hi: { cow: "गाय", buffalo: "भैंस", heifer: "बाछी" },
};

export function typeLabel(animalType: string | undefined, lang: Lang): string {
  const table = TYPE_LABEL[lang];
  return (animalType && table[animalType]) || table.cow!;
}

export const formatINR = (n: number): string => "₹" + Number(n).toLocaleString("en-IN");

export function formatDate(d: string, lang: Lang): string {
  const dt = new Date(d);
  return isNaN(dt.getTime())
    ? String(d)
    : dt.toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

/** Truncate to a hard character budget, appending an ellipsis when cut. */
export function truncate(s: string, max: number): string {
  return s.length <= max ? s : s.slice(0, Math.max(0, max - 1)).trimEnd() + "…";
}

export const localeFor = (lang: Lang): "en_IN" | "hi_IN" => (lang === "hi" ? "hi_IN" : "en_IN");

/**
 * Resolve the request language. An explicit value (e.g. a `?lang=` query) wins;
 * otherwise the first `hi`/`en` found in an Accept-Language header; else `en`.
 */
export function pickLang(explicit?: string | null, acceptLanguage?: string | null): Lang {
  if (explicit === "hi" || explicit === "en") return explicit;
  for (const part of String(acceptLanguage || "").toLowerCase().split(",")) {
    const code = part.split(";")[0]!.trim();
    if (code.startsWith("hi")) return "hi";
    if (code.startsWith("en")) return "en";
  }
  return "en";
}

/** Join a root-relative path with an origin; pass absolute URLs through unchanged. */
export function absoluteUrl(origin: string, pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const base = origin.replace(/\/$/, "");
  return base + (pathOrUrl.startsWith("/") ? pathOrUrl : "/" + pathOrUrl);
}
