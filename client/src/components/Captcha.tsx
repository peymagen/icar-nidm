import { useEffect, useState } from "react";
import { T } from "../content";
import { api } from "../api/client";
import Icon from "./Icon";

export interface CaptchaState { id: string; value: string }

/**
 * Self-hosted SVG captcha (NIC-CERT: no third-party scripts). Calls /captcha for a fresh
 * challenge and reports {id, value} to the parent for submission.
 */
export default function Captcha({ onChange }: { onChange: (c: CaptchaState) => void }) {
  const [svg, setSvg] = useState("");
  const [id, setId] = useState("");
  const [value, setValue] = useState("");
  const [enabled, setEnabled] = useState(true);

  async function reload() {
    const { data } = await api.get("/captcha");
    if (data.enabled === false) { setEnabled(false); return; }
    setSvg(data.svg); setId(data.id); setValue("");
    onChange({ id: data.id, value: "" });
  }
  useEffect(() => { reload(); /* eslint-disable-next-line */ }, []);

  if (!enabled) return null;
  return (
    <div className="field">
      <label className="fld">{T("Security check — enter the characters shown")}</label>
      <div className="row center gap8">
        <span className="card" style={{ padding: 4, lineHeight: 0, background: "var(--blue-50)" }} dangerouslySetInnerHTML={{ __html: svg }} aria-label={T("Captcha image")} />
        <button type="button" className="btn btn-line btn-icon" onClick={reload} title={T("New code")} aria-label={T("Load a new captcha")}><Icon name="refresh" size={16} /></button>
        <input className="input flex1 mono" value={value} onChange={(e) => { setValue(e.target.value); onChange({ id, value: e.target.value }); }} placeholder={T("Type the code")} autoComplete="off" required style={{ letterSpacing: 2 }} />
      </div>
    </div>
  );
}
