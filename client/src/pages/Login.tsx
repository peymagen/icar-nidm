import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Page, Crumb } from "../components/Layout";
import Captcha, { CaptchaState } from "../components/Captcha";
import Icon from "../components/Icon";
import { useAuth } from "../auth";
import { useContent, T } from "../content";

export default function Login() {
  const { login } = useAuth();
  const { t } = useContent();
  const nav = useNavigate();
  const loc = useLocation() as any;
  const [identifier, setId] = useState("");
  const [password, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [cap, setCap] = useState<CaptchaState>({ id: "", value: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(""); setBusy(true);
    try {
      await login({ identifier, password, captchaId: cap.id, captcha: cap.value });
      nav(loc.state?.from || "/");
    } catch (e: any) { setErr(e?.response?.data?.error || T("Login failed")); } finally { setBusy(false); }
  }

  return (
    <Page>
      <Crumb items={[{ label: "Sign In" }]} />
      <div className="container">
        <div className="auth">
          <div className="card">
            <div className="row center gap10 mb14"><img src="/assets/img/logo-mark.png" alt="" style={{ width: 52, height: 52 }} /><div><h2 className="mb0">{T("Sign In")} <span className="hi hi-annot" style={{ fontSize: 15, fontWeight: 600 }}>(साइन इन)</span></h2><div className="xs muted">{t("portal.name", "DHENUHAAT")} · {t("portal.tagline")}</div></div></div>
            <form onSubmit={submit}>
              <div className="field"><label className="fld">{T("Email or mobile number")}</label>
                <div className="inp-ic"><Icon name="user" /><input className="input" value={identifier} onChange={(e) => setId(e.target.value)} autoComplete="username" required /></div></div>
              <div className="field"><label className="fld">{T("Password")}</label>
                <div className="inp-ic"><Icon name="lock" /><input className="input" type={show ? "text" : "password"} value={password} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" required style={{ paddingRight: 40 }} />
                  <button type="button" className="btn btn-icon btn-ghost" aria-label={T("Show password")} onClick={() => setShow((s) => !s)} style={{ position: "absolute", right: 4, top: 4, padding: 6 }}><Icon name="eye" size={16} /></button></div></div>
              <Captcha onChange={setCap} />
              {err && <div className="note red mb10"><Icon name="alert" /> {err}</div>}
              <button className="btn btn-primary btn-block btn-lg" disabled={busy}>{busy ? T("Signing in…") : T("Sign In")}</button>
            </form>
            <p className="small muted mt14 mb0">{T("New to the portal?")} <Link to="/register">{T("Create a buyer account")}</Link> · <Link to="/register?role=seller">{T("Register as seller")}</Link></p>
            <div className="note mt14 small"><Icon name="info" /><div><b>{T("Demo logins")}</b>  {T("(password")} <code>password1</code>{T("): Buyer")} <code>rameshwar@demo.in</code>  {T("· Seller")} <code>grewal@demo.in</code>  {T("· Admin")} <code>admin@ndri.res.in</code></div></div>
          </div>
          <div className="xs muted tac mt10"><Icon name="lock" size={12} />  {T("Sessions are secured with HTTP-only cookies. Helpline")} {t("footer.helpline")}</div>
        </div>
      </div>
    </Page>
  );
}
