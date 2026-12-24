/** Supported content languages. */
export type Lang = "en" | "hi";
/**
 * The computed meta for one page. Framework-agnostic DATA: the client renders it
 * with react-helmet-async, the web tier string-injects it into index.html. Both
 * consumers call the same mappers, so the two can never drift.
 *
 * URLs are kept ORIGIN-agnostic: `canonicalPath` is root-relative and `image`
 * is either an absolute external URL or a root-relative path. Each consumer
 * joins its own ORIGIN (see `absoluteUrl`). That keeps this package free of any
 * environment config.
 */
export interface PageMeta {
    /** Full document title, already suffixed with the brand (e.g. "… · DHENUHAAT"). */
    title: string;
    description: string;
    /** Root-relative, language-neutral canonical path, e.g. "/animals/42". */
    canonicalPath: string;
    /** Absolute external URL, or a root-relative path to be joined with ORIGIN. */
    image: string;
    ogType: "website" | "product";
    locale: "en_IN" | "hi_IN";
    lang: Lang;
    /** Present for product-type pages (listings); omit otherwise. */
    price?: number | null;
    /** When true, consumers should emit robots noindex. */
    noindex?: boolean;
}
/** Minimal listing shape consumed by animalToMeta (subset of the API row). */
export interface AnimalMetaInput {
    id: number | string;
    title?: string;
    title_hi?: string | null;
    animal_type?: "cow" | "buffalo" | "heifer" | string;
    breed?: string;
    age_years?: number | null;
    age_months?: number | null;
    milk_yield_day?: number | null;
    calvings?: number | null;
    ndri_pure_breed?: number | boolean | null;
    breed_purity_certified?: number | boolean | null;
    price?: number | null;
    district?: string | null;
    state?: string | null;
    photo_url?: string | null;
}
/** Minimal certificate shape consumed by certificateToMeta (subset of the API row). */
export interface CertificateMetaInput {
    id: number | string;
    status?: string;
    certificate_no?: string | null;
    animal_name?: string | null;
    breed?: string;
    ear_tag?: string | null;
    valid_till?: string | null;
}
/** Server-side JSON fetcher used by resolveMeta for dynamic routes. Returns the
 *  row, or null on 404 / timeout / error (so the caller serves a default card). */
export type Fetcher = (apiPath: string) => Promise<unknown | null>;
//# sourceMappingURL=types.d.ts.map