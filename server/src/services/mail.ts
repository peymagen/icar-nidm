import nodemailer, { Transporter } from "nodemailer";
import { config } from "../config";
import { tr, trMany, Lang } from "./i18n";

let transporter: Transporter | null = null;

if (config.smtp.enabled) {
  transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
  });
  console.log("✓ SMTP mail configured");
}

export interface Mail { subject: string; html: string; lang: Lang }

/**
 * Send an email. When SMTP is not configured, the message is logged to the
 * console instead (so OTP / notifications are still visible in dev).
 * Accepts either (to, subject, html) or (to, Mail) built by `templates`.
 */
export async function sendMail(to: string, subjectOrMail: string | Mail | Promise<Mail>, html?: string) {
  if (!to) return;
  const m = typeof subjectOrMail === "string" ? { subject: subjectOrMail, html: html || "", lang: "en" as Lang } : await subjectOrMail;
  if (!transporter) {
    console.log(`\n✉ [DEV MAIL] To: ${to} (${m.lang})\n  Subject: ${m.subject}\n  ${m.html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()}\n`);
    return;
  }
  try {
    await transporter.sendMail({ from: config.smtp.from, to, subject: m.subject, html: m.html });
  } catch (e) {
    console.warn("Mail send failed:", (e as Error).message);
  }
}

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] as string));

/**
 * Every template is written in English and localised through the server dictionary / Bhashini
 * (`tr`), so e-mails follow the recipient's language preference (users.lang) or, for people who
 * are not signed in yet (OTP), the language of the request. Dynamic parts (listing titles,
 * buyer messages) are machine-translated too when Bhashini is configured; otherwise they are
 * sent as written.
 */
async function wrap(lang: Lang, title: string, body: string): Promise<Mail> {
  const [brand, subtitle, footer] = await trMany([
    "DHENUHAAT · ICAR-NDRI, Karnal",
    "Dairy Animal E-Commerce Portal",
    "This is an automated message from the Dairy Animal E-Commerce Portal.",
  ], lang);
  const html = `
  <div lang="${lang}" dir="ltr" style="font-family:Arial,'Noto Sans Devanagari',sans-serif;max-width:560px;margin:auto;border:1px solid #e3e9ef;border-radius:10px;overflow:hidden">
    <div style="background:#fff;padding:12px 20px 0;text-align:center"><img src="${config.clientOrigin}/assets/img/logo.jpg" alt="DhenuHaat" height="64" style="height:64px;width:auto"></div>
    <div style="background:#2ea3f2;color:#fff;padding:12px 20px;font-weight:700">${esc(brand)}<div style="font-weight:400;font-size:12px;opacity:.9">${esc(subtitle)}</div></div>
    <div style="padding:20px;color:#171d18">
      <h2 style="color:#0c4425;margin-top:0">${esc(title)}</h2>
      ${body}
      <p style="color:#5b6b7b;font-size:12px;margin-top:24px">${esc(footer)}</p>
    </div>
  </div>`;
  return { subject: title, html, lang };
}

export const templates = {
  async otp(code: string, lang: Lang = "en"): Promise<Mail> {
    const [title, l1, l2] = await trMany([
      "Your DHENUHAAT verification code",
      "Use this One-Time Password to verify your account:",
      "It expires in 10 minutes.",
    ], lang);
    return wrap(lang, title, `<p>${esc(l1)}</p>
      <p style="font-size:30px;font-weight:800;letter-spacing:6px;color:#2ea3f2">${esc(code)}</p>
      <p>${esc(l2)}</p>`);
  },

  async enquiry(seller: string, animal: string, buyer: string, msg: string, lang: Lang = "en"): Promise<Mail> {
    const [title, hello, enquired, about, respond] = await trMany([
      "New enquiry on your listing", "Hello", "enquired about", "Message:",
      "Sign in to your seller dashboard to respond directly. Price, inspection and delivery are settled directly with the buyer; no payment is collected on the portal.",
    ], lang);
    // user-written text goes through Bhashini only (never the UI dictionary)
    const [animalHi, msgHi] = lang === "hi" ? await trMany([animal, msg], lang) : [animal, msg];
    return wrap(lang, title, `<p>${esc(hello)} ${esc(seller)},</p>
      <p><b>${esc(buyer)}</b> ${esc(enquired)} <b>${esc(animalHi)}</b>${lang === "hi" && animalHi !== animal ? ` <span style="color:#5b6b7b">(${esc(animal)})</span>` : ""}.</p>
      <p>${esc(about)}</p>
      <blockquote style="border-left:3px solid #2ea3f2;padding-left:12px;color:#5b6b7b">${esc(msgHi)}${lang === "hi" && msgHi !== msg ? `<br><small>${esc(msg)}</small>` : ""}</blockquote>
      <p>${esc(respond)}</p>`);
  },

  async order(orderNo: string, total: number, lang: Lang = "en", method: "cod" | "supplier" = "cod"): Promise<Mail> {
    const [title, placed, forAmt, next] = await trMany([
      "Order placed", "Your order", "for",
      method === "supplier"
        ? "The supplier will confirm and arrange delivery directly. Pay the supplier by the method they have stated (e.g. UPI QR on their website); no payment is collected on the portal."
        : "The supplier will confirm and arrange delivery directly. Payment is Cash on Delivery.",
    ], lang);
    const amount = "₹" + total.toLocaleString(lang === "hi" ? "hi-IN" : "en-IN");
    return wrap(lang, `${title} · ${orderNo}`, `<p>${esc(placed)} <b>${esc(orderNo)}</b> ${esc(forAmt)} <b>${esc(amount)}</b>.</p>
      <p>${esc(next)}</p>`);
  },

  async orderSupplier(orderNo: string, total: number, itemCount: number, buyer: string, lang: Lang = "en", method: "cod" | "supplier" = "cod"): Promise<Mail> {
    const [title, got, forAmt, itemsLbl, from, next, open] = await trMany([
      "New order on your store", "You have received a new order", "worth", "Items:", "Buyer:",
      method === "supplier"
        ? "Collect payment directly by the method you have stated (e.g. your UPI QR); no payment is collected on the portal."
        : "This is a Cash on Delivery order; collect payment on delivery.",
      "Sign in to your supplier dashboard to view the delivery address and update the status.",
    ], lang);
    const amount = "₹" + total.toLocaleString(lang === "hi" ? "hi-IN" : "en-IN");
    return wrap(lang, `${title} · ${orderNo}`, `<p>${esc(got)} <b>${esc(orderNo)}</b> ${esc(forAmt)} <b>${esc(amount)}</b>.</p>
      <p>${esc(itemsLbl)} <b>${esc(String(itemCount))}</b>${buyer ? ` · ${esc(from)} <b>${esc(buyer)}</b>` : ""}</p>
      <p>${esc(next)}</p>
      <p>${esc(open)}</p>`);
  },

  async orderStatus(orderNo: string, status: string, lang: Lang = "en"): Promise<Mail> {
    const label: Record<string, string> = { placed: "Placed", confirmed: "Confirmed", dispatched: "Dispatched", delivered: "Delivered", cancelled: "Cancelled" };
    const [title, body, next] = await trMany([
      "Order status update", "The status of your order",
      "Sign in to your dashboard to see the full details.",
    ], lang);
    const [st, isNow] = await trMany([label[status] || status, "is now"], lang);
    return wrap(lang, `${title} · ${orderNo}`, `<p>${esc(body)} <b>${esc(orderNo)}</b> ${esc(isNow)}: <b>${esc(st)}</b>.</p><p>${esc(next)}</p>`);
  },

  async enquiryStatus(animal: string, status: string, lang: Lang = "en"): Promise<Mail> {
    const label: Record<string, string> = { new: "New", contacted: "Contacted", answered: "Answered", closed: "Closed" };
    const [title, body, next] = await trMany([
      "Enquiry status update", "The status of your enquiry on",
      "Sign in to your dashboard to view the conversation. Price, inspection and delivery are settled directly with the seller.",
    ], lang);
    const [animalHi] = lang === "hi" ? await trMany([animal], lang) : [animal];
    const [st, isNow] = await trMany([label[status] || status, "is now"], lang);
    return wrap(lang, title, `<p>${esc(body)} <b>${esc(animalHi)}</b>${lang === "hi" && animalHi !== animal ? ` <span style="color:#5b6b7b">(${esc(animal)})</span>` : ""} ${esc(isNow)}: <b>${esc(st)}</b>.</p><p>${esc(next)}</p>`);
  },

  async orderStatusSupplier(orderNo: string, status: string, lang: Lang = "en"): Promise<Mail> {
    const label: Record<string, string> = { placed: "Placed", confirmed: "Confirmed", dispatched: "Dispatched", delivered: "Delivered", cancelled: "Cancelled" };
    const [title, body, next] = await trMany([
      "Order status update", "An NDRI administrator updated the status of order",
      "Sign in to your supplier dashboard for the full order details.",
    ], lang);
    const [st, isNow] = await trMany([label[status] || status, "to"], lang);
    return wrap(lang, `${title} · ${orderNo}`, `<p>${esc(body)} <b>${esc(orderNo)}</b> ${esc(isNow)} <b>${esc(st)}</b>.</p><p>${esc(next)}</p>`);
  },

  async enquiryStatusSeller(animal: string, status: string, lang: Lang = "en"): Promise<Mail> {
    const label: Record<string, string> = { new: "New", contacted: "Contacted", answered: "Answered", closed: "Closed" };
    const [title, body, next] = await trMany([
      "Enquiry status update", "An NDRI administrator updated the status of the enquiry on your listing",
      "Sign in to your seller dashboard to view it.",
    ], lang);
    const [animalHi] = lang === "hi" ? await trMany([animal], lang) : [animal];
    const [st, isNow] = await trMany([label[status] || status, "to"], lang);
    return wrap(lang, title, `<p>${esc(body)} <b>${esc(animalHi)}</b>${lang === "hi" && animalHi !== animal ? ` <span style="color:#5b6b7b">(${esc(animal)})</span>` : ""} ${esc(isNow)} <b>${esc(st)}</b>.</p><p>${esc(next)}</p>`);
  },

  async certIssued(name: string, certNo: string, lang: Lang = "en", grade?: number | null): Promise<Mail> {
    const [title, issued, no, verify, gradeLbl] = await trMany([
      "Breed Purity Certificate issued",
      "The NDRI Breed Purity Certificate for", "Certificate No:",
      "Sign in to download the digitally signed PDF. Anyone can verify it with the certificate number or QR code.",
      "Purity grade (1–5):",
    ], lang);
    const [nameHi] = lang === "hi" ? await trMany([name], lang) : [name];
    const hasBeen = await tr("has been issued.", lang);
    const gradeLine = grade ? `<p>${esc(gradeLbl)} <b>${esc(String(grade))}</b></p>` : "";
    return wrap(lang, title, `<p>${esc(issued)} <b>${esc(nameHi)}</b> ${esc(hasBeen)}</p>
      <p>${esc(no)} <b>${esc(certNo)}</b></p>
      ${gradeLine}
      <p>${esc(verify)}</p>`);
  },

  async certStatus(name: string, status: string, lang: Lang = "en"): Promise<Mail> {
    const label: Record<string, string> = { submitted: "Application Submitted", under_process: "Under Process", rejected: "Application Rejected" };
    const [title, body, next] = await trMany([
      "Certificate application update",
      "The status of the Breed Purity Certificate application for",
      "Track the application from your seller dashboard.",
    ], lang);
    const [nameHi, st, isNow] = await trMany([name, label[status] || status, "is now"], lang);
    return wrap(lang, title, `<p>${esc(body)} <b>${esc(nameHi)}</b> ${esc(isNow)}: <b>${esc(st)}</b>.</p><p>${esc(next)}</p>`);
  },
};
