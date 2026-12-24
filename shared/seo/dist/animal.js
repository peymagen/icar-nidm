import { BRAND, formatINR, localeFor, truncate, typeLabel } from "./l10n.js";
/** Default card image when a listing has no photo. Root-relative; ORIGIN joined by the consumer. */
function defaultImage(animalType) {
    if (animalType === "buffalo")
        return "/assets/img/buffalo-murrah.jpg";
    if (animalType === "heifer")
        return "/assets/img/calf.jpg";
    return "/assets/img/cow-sahiwal.jpg";
}
/**
 * Map a listing row (GET /api/animals/:id) to PageMeta.
 *
 * The description is built from STRUCTURED fields (not just the seller's free
 * text) so it is reliable and keyword-rich. In Hindi it uses the `title_hi`
 * column for the name and localizes the structured labels; breed and place
 * names stay as stored. Returned strings are RAW — the consumer escapes at
 * render (Helmet escapes; the web tier calls its own escaper).
 */
export function animalToMeta(a, lang = "en") {
    const hi = lang === "hi";
    const tl = typeLabel(a.animal_type, lang);
    const name = (hi && a.title_hi && String(a.title_hi).trim()) ||
        (a.title && String(a.title).trim()) ||
        `${a.breed ?? ""} ${tl}`.trim();
    const bits = [];
    bits.push(hi ? `${a.breed ?? ""} ${tl}`.trim() : `${a.breed ?? ""} ${tl.toLowerCase()}`.trim());
    if (a.age_years != null)
        bits.push(hi
            ? `${a.age_years} वर्ष${a.age_months ? ` ${a.age_months} माह` : ""}`
            : `${a.age_years} yr${a.age_months ? ` ${a.age_months} mo` : ""}`);
    if (a.milk_yield_day)
        bits.push(hi ? `${a.milk_yield_day} ली/दिन दूध` : `${a.milk_yield_day} L/day milk yield`);
    if (a.calvings)
        bits.push(hi ? `${a.calvings} ब्यांत` : `${a.calvings} calving${a.calvings > 1 ? "s" : ""}`);
    if (a.ndri_pure_breed || a.breed_purity_certified)
        bits.push(hi ? "एनडीआरआई नस्ल-शुद्धता प्रमाणित" : "NDRI breed-purity certified");
    if (a.price)
        bits.push(formatINR(Number(a.price)));
    const place = [a.district, a.state].filter(Boolean).join(", ");
    if (place)
        bits.push(place);
    const tail = hi
        ? " — धेनुहाट पर सत्यापित डेयरी पशु लिस्टिंग (आईसीएआर-एनडीआरआई)।"
        : " — verified dairy animal listing on DHENUHAAT, the ICAR-NDRI dairy marketplace.";
    const description = truncate(bits.join(" · "), 200 - tail.length) + tail;
    return {
        title: `${name} · ${BRAND[lang]}`,
        description,
        canonicalPath: `/animals/${a.id}`,
        image: a.photo_url && String(a.photo_url).trim() ? String(a.photo_url).trim() : defaultImage(a.animal_type),
        ogType: "product",
        locale: localeFor(lang),
        lang,
        price: a.price != null ? Number(a.price) : null,
    };
}
//# sourceMappingURL=animal.js.map