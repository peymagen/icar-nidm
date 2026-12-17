import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Page, Crumb } from "../components/Layout";
import Captcha, { CaptchaState } from "../components/Captcha";
import Icon from "../components/Icon";
import { api } from "../api/client";
import { useAuth } from "../auth";
import { useContent, T } from "../content";
import { Region } from "../types";

export default function Register() {
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const { afterRegister } = useAuth();
  const { t } = useContent();
  const [f, setF] = useState({
    name: "", phone: "", email: "", password: "", role: sp.get("role") === "seller" ? "seller" : "buyer",
    farm_name: "", district: "", state: "", referral_code: sp.get("ref") || "", otp: "",
  });
  const [regions, setRegions] = useState<Region[]>([]);
  const [cap, setCap] = useState<CaptchaState>({ id: "", value: "" });
  const [stage, setStage] = useState<"form" | "otp">("form");
  const [devOtp, setDevOtp] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: string) => setF((s) => ({ ...s, [k]: v }));
  useEffect(() => { api.get("/regions").then((r) => setRegions(r.data)); }, []);
  const states = Array.from(new Set(regions.map((r) => r.state)));

  async function requestOtp(e: React.FormEvent) {
    e.preventDefault(); setErr(""); setBusy(true);
    try {
      const { data } = await api.post("/auth/request-otp", { phone: f.phone, email: f.email, captchaId: cap.id, captcha: cap.value });
      setDevOtp(data.devOtp || ""); setStage("otp");
    } catch (e: any) { setErr(e?.response?.data?.error || T("Could not send OTP")); } finally { setBusy(false); }
  }
  async function register(e: React.FormEvent) {
    e.preventDefault(); setErr(""); setBusy(true);
    try { await api.post("/auth/register", f); await afterRegister(); nav(f.role === "seller" ? "/seller" : "/buyer"); }
    catch (e: any) { setErr(e?.response?.data?.error || T("Registration failed")); } finally { setBusy(false); }
  }

  return (
    <Page>
      <Crumb items={[{ label: "Register" }]} />
      <div className="container">
        <div className="auth" style={{ maxWidth: 640 }}>
          <div className="card">
            <div className="row center gap10 mb14"><img src="/assets/img/logo-mark.png" alt="" style={{ width: 52, height: 52 }} /><div><h2 className="mb0">{T("Create an Account")} <span className="hi hi-annot" style={{ fontSize: 15, fontWeight: 600 }}>(पंजीकरण)</span></h2><div className="xs muted">{t("portal.name", "DHENUHAAT")}  {T("· OTP verified ·")} {t("portal.powered")}</div></div></div>
            {stage === "form" ? (
              <form onSubmit={requestOtp}>
                <div className="field"><label className="fld">{T("I am registering as")}</label>
                  <div className="grid g2" style={{ gap: 10 }}>
                    {[["buyer", "Buyer / Dairy Farmer", "Enquire about animals, order inputs (COD)", "user"], ["seller", "Livestock Seller / Supplier", "List animals, apply for breed purity certificates", "building"]].map(([v, l, d, ic]) => (
                      <label key={v} className={`radio-card ${f.role === v ? "on" : ""}`} onClick={() => set("role", v)}>
                        <input type="radio" checked={f.role === v} readOnly /><span className="ic-sq"><Icon name={ic} /></span><div><b>{T(l)}</b><div className="xs muted">{T(d)}</div></div>
                      </label>
                    ))}
                  </div>
                  <div className="xs muted mt8"><Icon name="building" size={12} /> {T("Selling dairy inputs or equipment?")} <Link to="/vendor/register">{T("Register as an input vendor →")}</Link></div></div>
                <div className="grid g2">
                  <div className="field"><label className="fld">{T("Full name")} <span className="red">*</span></label><input className="input" value={f.name} onChange={(e) => set("name", e.target.value)} required /></div>
                  <div className="field"><label className="fld">{T("Mobile number (for OTP)")} <span className="red">*</span></label><input className="input" inputMode="tel" value={f.phone} onChange={(e) => set("phone", e.target.value)} required /></div>
                  <div className="field"><label className="fld">{T("Email")}</label><input className="input" type="email" value={f.email} onChange={(e) => set("email", e.target.value)} /></div>
                  <div className="field"><label className="fld">{T("Password")} <span className="red">*</span></label><input className="input" type="password" minLength={8} value={f.password} onChange={(e) => set("password", e.target.value)} required /></div>
                </div>
                {f.role === "seller" && <div className="field"><label className="fld">{T("Farm / company name")}</label><input className="input" value={f.farm_name} onChange={(e) => set("farm_name", e.target.value)} /></div>}
                <div className="grid g2">
                  <div className="field"><label className="fld">{T("State")}</label><select className="input" value={f.state} onChange={(e) => set("state", e.target.value)}><option value="">{T("Select state")}</option>{states.map((s) => <option key={s}>{s}</option>)}</select></div>
                  <div className="field"><label className="fld">{T("District")}</label><input className="input" list="rdist" value={f.district} onChange={(e) => set("district", e.target.value)} /><datalist id="rdist">{regions.filter((r) => r.district && (!f.state || r.state === f.state)).map((r) => <option key={r.id} value={r.district} />)}</datalist></div>
                </div>
                <div className="field"><label className="fld">{T("Referral code")} <span className="muted">{T("(optional — your referrer earns +")}{t("referral.points", "25")}  {T("points)")}</span></label><input className="input mono" value={f.referral_code} onChange={(e) => set("referral_code", e.target.value.toUpperCase())} /></div>
                <Captcha onChange={setCap} />
                {err && <div className="note red mb10"><Icon name="alert" /> {err}</div>}
                <button className="btn btn-primary btn-block btn-lg" disabled={busy}><Icon name="phone" /> {busy ? T("Sending…") : T("Send OTP")}</button>
                <p className="xs muted mt10 mb0">{T("By registering you agree to the")} <Link to="/terms">{T("Terms & Conditions")}</Link> and <Link to="/privacy">{T("Privacy Policy")}</Link>.</p>
              </form>
            ) : (
              <form onSubmit={register}>
                <div className="note"><Icon name="phone" /><div>{T("An OTP was sent by SMS to")} <b>{f.phone}</b>. {devOtp && <>{T("Dev OTP:")} <b className="mono">{devOtp}</b></>}</div></div>
                <div className="field mt14"><label className="fld">{T("Enter 6-digit OTP")}</label><input className="input mono" style={{ fontSize: 22, letterSpacing: 6, textAlign: "center" }} inputMode="numeric" maxLength={6} value={f.otp} onChange={(e) => set("otp", e.target.value)} required autoFocus /></div>
                {err && <div className="note red mb10"><Icon name="alert" /> {err}</div>}
                <button className="btn btn-green btn-block btn-lg" disabled={busy}><Icon name="check-circle" />  {T("Verify & Create Account")}</button>
                <button type="button" className="btn btn-line btn-block mt10" onClick={() => setStage("form")}>{T("Back")}</button>
              </form>
            )}
            <p className="small muted mt14 mb0">{T("Already registered?")} <Link to="/login">{T("Sign in")}</Link></p>
          </div>
        </div>
      </div>
    </Page>
  );
}
