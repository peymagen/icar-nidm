import type { CertificateMetaInput, Lang, PageMeta } from "./types.ts";
/**
 * Map a certificate row (GET /api/certificates/:id) to PageMeta.
 *
 * Privacy: this page is a PUBLIC authenticity lookup and the row carries seller
 * identity + application status. A rich verification card is emitted ONLY for
 * ISSUED certificates (and never the seller's personal name). Every other status
 * (applied / submitted / under_process / rejected) collapses to one neutral card,
 * so a shared link never broadcasts "rejected" or exposes a pending applicant.
 */
export declare function certificateToMeta(c: CertificateMetaInput, lang?: Lang): PageMeta;
//# sourceMappingURL=certificate.d.ts.map