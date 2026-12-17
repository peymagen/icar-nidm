import { Helmet } from "react-helmet-async";
import { useLocation } from "react-router-dom";
import { staticToMeta, absoluteUrl, localeFor, langUrl, hreflangAlternates } from "@dhenuhaat/seo";
import { useContent } from "../content";

/** Placeholder production origin — find-and-replace when the live domain is confirmed.
 *  (The web tier reads this from an env var; the client bakes it in at build.) */
const ORIGIN = "https://dhenuhaat.ndri.res.in";

/**
 * Per-route <title> / <meta> management (react-helmet-async).
 *
 * The description, canonical path and OG image for the fixed public routes come
 * from the shared `@dhenuhaat/seo` package (STATIC_ROUTES), keyed by the current
 * pathname — the SAME source the server-side web tier uses, so the two cannot
 * drift. Props override the lookup for pages that need a one-off value.
 *
 * Title still follows the breadcrumb bar ("<page> · <brand>", or "<brand> ·
 * <tagline>" on the landing page) from the CMS so it tracks the language toggle;
 * since ContentProvider is keyed on `lang`, this remounts and re-titles on every
 * toggle automatically.
 */
export default function Seo({
  title,
  description,
  canonicalPath,
  noindex,
}: {
  title?: string;
  description?: string;
  /** Root-relative path (e.g. "/buy-animals"). Defaults to the shared static map, then the current path. */
  canonicalPath?: string;
  noindex?: boolean;
}) {
  const { t, T, lang } = useContent();
  const { pathname } = useLocation();
  const brand = t("portal.name", "DHENUHAAT");
  const tagline = t("portal.tagline", "Dairy Animal E-Commerce Portal");

  // Single source of truth for the fixed-route copy; props win when supplied.
  const sm = staticToMeta(pathname, lang);
  const full = title ? `${T(title)} · ${brand}` : `${brand} · ${tagline}`;
  const desc = description ?? sm?.description;
  const canon = canonicalPath ?? sm?.canonicalPath ?? pathname;
  // Hindi canonical/og:url carry ?lang=hi so a shared link renders a Hindi card.
  const canonUrl = langUrl(ORIGIN, canon, lang);
  const alternates = hreflangAlternates(ORIGIN, canon);
  const image = sm ? absoluteUrl(ORIGIN, sm.image) : undefined;

  return (
    <Helmet>
      <title>{full}</title>
      <link rel="canonical" href={canonUrl} />
      {alternates.map((a) => (
        <link key={a.hreflang} rel="alternate" hrefLang={a.hreflang} href={a.href} />
      ))}
      <meta property="og:title" content={full} />
      <meta property="og:url" content={canonUrl} />
      <meta property="og:locale" content={localeFor(lang)} />
      <meta name="twitter:title" content={full} />
      {desc && <meta name="description" content={desc} />}
      {desc && <meta property="og:description" content={desc} />}
      {desc && <meta name="twitter:description" content={desc} />}
      {image && <meta property="og:image" content={image} />}
      {image && <meta name="twitter:image" content={image} />}
      {noindex && <meta name="robots" content="noindex, nofollow" />}
    </Helmet>
  );
}
