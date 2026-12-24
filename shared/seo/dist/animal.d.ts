import type { AnimalMetaInput, Lang, PageMeta } from "./types.ts";
/**
 * Map a listing row (GET /api/animals/:id) to PageMeta.
 *
 * The description is built from STRUCTURED fields (not just the seller's free
 * text) so it is reliable and keyword-rich. In Hindi it uses the `title_hi`
 * column for the name and localizes the structured labels; breed and place
 * names stay as stored. Returned strings are RAW — the consumer escapes at
 * render (Helmet escapes; the web tier calls its own escaper).
 */
export declare function animalToMeta(a: AnimalMetaInput, lang?: Lang): PageMeta;
//# sourceMappingURL=animal.d.ts.map