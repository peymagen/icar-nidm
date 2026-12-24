import type { Fetcher, Lang, PageMeta } from "./types.ts";
/**
 * Dynamic routes this layer enriches. Each row: the URL pattern, the API path to
 * fetch its row from, and the row→PageMeta mapper. Add an entity type by adding
 * one row here — the web tier needs no change.
 */
export declare const DYNAMIC_ROUTES: ReadonlyArray<{
    re: RegExp;
    api: (id: string) => string;
    map: (row: any, lang: Lang) => PageMeta;
    label: string;
}>;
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
export declare function resolveMeta(pathname: string, lang: Lang, fetch: Fetcher): Promise<ResolveResult>;
//# sourceMappingURL=resolve.d.ts.map