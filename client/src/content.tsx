import { createContext, Fragment, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import { api, setApiLang } from "./api/client";

/**
 * Site copy + language. All page copy comes from the `site_content` table
 * (GET /api/content); UI strings go through T("English") which looks the
 * English up in the `ui_translations` table (GET /api/translations) when the
 * toggle is on हिन्दी. Both dictionaries are editable in /admin.
 */
export type Lang = "en" | "hi";
type Entry = { v: string; v_hi: string | null };

const LABELS: Record<string, [string, string]> = {
  "nav.home": ["Home", "मुख्य पृष्ठ"],
  "nav.buy": ["Buy Animals", "पशु खरीदें"],
  "nav.sell": ["Sell Animals", "पशु बेचें"],
  "nav.inputs": ["Dairy Inputs & Equipments", "डेयरी इनपुट व उपकरण"],
  "nav.cert": ["NDRI Breed Purity Certification", "एनडीआरआई प्रमाणन"],
  "nav.kms": ["KMS", "ज्ञान प्रबंधन"],
  "nav.about": ["About", "परिचय"],
  "nav.signin": ["Sign Up/Sign In", "साइन अप / साइन इन"],
  "nav.dashboard": ["Dashboard", "डैशबोर्ड"],
  "nav.signout": ["Sign Out", "साइन आउट"],
  "a11y.hc": ["High Contrast", "उच्च कंट्रास्ट"],
  "a11y.text": ["Text size", "अक्षर आकार"],
  "search": ["Search", "खोजें"],
  "view": ["View", "देखें"],
  "view_enquire": ["View & Enquire", "देखें व पूछताछ करें"],
  "send_enquiry": ["Send Enquiry", "पूछताछ भेजें"],
  "contact_seller": ["Contact Seller", "विक्रेता से संपर्क"],
  "order_now": ["Order Now", "अभी ऑर्डर करें"],
  "explore": ["Explore", "देखें"],
  "view_all": ["View All", "सभी देखें"],
  "apply_filters": ["Apply Filters", "फ़िल्टर लागू करें"],
  "reset": ["Reset All", "रीसेट"],
  "clear_all": ["Clear All", "सभी हटाएँ"],
  "milk_yield": ["Milk Yield/day", "दूध/दिन"],
  "lactation_yield": ["Lactation Yield", "दुग्धकाल उत्पादन"],
  "age": ["Age", "आयु"],
  "peak_yield": ["Peak Yield", "अधिकतम दूध"],
  "calvings": ["Number of Calvings", "ब्यांत संख्या"],
  "lactation_stage": ["Lactation Stage", "दुग्धकाल अवस्था"],
  "price": ["Price", "मूल्य"],
  "verified_seller": ["Verified Seller", "सत्यापित विक्रेता"],
  "pure_breed": ["NDRI Certified Pure Breed", "एनडीआरआई प्रमाणित शुद्ध नस्ल"],
  "express_deal": ["Express Deal", "एक्सप्रेस डील"],
  "latest_updates": ["Latest Updates", "नवीनतम अपडेट"],
  "read_more": ["Read More", "और पढ़ें"],
  "items": ["Items", "वस्तुएँ"],
  "available": ["Available", "उपलब्ध"],
  "register_seller": ["Register as Livestock Seller", "पशु विक्रेता के रूप में पंजीकरण"],
  "register_supplier": ["Register as Input Supplier / Manufacturer", "इनपुट आपूर्तिकर्ता के रूप में पंजीकरण"],
  "apply_cert": ["Apply for Certificate", "प्रमाणपत्र हेतु आवेदन"],
  "track_app": ["Track Application", "आवेदन ट्रैक करें"],
  "verify_qr": ["Scan / Verify QR", "क्यूआर सत्यापित करें"],
  "book_slot": ["Book Slot", "स्लॉट बुक करें"],
  "track_id": ["Track ID", "आईडी ट्रैक करें"],
  "verify_now": ["Verify Now", "अभी सत्यापित करें"],
  "overview": ["Overview", "समग्र सारांश"],
  "my_listings": ["My Animal Listings", "मेरी पशु सूची"],
  "add_animal": ["Add New Animal", "नया पशु जोड़ें"],
  "enq_received": ["Enquiries Received", "प्राप्त पूछताछ"],
  "enq_sent": ["Enquiries Sent", "भेजी गई पूछताछ"],
  "bp_cert": ["NDRI Breed Purity Certificate", "एनडीआरआई नस्ल शुद्धता प्रमाणपत्र"],
  "subscription": ["Subscription & Points", "सदस्यता व अंक"],
  "my_orders": ["My Orders", "मेरे ऑर्डर"],
  "saved": ["Saved Dairy Animals", "सहेजे गए पशु"],
  "helpline": ["Toll-Free Helpline", "टोल-फ्री हेल्पलाइन"],
  "quick_links": ["Quick Links", "त्वरित लिंक"],
  "information": ["Information", "जानकारी"],
  "policies": ["Policies & Compliance", "नीतियाँ व अनुपालन"],
};

/* ---- module-level translation state so T() works anywhere (helpers, constants, JSX) ---- */
let CUR: { lang: Lang; tr: Record<string, string> } = {
  lang: ((typeof localStorage !== "undefined" && (localStorage.getItem("lang") as Lang)) || "en"),
  tr: {},
};
/** Translate a UI string: returns the Hindi from `ui_translations` when the toggle is on हिन्दी, else the English. */
export function T(s: string | null | undefined): string {
  if (!s) return "";
  if (CUR.lang !== "hi") return s;
  const hit = CUR.tr[s] ?? CUR.tr[s.trim()];
  return hit && hit.length ? hit : s;
}
/** Translate into an explicit language (used where a document has its own language switch). */
export function tx(s: string | null | undefined, lang: Lang): string {
  if (!s) return "";
  if (lang !== "hi") return s;
  const hit = CUR.tr[s] ?? CUR.tr[s.trim()];
  return hit && hit.length ? hit : s;
}
/* ---- machine translation (Bhashini, via POST /api/translate) for text people typed in ----
 * Listing titles, enquiry messages, health notes, certificate remarks… have no dictionary entry.
 * In Hindi mode M(text) returns the cached translation when we have it, otherwise queues the
 * text, returns the source, and the provider re-renders once the batch comes back. Results are
 * cached in memory and on the server (mt_cache), so each string hits Bhashini once. */
const MT: Record<string, string> = {};
const MT_PENDING = new Set<string>();
let mtTimer: ReturnType<typeof setTimeout> | null = null;
let mtEnabled: boolean | null = null; // null = unknown until /translate/status answers
let mtNotify: (() => void) | null = null;
function mtFlush() {
  mtTimer = null;
  const batch = Array.from(MT_PENDING).slice(0, 60);
  if (!batch.length) return;
  batch.forEach((s) => MT_PENDING.delete(s));
  api.post("/translate", { texts: batch, target: "hi" }).then((r) => {
    const items: string[] = r.data?.items || [];
    batch.forEach((s, i) => { MT[s] = items[i] || s; });
    if (typeof r.data?.configured === "boolean") mtEnabled = r.data.configured;
    mtNotify?.();
    if (MT_PENDING.size) mtTimer = setTimeout(mtFlush, 30);
  }).catch(() => { batch.forEach((s) => { MT[s] = s; }); });
}
/** Translate user-written text into `lang` via Bhashini (async; source until the translation arrives). */
export function mx(s: string | null | undefined, lang: Lang): string {
  if (!s) return "";
  if (lang !== "hi") return s;
  const k = s.trim();
  if (!k || /^[\d\s.,:/#₹%()+-]*$/.test(k)) return s;
  const dict = CUR.tr[s] ?? CUR.tr[k];
  if (dict) return dict;
  const hit = MT[k];
  if (hit !== undefined) return hit;
  if (mtEnabled === false || k.length > 1000) return s;
  if (!MT_PENDING.has(k)) { MT_PENDING.add(k); if (!mtTimer) mtTimer = setTimeout(mtFlush, 40); }
  return s;
}
/** Machine-translate user text for the current UI language. */
export const M = (s: string | null | undefined) => mx(s, CUR.lang);
/** Whether Bhashini machine translation is configured on the server (null until known). */
export const mtConfigured = () => mtEnabled;

/** Current language (for date/number locales outside React components). */
export const curLang = (): Lang => CUR.lang;
export const locale = () => (CUR.lang === "hi" ? "hi-IN" : "en-IN");

interface Ctx {
  lang: Lang;
  setLang: (l: Lang) => void;
  /** CMS copy by key (falls back to English, then to the key's fallback). */
  t: (key: string, fallback?: string) => string;
  /** UI label by dictionary key. */
  L: (key: string) => string;
  /** UI string translation (same as the exported T). */
  T: (s: string) => string;
  /** Pick a localised field off a DB row: pick(row, 'title') → title_hi when Hindi (machine-translated when the Hindi column is empty). */
  pick: <T extends Record<string, any>>(row: T, field: string) => string;
  /** Machine translation (Bhashini) of user-written text in Hindi mode. */
  M: (s: string | null | undefined) => string;
  loaded: boolean;
  /** Re-fetch the CMS map + translations (after admin edits). */
  reload: () => void;
  num: (n: number | string | undefined | null) => string;
}

const C = createContext<Ctx>(null as any);
export const useContent = () => useContext(C);

export function ContentProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem("lang") as Lang) || "en");
  const [map, setMap] = useState<Record<string, Entry>>({});
  const [tr, setTr] = useState<Record<string, string>>({});
  const [loaded, setLoaded] = useState(false);
  const [mtVersion, setMtVersion] = useState(0);
  useEffect(() => {
    mtNotify = () => setMtVersion((v) => v + 1);
    api.get("/translate/status").then((r) => { mtEnabled = !!r.data?.configured; }).catch(() => { mtEnabled = false; });
    return () => { mtNotify = null; };
  }, []);

  const reload = () => {
    api.get("/translations").then((r) => setTr(r.data)).catch(() => {});
    return api.get("/content").then((r) => setMap(r.data)).catch(() => {}).finally(() => setLoaded(true));
  };
  useEffect(() => { reload(); }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  // Keep the module-level state in sync *before* children render.
  CUR = { lang, tr };

  const value = useMemo<Ctx>(() => ({
    lang,
    setLang: (l) => {
      localStorage.setItem("lang", l);
      setApiLang(l);
      setLangState(l);
      // persist on the account (ignored when not signed in) so e-mails use this language
      api.put("/auth/lang", { lang: l }).catch(() => {});
    },
    t: (key, fallback = "") => {
      const e = map[key];
      if (!e) return fallback;
      return (lang === "hi" && e.v_hi) ? e.v_hi : (e.v ?? fallback);
    },
    L: (key) => {
      const e = LABELS[key];
      if (!e) return T(key);
      return lang === "hi" ? e[1] : e[0];
    },
    T,
    pick: (row, field) => {
      if (!row) return "";
      const hi = row[field + "_hi"];
      if (lang === "hi") return hi || M(row[field]);
      return row[field] ?? "";
    },
    M,
    loaded,
    reload,
    num: (n) => (n == null || n === "" ? "—" : Number(n).toLocaleString("en-IN")),
  }), [lang, map, tr, loaded, mtVersion]);

  // Keyed on language so every page (including ones that only use T()) re-renders on toggle.
  // Children wait for the dictionaries once, so Hindi never flashes English.
  return <C.Provider value={value}>{loaded ? <Fragment key={lang}>{children}</Fragment> : null}</C.Provider>;
}
