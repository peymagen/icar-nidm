import { animalToMeta } from "./animal.js";
import { certificateToMeta } from "./certificate.js";
import { staticToMeta } from "./static-routes.js";
/**
 * Dynamic routes this layer enriches. Each row: the URL pattern, the API path to
 * fetch its row from, and the row→PageMeta mapper. Add an entity type by adding
 * one row here — the web tier needs no change.
 */
export const DYNAMIC_ROUTES = [
    {
        re: /^\/animals\/([^/]+)\/?$/,
        api: (id) => `/animals/${encodeURIComponent(id)}`,
        map: (row, lang) => animalToMeta(row, lang),
        label: "animal",
    },
    {
        re: /^\/certificates\/([^/]+)\/?$/,
        api: (id) => `/certificates/${encodeURIComponent(id)}`,
        map: (row, lang) => certificateToMeta(row, lang),
        label: "certificate",
    },
];
/**
 * The single dispatch entry. Resolves a pathname to PageMeta:
 *  - a fixed route → static copy (no fetch);
 *  - a dynamic route → `fetch` the row, then map it (null row ⇒ notFound);
 *  - no match → meta null (caller serves the default template).
 */
export async function resolveMeta(pathname, lang, fetch) {
    const stat = staticToMeta(pathname, lang);
    if (stat)
        return { meta: stat, notFound: false };
    for (const route of DYNAMIC_ROUTES) {
        const m = pathname.match(route.re);
        if (!m)
            continue;
        const row = await fetch(route.api(m[1]));
        if (!row)
            return { meta: null, notFound: true, label: route.label };
        return { meta: route.map(row, lang), notFound: false, label: route.label };
    }
    return { meta: null, notFound: false };
}
//# sourceMappingURL=resolve.js.map