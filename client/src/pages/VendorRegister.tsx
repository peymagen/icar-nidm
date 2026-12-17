import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Page, Crumb, StatusChip, money } from "../components/Layout";
import Captcha, { CaptchaState } from "../components/Captcha";
import Icon from "../components/Icon";
import { api } from "../api/client";
import { pay } from "../api/payments";
import { useAuth } from "../auth";
import { useContent, T, curLang } from "../content";
import { VendorPlan } from "../types";

const CATEGORIES = [
  { key: "feed", label: "Animal Feed", hi: "पशु आहार", icon: "droplet" },
  { key: "veterinary", label: "Veterinary Medicine / Supplements", hi: "पशु चिकित्सा / अनुपूरक", icon: "stethoscope" },
  { key: "equipment", label: "Dairy Equipment", hi: "डेयरी उपकरण", icon: "settings" },
  { key: "other", label: "Others", hi: "अन्य", icon: "list-check" },
];

const STEPS = ["Category", "Director", "Company", "Account", "Plan & Terms", "Pay"];

const TERMS = [
  "ICAR-NDRI will collect only the subscription charges from vendors. All subsequent transactions and dealings will be directly between the vendor and the customer.",
  "Customers may place orders through the portal; however, product delivery, payment, returns, refunds and cancellations shall be managed solely by the vendor.",
  "Vendors shall be responsible for addressing and resolving all customer complaints regarding damaged, leaking, broken-seal, underweight/under-volume or expired products based on photo/video evidence provided by customers, with all grievances handled directly between the vendor and the customer.",
  "ICAR-NDRI shall not be responsible for any grievances, complaints or disputes raised by either the customer or the vendor.",
  "The competent authority of ICAR-NDRI shall have the sole right to remove, terminate or deactivate any vendor's registration or subscription without prior notice in cases where frequent complaints are received from customers or users.",
];

const EMPTY = {
  category: "", director_name: "", director_phone: "", director_email: "", password: "", aadhaar: "",
  company_name: "", company_address: "", company_pincode: "", state: "", district: "",
  company_brief: "", gstin: "", pan: "",
  bank_name: "", account_number: "", account_holder: "", ifsc: "", upi: "",
  support_phone: "", support_email: "", plan: "",
};

/** Resize an image file to a <=1000px JPEG data-URL; non-images stored raw. */
function readFile(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(new Error("read")); r.readAsDataURL(file); });
  }
  return new Promise((res, rej) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => { const c = document.createElement("canvas"); const s = Math.min(1, 1000 / img.width); c.width = img.width * s; c.height = img.height * s; c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL("image/jpeg", 0.8)); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("img")); };
    img.src = url;
  });
}

// Module-scope field helpers (stable identity → inputs keep focus across renders).
const Txt = ({ f, set, k, label, type = "text", ph, req, max }: any) => (
  <div className="field"><label className="fld">{label}{req && <span className="red"> *</span>}</label>
    <input className="input" type={type} maxLength={max} placeholder={ph ? T(ph) : undefined} value={f[k] ?? ""} onChange={(e) => set(k, e.target.value)} /></div>
);
const Doc = ({ docs, onDoc, k, label, optional }: any) => (
  <div className="field"><label className="fld">{label}{optional && <span className="muted"> {T("(optional)")}</span>}</label>
    <input type="file" accept="image/*,application/pdf" onChange={(e) => onDoc(k, e)} />
    {docs[k] && <span className="xs" style={{ color: "#2e6a45", display: "block", marginTop: 4 }}><Icon name="check-circle" size={12} /> {T("Uploaded")}</span>}</div>
);

export default function VendorRegister() {
  const nav = useNavigate();
  const { afterRegister } = useAuth();
  const { t } = useContent();
  const [step, setStep] = useState(1);
  const [f, setF] = useState<any>(EMPTY);
  const [docs, setDocs] = useState<Record<string, string>>({});
  const [plans, setPlans] = useState<VendorPlan[]>([]);
  const [agreed, setAgreed] = useState(false);
  const [cap, setCap] = useState<CaptchaState>({ id: "", value: "" });
  const [sub, setSub] = useState<"review" | "otp">("review");
  const [otp, setOtp] = useState("");
  const [devOtp, setDevOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => { api.get("/vendors/plans").then((r) => setPlans(r.data)).catch(() => setPlans([])); }, []);
  const set = (k: string, v: any) => setF((s: any) => ({ ...s, [k]: v }));
  const briefWords = f.company_brief.trim() ? f.company_brief.trim().split(/\s+/).length : 0;

  async function onDoc(key: string, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    try { const url = await readFile(file); setDocs((d) => ({ ...d, [key]: url })); }
    catch { setErr(T("Could not read that file.")); }
  }

  function validate(s: number): string {
    if (s === 1 && !f.category) return T("Please choose a product category.");
    if (s === 2 && (!f.director_name || !f.director_phone || (f.password || "").length < 8)) return T("Name, phone and a password (8+ characters) are required.");
    if (s === 3 && (!f.company_name || !f.company_address || !f.company_pincode)) return T("Company name, address and PIN code are required.");
    if (s === 4 && (!f.bank_name || !f.account_number || !f.ifsc)) return T("Bank name, account number and IFSC are required.");
    if (s === 5 && !f.plan) return T("Please select a subscription plan.");
    return "";
  }
  function next() { const e = validate(step); if (e) { setErr(e); return; } setErr(""); setStep((s) => Math.min(6, s + 1)); }
  function back() { setErr(""); setStep((s) => Math.max(1, s - 1)); }

  async function sendOtp() {
    setErr(""); setBusy(true);
    try {
      const { data } = await api.post("/auth/request-otp", { phone: f.director_phone, email: f.director_email, captchaId: cap.id, captcha: cap.value });
      setDevOtp(data.devOtp || ""); setSub("otp");
    } catch (e: any) { setErr(e?.response?.data?.error || T("Could not send OTP")); } finally { setBusy(false); }
  }

  async function finish() {
    setErr(""); setBusy(true);
    try {
      const payload = {
        name: f.director_name, phone: f.director_phone, email: f.director_email || null, password: f.password, otp,
        category: f.category, plan: f.plan, agreed_terms: true,
        director_name: f.director_name, director_phone: f.director_phone, director_email: f.director_email || null,
        aadhaar: f.aadhaar, pan: f.pan,
        company_name: f.company_name, company_address: f.company_address, company_pincode: f.company_pincode,
        company_brief: f.company_brief, gstin: f.gstin, district: f.district || null, state: f.state || null,
        bank_name: f.bank_name, account_number: f.account_number, account_holder: f.account_holder,
        ifsc: f.ifsc, upi: f.upi, support_phone: f.support_phone, support_email: f.support_email,
        ...docs,
      };
      await api.post("/vendors/register", payload);     // creates account + logs in
      await afterRegister();
      const ok = await pay("vendor_subscription");       // subscription payment (mock when no keys)
      if (ok) { await afterRegister(); nav("/vendor"); }
      else { setErr(T("Payment was not completed. You can pay from your vendor dashboard.")); nav("/vendor"); }
    } catch (e: any) { setErr(e?.response?.data?.error || T("Registration failed")); setBusy(false); }
  }

  return (
    <Page>
      <Crumb items={[{ label: "Become a Vendor" }]} status={<StatusChip icon="building">{T("Supplier Onboarding")}</StatusChip>} />
      <div className="container">
        <div className="auth" style={{ maxWidth: 820 }}>
          <div className="card">
            <div className="row center gap10 mb14">
              <img src="/assets/img/logo-mark.png" alt="" style={{ width: 52, height: 52 }} />
              <div><h2 className="mb0">{T("Vendor Registration")} <span className="hi hi-annot" style={{ fontSize: 15, fontWeight: 600 }}>(विक्रेता पंजीकरण)</span></h2>
                <div className="xs muted">{T("Become our partner — grow your business on")} {t("portal.name", "DHENUHAAT")}</div></div>
            </div>

            {/* Stepper */}
            <div className="row wrap gap8" style={{ marginBottom: 18 }}>
              {STEPS.map((s, i) => (
                <div key={s} className="row center gap6" style={{ opacity: step >= i + 1 ? 1 : 0.45 }}>
                  <span className="ic-sq" style={{ width: 26, height: 26, background: step > i + 1 ? "#0c4425" : step === i + 1 ? "#2ea3f2" : "#dce7ef", color: step >= i + 1 ? "#fff" : "#171d18", fontSize: 12, fontWeight: 700 }}>
                    {step > i + 1 ? <Icon name="check" size={13} /> : i + 1}
                  </span>
                  <span className="xs b" style={{ whiteSpace: "nowrap" }}>{T(s)}</span>
                  {i < STEPS.length - 1 && <span className="muted" style={{ margin: "0 2px" }}>›</span>}
                </div>
              ))}
            </div>

            {/* Step 1 — category */}
            {step === 1 && (
              <div>
                <h3 className="mb6">{T("Step 1 · Product Category")}</h3>
                <p className="muted xs mt0">{T("What will you sell on the portal?")}</p>
                <div className="grid g2" style={{ gap: 10 }}>
                  {CATEGORIES.map((c) => (
                    <label key={c.key} className={`radio-card ${f.category === c.key ? "on" : ""}`} onClick={() => set("category", c.key)}>
                      <input type="radio" checked={f.category === c.key} readOnly /><span className="ic-sq"><Icon name={c.icon} /></span>
                      <div><b>{T(c.label)}</b>{curLang() !== "hi" && <div className="xs muted">{c.hi}</div>}</div>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Step 2 — director */}
            {step === 2 && (
              <div>
                <h3 className="mb6">{T("Step 2 · Director / CEO / Manager Details")}</h3>
                <div className="grid g2">
                  <Txt f={f} set={set} k="director_name" label={T("Full name")} req />
                  <Txt f={f} set={set} k="director_phone" label={T("Mobile number (for OTP & login)")} req ph="10-digit mobile" />
                  <Txt f={f} set={set} k="director_email" label={T("Email ID")} type="email" />
                  <Txt f={f} set={set} k="password" label={T("Create a password")} type="password" req ph="At least 8 characters" />
                  <div className="field"><label className="fld">{T("Aadhaar number")}</label>
                    <input className="input" inputMode="numeric" maxLength={12} placeholder="XXXX XXXX XXXX" value={f.aadhaar} onChange={(e) => set("aadhaar", e.target.value.replace(/\D/g, "").slice(0, 12))} />
                    <span className="xs muted"><Icon name="shield-check" size={11} /> {T("Only the last 4 digits are stored.")}</span></div>
                  <Doc docs={docs} onDoc={onDoc} k="aadhaar_doc" label={T("Upload Aadhaar document")} />
                </div>
              </div>
            )}

            {/* Step 3 — company */}
            {step === 3 && (
              <div>
                <h3 className="mb6">{T("Step 3 · Company / Firm Details")}</h3>
                <div className="grid g2">
                  <Txt f={f} set={set} k="company_name" label={T("Company / Firm name")} req />
                  <Txt f={f} set={set} k="company_pincode" label={T("PIN code")} req max={6} ph="132001" />
                </div>
                <div className="field"><label className="fld">{T("Company / Firm address")} <span className="red">*</span></label>
                  <textarea className="input" rows={2} value={f.company_address} onChange={(e) => set("company_address", e.target.value)} /></div>
                <div className="grid g2">
                  <div className="field"><label className="fld">{T("State")}</label><input className="input" value={f.state} onChange={(e) => set("state", e.target.value)} /></div>
                  <div className="field"><label className="fld">{T("District")}</label><input className="input" value={f.district} onChange={(e) => set("district", e.target.value)} /></div>
                </div>
                <div className="field"><label className="fld">{T("Brief about the company")} <span className="muted">({briefWords}/100 {T("words")})</span></label>
                  <textarea className="input" rows={4} value={f.company_brief} onChange={(e) => set("company_brief", e.target.value)} placeholder={T("Tell buyers about your products, experience and quality standards…")} />
                  {briefWords > 100 && <span className="xs red">{T("Please keep it within 100 words.")}</span>}</div>
                <div className="grid g2">
                  <Txt f={f} set={set} k="gstin" label={T("GSTIN number")} max={15} ph="22AAAAA0000A1Z5" />
                  <div className="field"><label className="fld">{T("PAN number")}</label>
                    <input className="input" maxLength={10} placeholder="ABCDE1234F" value={f.pan} onChange={(e) => set("pan", e.target.value.toUpperCase().slice(0, 10))} />
                    <span className="xs muted"><Icon name="shield-check" size={11} /> {T("Only the last 4 characters are stored.")}</span></div>
                  <Doc docs={docs} onDoc={onDoc} k="pan_doc" label={T("Upload PAN card")} />
                  <Doc docs={docs} onDoc={onDoc} k="other_doc" label={T("Other authentication document")} optional />
                </div>
              </div>
            )}

            {/* Step 4 — account */}
            {step === 4 && (
              <div>
                <h3 className="mb6">{T("Step 4 · Account Details")}</h3>
                <p className="muted xs mt0">{T("Buyers pay you directly — these details & QR are shown to them at checkout.")}</p>
                <div className="grid g2">
                  <Txt f={f} set={set} k="bank_name" label={T("Bank name")} req />
                  <Txt f={f} set={set} k="account_holder" label={T("Account holder name")} />
                  <Txt f={f} set={set} k="account_number" label={T("Account number")} req />
                  <Txt f={f} set={set} k="ifsc" label={T("IFSC code")} req max={11} ph="SBIN0001234" />
                  <Txt f={f} set={set} k="upi" label={T("UPI ID")} ph="name@bank" />
                </div>
                <div className="grid g2">
                  <Doc docs={docs} onDoc={onDoc} k="cancelled_cheque" label={T("Upload cancelled cheque")} />
                  <Doc docs={docs} onDoc={onDoc} k="qr_code" label={T("Upload payment QR code")} />
                </div>
              </div>
            )}

            {/* Step 5 — plan + responsibilities + terms */}
            {step === 5 && (
              <div>
                <h3 className="mb6">{T("Step 5 · Subscription Plan & Responsibilities")}</h3>
                <p className="muted xs mt0">{T("ICAR-NDRI collects only the subscription charge. Choose a plan:")}</p>
                <div className="grid g3" style={{ gap: 10 }}>
                  {plans.map((p) => (
                    <label key={p.plan_key} className={`plan ${f.plan === p.plan_key ? "gold" : ""}`} style={{ cursor: "pointer", borderWidth: f.plan === p.plan_key ? 2 : 1 }} onClick={() => set("plan", p.plan_key)}>
                      <h3 className="mb6">{curLang() === "hi" && p.name_hi ? p.name_hi : p.name} {f.plan === p.plan_key && <Icon name="check-circle" />}</h3>
                      <div className="price">{money(p.price)} <small className="muted" style={{ fontSize: 12, fontWeight: 500 }}>/ {Math.round(p.period_days / 30)} {T("months")}</small></div>
                      <ul style={{ fontSize: 12.5 }}>{(curLang() === "hi" && p.features_hi ? p.features_hi : p.features || "").split("|").filter(Boolean).map((x) => <li key={x}>{x}</li>)}</ul>
                    </label>
                  ))}
                </div>
                <div className="grid g2" style={{ marginTop: 10 }}>
                  <Txt f={f} set={set} k="support_phone" label={T("Query-resolution contact number")} ph="For customer queries" />
                  <Txt f={f} set={set} k="support_email" label={T("Query-resolution email")} type="email" />
                </div>
                <div className="note" style={{ background: "#eef8ff", borderColor: "#d5edfc", marginTop: 12 }}>
                  <div className="row center gap8" style={{ fontWeight: 700, marginBottom: 6 }}><Icon name="file-text" size={16} /> {T("Terms & Conditions — Vendor Responsibilities")}</div>
                  <ol style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, lineHeight: 1.6 }}>{TERMS.map((x) => <li key={x} style={{ marginBottom: 4 }}>{T(x)}</li>)}</ol>
                </div>
              </div>
            )}

            {/* Step 6 — agreement + pay */}
            {step === 6 && (
              <div>
                <h3 className="mb6">{T("Step 6 · Agreement & Payment")}</h3>
                {(() => { const p = plans.find((x) => x.plan_key === f.plan); return p ? (
                  <div className="card tint flat pad-sm row between center" style={{ marginBottom: 12 }}>
                    <div><div className="xs caps b muted">{T("Selected plan")}</div><b>{curLang() === "hi" && p.name_hi ? p.name_hi : p.name}</b></div>
                    <b style={{ fontSize: 20, color: "var(--green)" }}>{money(p.price)}</b>
                  </div>) : null; })()}

                <label className="row gap8" style={{ cursor: "pointer", alignItems: "flex-start", marginBottom: 12 }}>
                  <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} style={{ marginTop: 3 }} />
                  <span style={{ fontSize: 13 }}>{T("I have read and agree to all the above Terms and Conditions and accept the responsibilities as a vendor.")}</span>
                </label>

                {sub === "review" ? (
                  <>
                    <Captcha onChange={setCap} />
                    <button className="btn btn-primary btn-block btn-lg" disabled={!agreed || busy || !cap.value} onClick={sendOtp}>
                      <Icon name="phone" /> {busy ? T("Sending…") : T("Verify mobile & continue")}
                    </button>
                  </>
                ) : (
                  <>
                    <div className="note"><Icon name="phone" /><div>{T("An OTP was sent by SMS to")} <b>{f.director_phone}</b>. {devOtp && <>{T("Dev OTP:")} <b className="mono">{devOtp}</b></>}</div></div>
                    <div className="field mt14"><label className="fld">{T("Enter 6-digit OTP")}</label>
                      <input className="input mono" style={{ fontSize: 22, letterSpacing: 6, textAlign: "center" }} inputMode="numeric" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value)} autoFocus /></div>
                    <button className="btn btn-green btn-block btn-lg" disabled={busy || otp.length < 4} onClick={finish}>
                      <Icon name="shield-check" /> {busy ? T("Processing…") : T("Create account & pay subscription")}
                    </button>
                    <button type="button" className="btn btn-line btn-block mt10" onClick={() => setSub("review")}>{T("Back")}</button>
                  </>
                )}
              </div>
            )}

            {err && <div className="note red mt14 mb0"><Icon name="alert" /> {err}</div>}

            {/* Nav */}
            {step < 6 && (
              <div className="row between center mt18">
                <button type="button" className="btn btn-line" disabled={step === 1} onClick={back}><Icon name="arrow-left" /> {T("Back")}</button>
                <button type="button" className="btn btn-primary" onClick={next}>{T("Next")} <Icon name="arrow-right" /></button>
              </div>
            )}
            <p className="small muted mt14 mb0">{T("Already a vendor?")} <Link to="/login">{T("Sign in")}</Link></p>
          </div>
        </div>
      </div>
    </Page>
  );
}
