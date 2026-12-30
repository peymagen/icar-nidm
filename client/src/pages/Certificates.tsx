import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Page, Crumb, StatusChip, StatCard, money, fmtDate, Tabs } from "../components/Layout";
import Sidebar from "../components/Sidebar";
import Icon from "../components/Icon";
import { sellerNav } from "./SellerDashboard";
import { api } from "../api/client";
import { pay } from "../api/payments";
import { useAuth } from "../auth";
import { useContent, T } from "../content";
import { Certificate, Animal } from "../types";

export const FLOW = ["applied", "submitted", "under_process", "issued"] as const;
export const STATUS_LABEL: Record<string, string> = {
  applied: "Apply (Fee Pending)", submitted: "Application Submitted", under_process: "Under Process", issued: "Certificate Issued", rejected: "Rejected",
};
export const statusTone = (s: string) => (s === "issued" ? "tag-green" : s === "rejected" ? "tag-red" : s === "applied" ? "tag-orange-light" : "tag-blue");

export function StatusFlow({ status }: { status: string }) {
  const idx = FLOW.indexOf(status as any);
  const steps = [T("1. Apply"), T("2. Submitted"), T("3. Under Process"), T("4. View / Download")];
  return (
    <div className="flow">
      {steps.map((s, i) => (
        <span key={s} className="row center gap6">
          <span className={`s ${i < idx ? "done" : i === idx ? "cur" : ""}`}>{i < idx ? <Icon name="check-circle" size={12} /> : i === idx ? <Icon name="clock" size={12} /> : <span style={{ width: 10, height: 10, borderRadius: 5, border: "1.5px solid currentColor", display: "inline-block" }} />} {s}</span>
          {i < steps.length - 1 && <span className="arr">→</span>}
        </span>
      ))}
    </div>
  );
}

export default function Certificates() {
  const { user } = useAuth();
  const { t, L, lang, M } = useContent();
  const [sp] = useSearchParams();
  const isSeller = user?.role === "seller" || user?.role === "admin";
  const [certs, setCerts] = useState<Certificate[]>([]);
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [lookup, setLookup] = useState(sp.get("lookup") || "");
  const [found, setFound] = useState<Certificate | null | "none">(null);
  const [tab, setTab] = useState<"all" | "issued" | "pending">("all");
  const fee = Number(t("certificate.fee", "1000"));

  function load() { if (isSeller) { api.get("/certificates/mine").then((r) => setCerts(r.data)); api.get("/animals/mine").then((r) => setAnimals(r.data)); } }
  useEffect(load, [isSeller]);
  useEffect(() => { if (sp.get("lookup")) doLookup(); /* eslint-disable-next-line */ }, []);

  async function doLookup(e?: React.FormEvent) {
    e?.preventDefault();
    if (!lookup.trim()) return;
    try { const { data } = await api.get(`/certificates/lookup/${encodeURIComponent(lookup.trim())}`); setFound(data); }
    catch { setFound("none"); }
  }
  const enquiry = (c: Certificate) => { const a = animals.find((x) => x.id === c.animal_id); return a && (a.enquiry_count || 0) > 0 ? T("Received") : T("Not received"); };

  const issued = certs.filter((c) => c.status === "issued");
  const pending = certs.filter((c) => ["submitted", "under_process"].includes(c.status));
  const shown = tab === "all" ? certs : tab === "issued" ? issued : pending;

  const main = (
    <section className="col" style={{ gap: 18 }}>
      <div className="card pad row between start wrap gap20">
        <div style={{ maxWidth: 620 }}>
          <div className="row center gap8 mb6"><span className="tag tag-solid caps">{T("Digital Breed Ledger")}</span><span className="xs muted">{T("ISO 17025 Accr. Lab · ICAR-NDRI Karnal")}</span></div>
          <h1 className="title-xl" style={{ fontSize: 28 }}>{L("bp_cert")}</h1>
          <div className="hi xs muted mb6">पशु नस्ल शुद्धता प्रमाण-पत्र, आवेदन व स्थिति जांच</div>
          <p className="muted mb0">{T("Official breed-authenticity certification issued by ICAR-NDRI after physical breed evaluation. Apply for your listed animal, pay the fee of")} {money(fee)}{T(", track the application, and download the digitally signed certificate once issued.")}</p>
        </div>
        {isSeller && <Link to="/certification/apply" className="btn btn-primary btn-lg"><Icon name="plus" />  {T("Apply for New Animal Certificate")}</Link>}
      </div>

      {isSeller && (
        <>
          <div className="grid g4">
            <StatCard label={T("Active Valid")} value={String(issued.length).padStart(2, "0")} icon="shield-check" foot={<><Icon name="check-circle" size={12} className="ok" /> {T("Breed purity confirmed")}</>} />
            <StatCard label={T("Under Process")} value={String(pending.length).padStart(2, "0")} icon="clock" tone="orange" foot={<>{T("Evaluation by NDRI officer")}</>} />
            <StatCard label={T("Fee Pending")} value={String(certs.filter((c) => c.status === "applied").length).padStart(2, "0")} icon="rupee" foot={<>{T("Pay")} {money(fee)} {T("to submit")}</>} />
            <StatCard label={T("Rejected")} value={String(certs.filter((c) => c.status === "rejected").length).padStart(2, "0")} icon="alert" tone="green" foot={<>{T("Zero active restrictions")}</>} />
          </div>

          <div className="card">
            <div className="row between center pad wrap gap10" style={{ paddingBottom: 10 }}>
              <Tabs value={tab} onChange={setTab} items={[{ v: "all", l: "All Records", n: certs.length }, { v: "issued", l: "Issued Certificates", n: issued.length }, { v: "pending", l: "Under Process", n: pending.length }]} />
              <a href="#verify" className="btn btn-line btn-sm"><Icon name="qr" />  {T("Verify External Certificate")}</a>
            </div>
            <div style={{ overflowX: "auto" }}>
              <table className="tbl hover">
                <thead><tr><th>{T("Animal ID")}</th><th>{T("Date")}</th><th>{T("Animal Detail")}</th><th>{T("Amount")}</th><th>{T("Certificate Status")}</th><th>{T("Enquiry Status")}</th></tr></thead>
                <tbody>
                  {shown.map((c) => (
                    <tr key={c.id}>
                      <td><span className="tag tag-mono">#{c.ear_tag || "—"}</span><div className="xs muted mt6">{c.application_no}</div>{c.certificate_no && <div className="xs b mt6">{c.certificate_no}</div>}</td>
                      <td className="xs"><div>{T("Applied:")} <b>{fmtDate(c.created_at)}</b></div>{c.issued_date && <div>{T("Issued:")} <b>{fmtDate(c.issued_date)}</b></div>}{c.valid_till && <div className="muted">{T("Valid till")} {fmtDate(c.valid_till)}</div>}</td>
                      <td><b>{M(c.animal_name)}</b><div className="xs muted">{T(c.breed)}{c.officer ? ` · ${T("Officer:")} ${c.officer}` : ""}</div>{c.remarks && <div className="xs muted">{M(c.remarks)}</div>}</td>
                      <td><b>{money(c.amount)}</b><div className="xs muted">{c.status === "applied" ? T("Unpaid") : T("Paid")}</div></td>
                      <td style={{ minWidth: 300 }}>
                        <span className={`tag ${statusTone(c.status)}`}>{T(STATUS_LABEL[c.status])}</span>
                        {c.status === "issued" && c.grade ? <span className="tag tag-gold" style={{ marginLeft: 6 }}><Icon name="award" size={11} /> {T("Grade")} {c.grade}/5</span> : null}
                        {c.status !== "rejected" && <div className="mt6"><StatusFlow status={c.status} /></div>}
                        <div className="row gap6 mt6 wrap">
                          {c.status === "applied" && <button className="btn btn-orange btn-xs" onClick={async () => { if (await pay("certificate", c.id)) load(); }}><Icon name="rupee" />  {T("Pay Fee")} {money(c.amount)}</button>}
                          {c.status === "issued" ? <>
                            <Link className="btn btn-primary btn-xs" to={`/certificates/${c.id}`}><Icon name="eye" />  {T("View Certificate")}</Link>
                            <Link className="btn btn-line btn-xs" to={`/certificates/${c.id}?download=1&lang=${lang}`}><Icon name="download" />  {T("Download PDF")}</Link>
                          </> : c.status !== "applied" && <Link className="btn btn-line btn-xs" to={`/certificates/${c.id}`}><Icon name="activity" />  {T("Track Timeline")}</Link>}
                        </div>
                      </td>
                      <td><span className={`tag ${enquiry(c) === T("Received") ? "tag-green" : "tag-grey"}`}>{enquiry(c)}</span></td>
                    </tr>
                  ))}
                  {!shown.length && <tr><td colSpan={6} className="muted tac">{T("No applications in this view.")}</td></tr>}
                </tbody>
              </table>
            </div>
          </div>

          <div id="apply" className="card pad row between center wrap gap16">
            <div style={{ maxWidth: 560 }}>
              <h3 className="row center gap8"><Icon name="file-check" className="blue" />  {T("Apply for a Breed Purity Certificate")}</h3>
              <div className="xs muted">{T("Fee")} {money(fee)}  {T("per animal, collected online on submission. Flow: Apply → Pay → NDRI committee review (≤10 days) → Grading (1–5) → Certificate generated.")}</div>
            </div>
            <Link to="/certification/apply" className="btn btn-primary btn-lg"><Icon name="plus" />  {T("Start New Application")}</Link>
          </div>
        </>
      )}

      <div id="verify" className="card lookup">
        <h3><Icon name="shield-check" className="blue" />  {T("Instant Certificate Authenticity Lookup")}</h3>
        <div className="xs muted mb10">{T("Check any certificate issued by ICAR-NDRI Karnal · Enter certificate number, application number or 12-digit ear tag")}</div>
        <form className="row gap8 wrap" onSubmit={doLookup}>
          <div className="inp-ic flex1" style={{ minWidth: 240 }}><Icon name="qr" /><input className="input lite" placeholder="NDRI/BP/2025/KNL-08492" value={lookup} onChange={(e) => setLookup(e.target.value)} /></div>
          <button className="btn btn-primary"><Icon name="search" />  {T("Verify Authenticity")} <span className="hi hi-annot">(पुष्टि करें)</span></button>
        </form>
        {found === "none" && <div className="note red mt10"><Icon name="alert" />  {T("No matching certificate found in the Karnal central registry.")}</div>}
        {found && found !== "none" && (
          <div className="ok mt10"><Icon name="check-circle" className="ok" /><div><b>{found.status === "issued" ? T("Verified:") : T("Application found:")}</b> {M(found.animal_name)} ({T(found.breed)}) · {found.farm_name} · <span className={`tag ${statusTone(found.status)}`}>{T(STATUS_LABEL[found.status])}</span> <Link to={`/certificates/${found.id}`}>{T("Open →")}</Link></div></div>
        )}
      </div>

      {!isSeller && (
        <div className="grid g3">
          {[["file-check", "1. Apply", `${T("Sellers apply for a listed animal and pay the")} ${money(fee)} ${T("fee online.")}`], ["clock", "2. Committee Review & Grading", T("An NDRI committee verifies the animal against the registered breed standard and assigns a purity grade from 1 to 5, within 10 days.")], ["download", "3. Certificate & Report", T("The digitally signed certificate (with the grade) and evaluation report are issued and can be verified by anyone with the QR / number.")]].map(([i, h, d]) => (
            <div key={h} className="card pad kms-card"><span className="ic-sq"><Icon name={i} /></span><div><h4>{T(h)}</h4><p>{d}</p></div></div>
          ))}
          <div className="note" style={{ gridColumn: "1/-1" }}><Icon name="info" />  {T("Sellers can apply from their dashboard.")} <Link to="/login">{T("Sign in")}</Link> or <Link to="/register?role=seller">{T("register as a seller")}</Link>.</div>
        </div>
      )}
    </section>
  );

  return (
    <Page>
      <Crumb items={isSeller ? [{ label: "Seller Workspace", to: "/seller" }, { label: L("bp_cert") }] : [{ label: L("bp_cert") }]} status={<StatusChip>{T("ICAR-NDRI Breed Evaluation Protocol")}</StatusChip>} />
      <div className="container">
        {isSeller ? <div className="ws"><Sidebar user={user} items={sellerNav({ certs: issued.length }, user)} subtitle={`${T("Reg ID:")} ${user?.reg_id || "—"}`} badge={<span className="tag tag-gold">{(user?.membership || "free").toUpperCase()} TIER</span>} />{main}</div> : <div className="sec">{main}</div>}
      </div>
    </Page>
  );
}
