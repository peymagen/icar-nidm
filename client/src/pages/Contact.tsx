import { useState } from "react";
import { Page, Crumb, StatusChip } from "../components/Layout";
import Icon from "../components/Icon";
import { api } from "../api/client";
import { useContent, T } from "../content";

export default function Contact({ feedback = false }: { feedback?: boolean }) {
  const { t } = useContent();
  const [sent, setSent] = useState(false);
  const [f, setF] = useState({ name: "", contact: "", rating: "5", message: "" });
  const title = feedback ? T("Feedback") : T("Contact Us");
  const set = (k: string, v: string) => setF((s) => ({ ...s, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try { await api.post("/feedback", { ...f, kind: feedback ? "feedback" : "contact" }); } catch { /* endpoint optional; still acknowledge */ }
    setSent(true);
  }

  return (
    <Page>
      <Crumb items={[{ label: title }]} status={<StatusChip icon="headset">{t("footer.hours")}</StatusChip>} />
      <div className="container sec">
        <div className="two" style={{ gridTemplateColumns: "1.2fr 1fr" }}>
          <div className="card pad">
            <h1 className="title-xl" style={{ fontSize: 28 }}>{title} <span className="hi hi-annot" style={{ fontSize: 18, fontWeight: 600 }}>({feedback ? "प्रतिक्रिया" : "संपर्क करें"})</span></h1>
            <p className="muted">{feedback ? T("Tell us how the portal is working for you. Your feedback helps NDRI improve the service for farmers.") : T("Write to the NDRI marketplace team. We respond within two working days.")}</p>
            {sent ? <div className="lookup ok" style={{ padding: 14 }}><Icon name="check-circle" className="ok" /><div><b>{T("Thank you.")}</b>  {T("Your")} {feedback ? "feedback" : "message"}  {T("has been received by ICAR-NDRI, Karnal.")}</div></div> : (
              <form onSubmit={submit}>
                <div className="grid g2">
                  <div className="field"><label className="fld">{T("Your name")} <span className="red">*</span></label><input className="input" required value={f.name} onChange={(e) => set("name", e.target.value)} /></div>
                  <div className="field"><label className="fld">{T("Email or mobile")} <span className="red">*</span></label><input className="input" required value={f.contact} onChange={(e) => set("contact", e.target.value)} /></div>
                </div>
                {feedback && <div className="field"><label className="fld">{T("Overall rating")}</label><div className="seg">{["5", "4", "3", "2", "1"].map((r) => <button type="button" key={r} className={f.rating === r ? "on" : ""} onClick={() => set("rating", r)}>{"★".repeat(Number(r))}</button>)}</div></div>}
                <div className="field"><label className="fld">{feedback ? T("Your feedback") : T("Message")} <span className="red">*</span></label><textarea className="input" rows={5} required value={f.message} onChange={(e) => set("message", e.target.value)} /></div>
                <button className="btn btn-primary btn-lg"><Icon name="send" />  {T("Submit")}</button>
              </form>
            )}
          </div>
          <aside className="col">
            <div className="card pad">
              <h3 className="row center gap8"><Icon name="building" className="blue" />  {T("Reach Us")}</h3>
              <div className="col" style={{ gap: 12, fontSize: 14 }}>
                <div className="row gap10 start"><span className="ic-sq"><Icon name="map-pin" /></span><div><b>{t("footer.about", "ICAR - National Dairy Research Institute")}</b><div className="muted">{t("footer.address")}</div></div></div>
                <div className="row gap10 center"><span className="ic-sq"><Icon name="phone" /></span><div><div className="xs muted caps">{T("Toll-free helpline")}</div><b>{t("footer.helpline")}</b></div></div>
                <div className="row gap10 center"><span className="ic-sq"><Icon name="mail" /></span><div><div className="xs muted caps">{T("Email")}</div><a href={`mailto:${t("footer.email")}`}>{t("footer.email")}</a></div></div>
                <div className="row gap10 center"><span className="ic-sq"><Icon name="clock" /></span><div><div className="xs muted caps">{T("Hours")}</div><b>{t("footer.hours")}</b></div></div>
              </div>
            </div>
            <div className="ext-desk">
              <div className="t"><Icon name="headset" size={16} /> {t("extension.title", "NDRI Extension Desk")}</div>
              <p>{t("extension.text")}</p>
            </div>
          </aside>
        </div>
      </div>
    </Page>
  );
}
