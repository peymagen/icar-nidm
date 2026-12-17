import type { Lang, PageMeta } from "./types.ts";
import { BRAND, localeFor } from "./l10n.ts";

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

const LOGO = "/assets/img/logo.jpg";

export const STATIC_ROUTES: Record<string, StaticEntry> = {
  "/": {
    title: "DHENUHAAT · Dairy Animal E-Commerce Portal · ICAR-NDRI Karnal",
    description:
      "DHENUHAAT — India's dairy animal marketplace by ICAR-NDRI, Karnal. Buy and sell verified Sahiwal, Gir and Murrah dairy animals with NDRI breed-purity certification, plus certified dairy feed, equipment and inputs.",
  },
  "/buy-animals": {
    name: "Buy Dairy Animals",
    description:
      "Browse and enquire about verified dairy animals for sale — Sahiwal, Gir, Tharparkar cows and Murrah buffaloes — with NDRI breed-purity certification, milk-yield records and verified sellers across India.",
  },
  "/inputs": {
    name: "Dairy Inputs & Equipment",
    description:
      "Shop certified dairy inputs from verified suppliers — cattle feed and supplements, veterinary medicines, milking machines and dairy farming equipment, with batch-certified quality.",
  },
  "/certification": {
    name: "NDRI Breed Purity Certification",
    description:
      "Apply for and verify NDRI Breed Purity Certification for dairy animals — ICAR-NDRI's breed evaluation protocol establishes pure-breed status for Sahiwal, Gir and Murrah livestock.",
  },
  "/kms": {
    name: "Knowledge Management",
    description:
      "Dairy knowledge management from ICAR-NDRI — blogs, audio advisories, videos and guidelines on dairy farming, breed management and dairy entrepreneurship.",
  },
  "/about": {
    name: "About",
    description:
      "About DHENUHAAT — the digital dairy marketplace by ICAR-NDRI, Karnal connecting dairy farmers, livestock sellers and input suppliers across the Indian dairy industry.",
  },
  "/faq": {
    name: "FAQs",
    description:
      "Frequently asked questions about DHENUHAAT — buying and selling dairy animals, NDRI breed-purity certification, dairy input suppliers, payments and the ICAR-NDRI dairy marketplace.",
  },
  "/contact": {
    name: "Contact Us",
    description:
      "Contact DHENUHAAT, the ICAR-NDRI Karnal dairy marketplace — toll-free helpline and support for buyers, livestock sellers and dairy input suppliers.",
  },
  "/feedback": {
    name: "Feedback",
    description:
      "Share your feedback on DHENUHAAT, the ICAR-NDRI dairy animal marketplace — help us improve services for dairy farmers, sellers and input suppliers.",
  },
};

/** Normalise a pathname for lookup: strip a trailing slash (except root). */
function normalise(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith("/")) return pathname.slice(0, -1);
  return pathname;
}

/** PageMeta for a fixed route, or null if the path is not a known static route. */
export function staticToMeta(pathname: string, lang: Lang = "en"): PageMeta | null {
  const entry = STATIC_ROUTES[normalise(pathname)];
  if (!entry) return null;
  const title = entry.title ?? `${entry.name} · ${BRAND[lang]}`;
  return {
    title,
    description: entry.description,
    canonicalPath: normalise(pathname),
    image: entry.image ?? LOGO,
    ogType: "website",
    locale: localeFor(lang),
    lang,
  };
}
