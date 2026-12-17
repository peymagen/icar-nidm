import type { PageMeta } from "@dhenuhaat/seo";
import { absoluteUrl, langUrl, hreflangAlternates } from "@dhenuhaat/seo";

/** Escape a value for an HTML attribute / text node. Listing titles and
 *  certificate fields are user/seller-entered, so this is a correctness AND an
 *  injection-safety control. */
const esc = (s: unknown): string =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/** Replace an existing <meta name|property="key">, else insert before </head>. */
function upsertMeta(html: string, attr: "name" | "property", key: string, content: string): string {
  const tag = `<meta ${attr}="${key}" content="${esc(content)}" />`;
  const re = new RegExp(`<meta\\s+${attr}=["']${key}["'][^>]*>`, "i");
  return re.test(html) ? html.replace(re, tag) : html.replace("</head>", `    ${tag}\n  </head>`);
}

function upsertCanonical(html: string, href: string): string {
  const tag = `<link rel="canonical" href="${esc(href)}" />`;
  const re = /<link\s+rel=["']canonical["'][^>]*>/i;
  return re.test(html) ? html.replace(re, tag) : html.replace("</head>", `    ${tag}\n  </head>`);
}

/**
 * Inject a PageMeta into the built index.html template. Only <head> tags and
 * the <html lang> attribute change; #root is untouched, so client hydration /
 * Helmet is unaffected. The build-time CSP meta is preserved (no inline script
 * is added). ORIGIN is applied here — PageMeta stays origin-agnostic.
 */
export function injectMeta(template: string, meta: PageMeta, origin: string): string {
  // Hindi canonical/og:url carry ?lang=hi so a shared link renders a Hindi card.
  const url = langUrl(origin, meta.canonicalPath, meta.lang);
  const image = absoluteUrl(origin, meta.image);

  let html = template.replace(/<title>[\s\S]*?<\/title>/i, `<title>${esc(meta.title)}</title>`);
  html = upsertMeta(html, "name", "description", meta.description);
  html = upsertMeta(html, "property", "og:title", meta.title);
  html = upsertMeta(html, "property", "og:description", meta.description);
  html = upsertMeta(html, "property", "og:url", url);
  html = upsertMeta(html, "property", "og:image", image);
  html = upsertMeta(html, "property", "og:type", meta.ogType);
  html = upsertMeta(html, "name", "twitter:title", meta.title);
  html = upsertMeta(html, "name", "twitter:description", meta.description);
  html = upsertMeta(html, "name", "twitter:image", image);

  if (meta.ogType === "product" && meta.price != null) {
    html = upsertMeta(html, "property", "product:price:amount", String(meta.price));
    html = upsertMeta(html, "property", "product:price:currency", "INR");
  }

  html = upsertMeta(html, "property", "og:locale", meta.locale);
  const alt = meta.locale === "hi_IN" ? "en_IN" : "hi_IN";
  if (!/og:locale:alternate/.test(html))
    html = html.replace("</head>", `    <meta property="og:locale:alternate" content="${alt}" />\n  </head>`);

  html = html.replace(/<html\s+lang=["'][^"']*["']/i, `<html lang="${esc(meta.lang)}"`);
  if (meta.noindex) html = upsertMeta(html, "name", "robots", "noindex, nofollow");

  html = upsertCanonical(html, url);

  // hreflang alternates (appended once; the template carries none).
  if (!/hreflang=/i.test(html)) {
    const links = hreflangAlternates(origin, meta.canonicalPath)
      .map((a) => `    <link rel="alternate" hreflang="${esc(a.hreflang)}" href="${esc(a.href)}" />`)
      .join("\n");
    html = html.replace("</head>", `${links}\n  </head>`);
  }
  return html;
}
