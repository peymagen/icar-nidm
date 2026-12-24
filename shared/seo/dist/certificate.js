import { BRAND, formatDate, localeFor, truncate } from "./l10n.js";
/** No per-certificate artwork exists; cards use the brand logo. Root-relative. */
const CERT_IMAGE = "/assets/img/logo.jpg";
/**
 * Map a certificate row (GET /api/certificates/:id) to PageMeta.
 *
 * Privacy: this page is a PUBLIC authenticity lookup and the row carries seller
 * identity + application status. A rich verification card is emitted ONLY for
 * ISSUED certificates (and never the seller's personal name). Every other status
 * (applied / submitted / under_process / rejected) collapses to one neutral card,
 * so a shared link never broadcasts "rejected" or exposes a pending applicant.
 */
export function certificateToMeta(c, lang = "en") {
    const hi = lang === "hi";
    const brand = BRAND[lang];
    const base = {
        canonicalPath: `/certificates/${c.id}`,
        image: CERT_IMAGE,
        ogType: "website",
        locale: localeFor(lang),
        lang,
        price: null,
    };
    const issued = c.status === "issued" && !!c.certificate_no;
    if (issued) {
        const animal = (c.animal_name && String(c.animal_name).trim()) || c.breed || (hi ? "डेयरी पशु" : "Dairy animal");
        const bits = hi
            ? [`प्रमाणपत्र क्रमांक ${c.certificate_no}`, `${c.breed ?? ""} — ${animal}`]
            : [`Certificate No. ${c.certificate_no}`, `${c.breed ?? ""} — ${animal}`];
        if (c.ear_tag)
            bits.push(hi ? `ईयर टैग ${c.ear_tag}` : `ear tag ${c.ear_tag}`);
        if (c.valid_till)
            bits.push(hi ? `${formatDate(c.valid_till, lang)} तक वैध` : `valid till ${formatDate(c.valid_till, lang)}`);
        const tail = hi
            ? " — आईसीएआर-एनडीआरआई, करनाल द्वारा जारी नस्ल शुद्धता प्रमाणपत्र।"
            : " — NDRI Breed Purity Certificate issued by ICAR-NDRI, Karnal. Verify authenticity on DHENUHAAT.";
        const certTitle = hi ? "एनडीआरआई नस्ल शुद्धता प्रमाणपत्र" : "NDRI Breed Purity Certificate";
        return {
            ...base,
            title: `${certTitle} · ${animal} · ${brand}`,
            description: truncate(bits.join(" · "), 200 - tail.length) + tail,
        };
    }
    // Pending / rejected → neutral card, no status or applicant details.
    return {
        ...base,
        title: hi ? `एनडीआरआई नस्ल शुद्धता प्रमाणन · ${brand}` : `NDRI Breed Purity Certification · ${brand}`,
        description: hi
            ? "डेयरी पशुओं के लिए एनडीआरआई नस्ल शुद्धता प्रमाणन हेतु आवेदन व सत्यापन — धेनुहाट पर आईसीएआर-एनडीआरआई नस्ल मूल्यांकन प्रोटोकॉल।"
            : "Apply for and verify NDRI Breed Purity Certification for dairy animals — ICAR-NDRI's breed evaluation protocol on DHENUHAAT, the dairy animal marketplace.",
    };
}
//# sourceMappingURL=certificate.js.map