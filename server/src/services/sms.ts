import { config } from "../config";
import { trMany, Lang } from "./i18n";

/**
 * SMS notifications (OTP, enquiry, order, certificate) in the recipient's language.
 *
 * Templates are written in English and localised through the same dictionary / Bhashini chain as the
 * e-mails (`tr`), so the हिन्दी toggle reaches the phone too. Hindi messages are sent as Unicode SMS.
 *
 * Providers (SMS_PROVIDER):
 *   console  – default; logs "[DEV SMS]" (no gateway configured)
 *   msg91    – MSG91 Flow API (DLT template ids per message, variables ##otp## etc.)
 *   fast2sms – Fast2SMS bulkV2 (quick route; DLT route when a template id is configured)
 *   http     – any HTTP gateway (NIC SMS gateway, Textlocal, Kaleyra…) via a URL/body template
 *              with {to} {text} {sender} {unicode} {template} placeholders.
 * Indian TRAI/DLT rules require every transactional text to be a registered template; the ids
 * go in SMS_DLT_TEMPLATES as JSON: {"otp":{"en":"1107...","hi":"1107..."}, "enquiry":{...}}.
 */

export interface Sms { text: string; lang: Lang; kind: string; vars: Record<string, string> }

const TIMEOUT_MS = 10000;
const hasUnicode = (s: string) => /[^\u0000-\u007f]/.test(s);
let lastError = "";

/** Normalise an Indian mobile number to 91XXXXXXXXXX (digits only). */
export function normalisePhone(raw: string | null | undefined): string {
  const d = String(raw || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.length === 10) return config.sms.countryCode + d;
  if (d.length === 11 && d.startsWith("0")) return config.sms.countryCode + d.slice(1);
  return d;
}

export const smsEnabled = () => config.sms.provider !== "console" && !!(config.sms.apiKey || config.sms.httpUrl);
export const smsStatus = () => ({ configured: smsEnabled(), provider: config.sms.provider, sender: config.sms.senderId, lastError: lastError || null });

const dltTemplate = (kind: string, lang: Lang): string => {
  const t = config.sms.dltTemplates[kind];
  if (!t) return "";
  return typeof t === "string" ? t : t[lang] || t.en || "";
};

async function request(url: string, init: RequestInit) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(url, { ...init, signal: ctl.signal });
    const body = await r.text();
    if (!r.ok) throw new Error(`HTTP ${r.status}: ${body.slice(0, 200)}`);
    return body;
  } finally { clearTimeout(timer); }
}

async function deliver(to: string, m: Sms) {
  const unicode = hasUnicode(m.text);
  const template = dltTemplate(m.kind, m.lang);
  const { provider, apiKey, senderId, httpUrl, httpMethod, httpBody, httpHeaders } = config.sms;

  if (provider === "msg91") {
    // Flow API: the registered DLT template carries the wording; we send the variables.
    if (template) {
      await request("https://control.msg91.com/api/v5/flow/", {
        method: "POST",
        headers: { "Content-Type": "application/json", authkey: apiKey },
        body: JSON.stringify({ template_id: template, sender: senderId, short_url: "0", recipients: [{ mobiles: to, ...m.vars }] }),
      });
    } else {
      const q = new URLSearchParams({ authkey: apiKey, mobiles: to, message: m.text, sender: senderId, route: "4", country: config.sms.countryCode, unicode: unicode ? "1" : "0" });
      await request("https://api.msg91.com/api/sendhttp.php?" + q.toString(), { method: "GET" });
    }
    return;
  }

  if (provider === "fast2sms") {
    const body: Record<string, string> = template
      ? { route: "dlt", sender_id: senderId, message: template, variables_values: Object.values(m.vars).join("|"), numbers: to.replace(/^91/, "") }
      : { route: "q", message: m.text, language: unicode ? "unicode" : "english", numbers: to.replace(/^91/, "") };
    await request("https://www.fast2sms.com/dev/bulkV2", {
      method: "POST",
      headers: { "Content-Type": "application/json", authorization: apiKey },
      body: JSON.stringify(body),
    });
    return;
  }

  if (provider === "http") {
    const fill = (s: string) => s
      .replace(/\{to\}/g, encodeURIComponent(to)).replace(/\{text\}/g, encodeURIComponent(m.text))
      .replace(/\{sender\}/g, encodeURIComponent(senderId)).replace(/\{unicode\}/g, unicode ? "1" : "0")
      .replace(/\{template\}/g, encodeURIComponent(template)).replace(/\{key\}/g, encodeURIComponent(apiKey));
    const fillRaw = (s: string) => s
      .replace(/\{to\}/g, to).replace(/\{text\}/g, m.text).replace(/\{sender\}/g, senderId)
      .replace(/\{unicode\}/g, unicode ? "1" : "0").replace(/\{template\}/g, template).replace(/\{key\}/g, apiKey);
    const headers: Record<string, string> = { ...httpHeaders };
    let body: string | undefined;
    if (httpMethod === "POST") {
      body = httpBody.trim().startsWith("{") ? fillRaw(httpBody) : fill(httpBody);
      headers["Content-Type"] = headers["Content-Type"] || (body.startsWith("{") ? "application/json" : "application/x-www-form-urlencoded");
    }
    await request(fill(httpUrl), { method: httpMethod, headers, body });
    return;
  }
}

/**
 * Send an SMS. Never throws: a gateway failure is logged and recorded in smsStatus().
 * Without a provider the message is printed to the console (like [DEV MAIL]).
 */
export async function sendSms(phone: string | null | undefined, msg: Sms | Promise<Sms>) {
  const to = normalisePhone(phone);
  if (!to) return;
  const m = await msg;
  if (!smsEnabled()) {
    console.log(`\n📱 [DEV SMS] To: +${to} (${m.lang}${hasUnicode(m.text) ? ", unicode" : ""})\n  ${m.text}\n`);
    return;
  }
  try {
    await deliver(to, m);
    lastError = "";
  } catch (e) {
    lastError = (e as Error).message;
    console.warn("SMS send failed:", lastError);
  }
}

/** Keep transactional texts short: one SMS is 160 GSM chars or 70 Unicode (Hindi) chars per segment. */
const sign = (lang: Lang) => (lang === "hi" ? "- धेनुहाट, आईसीएआर-एनडीआरआई करनाल" : "- DHENUHAAT, ICAR-NDRI Karnal");

export const smsTemplates = {
  async otp(code: string, lang: Lang = "en"): Promise<Sms> {
    const [a] = await trMany(["is your DHENUHAAT verification code. Valid for 10 minutes. Do not share it with anyone."], lang);
    return { kind: "otp", lang, vars: { otp: code }, text: `${code} ${a} ${sign(lang)}` };
  },

  async enquiry(animal: string, buyer: string, lang: Lang = "en"): Promise<Sms> {
    const [a, b] = await trMany(["New enquiry from", "on your listing"], lang);
    const [animalHi] = lang === "hi" ? await trMany([animal], lang) : [animal];
    const [c] = await trMany(["Sign in to the seller dashboard to respond."], lang);
    return { kind: "enquiry", lang, vars: { buyer, animal: animalHi }, text: `${a} ${buyer} ${b} "${animalHi}". ${c} ${sign(lang)}` };
  },

  async order(orderNo: string, total: number, lang: Lang = "en", method: "cod" | "supplier" = "cod"): Promise<Sms> {
    const amount = "Rs." + total.toLocaleString(lang === "hi" ? "hi-IN" : "en-IN");
    const [a, b, c] = await trMany(["Your order", "for",
      method === "supplier" ? "is placed. Pay the supplier directly as they instruct. The supplier will contact you for delivery."
        : "is placed. Payment: Cash on Delivery. The supplier will contact you for delivery."], lang);
    return { kind: "order", lang, vars: { order: orderNo, amount }, text: `${a} ${orderNo} ${b} ${amount} ${c} ${sign(lang)}` };
  },

  async orderSupplier(orderNo: string, total: number, lang: Lang = "en", method: "cod" | "supplier" = "cod"): Promise<Sms> {
    const amount = "Rs." + total.toLocaleString(lang === "hi" ? "hi-IN" : "en-IN");
    const [a, b, c] = await trMany(["New order", "worth",
      method === "supplier" ? "on your store. Collect payment directly as you instruct. Sign in to the supplier dashboard to fulfil it."
        : "on your store (Cash on Delivery). Sign in to the supplier dashboard to fulfil it."], lang);
    return { kind: "order_supplier", lang, vars: { order: orderNo, amount }, text: `${a} ${orderNo} ${b} ${amount} ${c} ${sign(lang)}` };
  },

  async orderStatus(orderNo: string, status: string, lang: Lang = "en"): Promise<Sms> {
    const label: Record<string, string> = { placed: "Placed", confirmed: "Confirmed", dispatched: "Dispatched", delivered: "Delivered", cancelled: "Cancelled" };
    const [a, b, st] = await trMany(["Your order", "is now:", label[status] || status], lang);
    const [c] = await trMany(["Sign in to your dashboard for details."], lang);
    return { kind: "order_status", lang, vars: { order: orderNo, status: st }, text: `${a} ${orderNo} ${b} ${st}. ${c} ${sign(lang)}` };
  },

  async enquiryStatus(animal: string, status: string, lang: Lang = "en"): Promise<Sms> {
    const label: Record<string, string> = { new: "New", contacted: "Contacted", answered: "Answered", closed: "Closed" };
    const [a, b, st] = await trMany(["Your enquiry on", "is now:", label[status] || status], lang);
    const [animalHi] = lang === "hi" ? await trMany([animal], lang) : [animal];
    const [c] = await trMany(["Sign in to your dashboard to view it."], lang);
    return { kind: "enquiry_status", lang, vars: { animal: animalHi, status: st }, text: `${a} "${animalHi}" ${b} ${st}. ${c} ${sign(lang)}` };
  },

  async orderStatusSupplier(orderNo: string, status: string, lang: Lang = "en"): Promise<Sms> {
    const label: Record<string, string> = { placed: "Placed", confirmed: "Confirmed", dispatched: "Dispatched", delivered: "Delivered", cancelled: "Cancelled" };
    const [a, b, st] = await trMany(["NDRI admin updated order", "to:", label[status] || status], lang);
    const [c] = await trMany(["Sign in to your supplier dashboard for details."], lang);
    return { kind: "order_status", lang, vars: { order: orderNo, status: st }, text: `${a} ${orderNo} ${b} ${st}. ${c} ${sign(lang)}` };
  },

  async enquiryStatusSeller(animal: string, status: string, lang: Lang = "en"): Promise<Sms> {
    const label: Record<string, string> = { new: "New", contacted: "Contacted", answered: "Answered", closed: "Closed" };
    const [a, b, st] = await trMany(["NDRI admin updated the enquiry on", "to:", label[status] || status], lang);
    const [animalHi] = lang === "hi" ? await trMany([animal], lang) : [animal];
    const [c] = await trMany(["Sign in to your seller dashboard to view it."], lang);
    return { kind: "enquiry_status", lang, vars: { animal: animalHi, status: st }, text: `${a} "${animalHi}" ${b} ${st}. ${c} ${sign(lang)}` };
  },

  async certIssued(name: string, certNo: string, lang: Lang = "en", grade?: number | null): Promise<Sms> {
    const [a, b] = await trMany(["NDRI Breed Purity Certificate", "has been issued. Certificate No:"], lang);
    const [nameHi] = lang === "hi" ? await trMany([name], lang) : [name];
    const [c, g] = await trMany(["Download the signed PDF from your dashboard.", "Grade"], lang);
    const gradeTxt = grade ? ` ${g} ${grade}/5.` : "";
    return { kind: "cert_issued", lang, vars: { animal: nameHi, cert: certNo }, text: `${a} ${lang === "hi" ? `(${nameHi})` : `for ${nameHi}`} ${b} ${certNo}.${gradeTxt} ${c} ${sign(lang)}` };
  },

  async certStatus(name: string, status: string, lang: Lang = "en"): Promise<Sms> {
    const label: Record<string, string> = { submitted: "Application Submitted", under_process: "Under Process", rejected: "Application Rejected" };
    const [a, b, st] = await trMany(["Breed Purity Certificate application for", "is now:", label[status] || status], lang);
    const [nameHi] = lang === "hi" ? await trMany([name], lang) : [name];
    return { kind: "cert_status", lang, vars: { animal: nameHi, status: st }, text: `${a} ${nameHi} ${b} ${st}. ${sign(lang)}` };
  },
};
