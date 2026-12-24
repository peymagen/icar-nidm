import type { Lang, PageMeta } from "./types.ts";
/**
 * Canonical copy for the fixed public routes — the single source for both the
 * client (Helmet) and the web tier. Descriptions are the ones currently in the
 * client's Seo/Crumb props; Hindi copy for these marketing pages is a later task
 * (hi falls back to the English description for now, matching today's client).
 */
interface StaticEntry {
    /** Page name; combined as "<name> · <brand>". Omit to use `title` verbatim. */
    name?: string;
    /** Full title override (used for the home page). */
    title?: string;
    description: string;
    /** Root-relative OG image; defaults to the brand logo. */
    image?: string;
}
export declare const STATIC_ROUTES: Record<string, StaticEntry>;
/** PageMeta for a fixed route, or null if the path is not a known static route. */
export declare function staticToMeta(pathname: string, lang?: Lang): PageMeta | null;
export {};
//# sourceMappingURL=static-routes.d.ts.map