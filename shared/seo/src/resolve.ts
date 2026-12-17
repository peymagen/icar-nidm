import type { AnimalMetaInput, CertificateMetaInput, Fetcher, Lang, PageMeta } from "./types.ts";
import { animalToMeta } from "./animal.ts";
import { certificateToMeta } from "./certificate.ts";
import { staticToMeta } from "./static-routes.ts";

/**
 * Dynamic routes this layer enriches. Each row: the URL pattern, the API path to
 * fetch its row from, and the row→PageMeta mapper. Add an entity type by adding
 * one row here — the web tier needs no change.
 */
export const DYNAMIC_ROUTES: ReadonlyArray<{
  re: RegExp;
  api: (id: string) => string;
  map: (row: any, lang: Lang) => PageMeta;
  label: string;
}> = [
  {
    re: /^\/animals\/([^/]+)\/?$/,
    api: (id) => `/animals/${encodeURIComponent(id)}`,
    map: (row, lang) => animalToMeta(row as AnimalMetaInput, lang),
    label: "animal",
  },
  {
    re: /^\/certificates\/([^/]+)\/?$/,
    api: (id) => `/certificates/${encodeURIComponent(id)}`,
    map: (row, lang) => certificateToMeta(row as CertificateMetaInput, lang),
    label: "certificate",
  },
];

export interface ResolveResult {
  meta: PageMeta | null;
  /** true when a dynamic route matched but its entity was not found (→ serve 404). */
  notFound: boolean;
  /** The matched dynamic route's label, for logging; undefined for static/no match. */
  label?: string;
}

/**
 * The single dispatch entry. Resolves a pathname to PageMeta:
 *  - a fixed route → static copy (no fetch);
 *  - a dynamic route → `fetch` the row, then map it (null row ⇒ notFound);
 *  - no match → meta null (caller serves the default template).
 */
export async function resolveMeta(pathname: string, lang: Lang, fetch: Fetcher): Promise<ResolveResult> {
  const stat = staticToMeta(pathname, lang);
  if (stat) return { meta: stat, notFound: false };

  for (const route of DYNAMIC_ROUTES) {
    const m = pathname.match(route.re);
    if (!m) continue;
    const row = await fetch(route.api(m[1]!));
    if (!row) return { meta: null, notFound: true, label: route.label };
    return { meta: route.map(row, lang), notFound: false, label: route.label };
  }

  return { meta: null, notFound: false };
}
