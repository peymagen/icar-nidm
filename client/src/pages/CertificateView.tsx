import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Page, Crumb, StatusChip, fmtDate, animalFallback } from "../components/Layout";
import Icon from "../components/Icon";
import { api } from "../api/client";
import { useContent, T, tx, mx, curLang } from "../content";
import { Certificate, Animal, CertificateMedia } from "../types";
import { FLOW, STATUS_LABEL } from "./Certificates";

const STEPS = [
  { k: "applied", t: "Step 1: Apply & Pay Fee", d: "Farmer details, photographs and animal particulars submitted; certification fee paid." },
  { k: "submitted", t: "Step 2: Application Submitted", d: "Application received and accepted for evaluation by the NDRI Breed Purity certification cell." },
  { k: "under_process", t: "Step 3: NDRI Committee Review", d: "The NDRI committee evaluates the animal against the registered breed standard (within 10 days)." },
  { k: "issued", t: "Step 4: Grading & Certificate", d: "The committee assigns a purity grade (1–5); the digitally signed certificate and report are generated." },
];

const GRADE_NOTE: Record<number, string> = {
  1: "Lower purity", 2: "Below average purity", 3: "Moderate purity", 4: "High purity", 5: "Highest purity",
};

export default function CertificateView() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const { t } = useContent();
  const [c, setC] = useState<Certificate | null>(null);
  const [a, setA] = useState<Animal | null>(null);
  const [media, setMedia] = useState<CertificateMedia[]>([]);
  const [lookup, setLookup] = useState("");
  const [found, setFound] = useState<Certificate | null | "none">(null);
  const [copied, setCopied] = useState(false);
  const [view, setView] = useState<"cert" | "report">(sp.get("report") === "1" ? "report" : "cert");
  // The document has its own language switch (a Hindi certificate can be printed from the English UI and vice versa).
  const [docLang, setDocLang] = useState<"en" | "hi">(() => (sp.get("lang") === "hi" || (sp.get("lang") !== "en" && curLang() === "hi")) ? "hi" : "en");
  const D = (x: string | null | undefined) => tx(x, docLang);
  const DM = (x: string | null | undefined) => mx(x, docLang); // user-written text → Bhashini
  const dloc = docLang === "hi" ? "hi-IN" : "en-IN";
  const dfmt = (d?: string | null, opts?: Intl.DateTimeFormatOptions) => fmtDate(d, opts, dloc);

  useEffect(() => {
    api.get(`/certificates/${id}`).then((r) => {
      setC(r.data);
      if (r.data.animal_id) api.get(`/animals/${r.data.animal_id}`).then((x) => setA(x.data)).catch(() => setA(null));
    });
    api.get(`/certificates/${id}/media`).then((r) => setMedia(r.data)).catch(() => setMedia([]));
  }, [id]);
  useEffect(() => { if (c && sp.get("download") === "1") setTimeout(() => window.print(), 600); }, [c, sp]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!c) return <Page><div className="loading">{T("Loading…")}</div></Page>;

  // Prefer the particulars declared on the application; fall back to a linked listing for older records.
  const species = D(c.animal_type === "buffalo" || a?.animal_type === "buffalo" ? "Buffalo" : "Cattle");
  const ageTxt = c.age_years != null ? `${c.age_years} ${D("Years")} ${c.age_months || 0} ${D("Months")}`
    : a ? `${a.age_years} ${D("Years")} ${a.age_months || 0} ${D("Months")}` : "—";
  const weightTxt = c.weight_kg ? `${c.weight_kg} ${D("kg")}` : a?.body_weight || "—";
  const locTxt = [c.village, c.district, c.state].filter(Boolean).join(", ") || (a ? `${a.district}, ${a.state}` : "—");
  const ownerTxt = c.farmer_name || c.farm_name || c.seller_name || "—";
  const animalId = c.ear_tag ? `#${c.ear_tag}` : c.aadhaar_last4 ? `${D("Aadhaar")} •••• ${c.aadhaar_last4}` : "—";
  const photos = media.filter((m) => m.kind === "photo");
  const video = media.find((m) => m.kind === "video");

  const idx = FLOW.indexOf(c.status as any);
  const stepDone = (k: string) => FLOW.indexOf(k as any) <= idx;
  const pct = c.status === "issued" ? 100 : c.status === "rejected" ? 0 : Math.round(((idx + 1) / FLOW.length) * 100);
  const doLookup = async (e: React.FormEvent) => { e.preventDefault(); try { const { data } = await api.get(`/certificates/lookup/${encodeURIComponent(lookup)}`); setFound(data); } catch { setFound("none"); } };
  const printAs = (v: "cert" | "report") => { if (!c) return; setView(v); const old = document.title; document.title = `${(v === "report" ? c.report_no : c.certificate_no) || c.application_no}-${v}-${docLang}`.replace(/[\/\\]/g, "-"); setTimeout(() => { window.print(); setTimeout(() => { document.title = old; }, 800); }, 120); };
  const share = () => { navigator.clipboard?.writeText(location.href); setCopied(true); setTimeout(() => setCopied(false), 1500); };

  const GradeScale = ({ big }: { big?: boolean }) => (
    <div className="grade-scale" style={big ? { transform: "scale(1.05)" } : undefined}>
      {[1, 2, 3, 4, 5].map((n) => <span key={n} className={`gp ${c.grade && n <= c.grade ? "on" : ""}`}>{n}</span>)}
      <span className="gl">{c.grade ? `${c.grade}/5 · ${D(GRADE_NOTE[c.grade])}` : D("Pending grading")}</span>
    </div>
  );

  return (
    <Page>
      <Crumb items={[{ label: "Breed Purity Certificates", to: "/certification" }, { label: "Apply & Track Certificate (आवेदन व स्थिति जांच)" }]}
        status={<><StatusChip>{T("ICAR-NDRI Live Service")}</StatusChip><span><Icon name="clock" size={12} />  {T("Updated:")} {fmtDate(c.issued_date || c.created_at)}</span></>} />
      <div className="container sec">
        <div className="card cert-hero">
          <span className="ic-sq"><Icon name="shield-check" /></span>
          <div>
            <div className="row center gap8"><span className="tag tag-blue caps">{T("National Dairy Breed Registry")}</span><span className="xs muted">{T("ISO: 17025 Accr. Lab")}</span></div>
            <h1>{T("NDRI Breed Purity Certification Portal")}</h1>
            <p>{T("Authorized breed-authenticity evaluation and digital certificate issuing service by ICAR-NDRI Animal Genetics & Breeding Division, Karnal.")}</p>
          </div>
          <div className="acts"><Link to="/help" className="btn btn-ghost"><Icon name="file-text" />  {T("Guidelines")}</Link><Link to="/certification/apply" className="btn btn-primary"><Icon name="plus-circle" />  {T("New Application")}</Link></div>
        </div>

        <div className="two" style={{ background: "#fff", border: "1px solid var(--line)", borderRadius: "0 12px 12px 12px", padding: 18, marginTop: 18 }}>
          {/* ---------------- Left: tracker ---------------- */}
          <div className="col">
            <div className="card track">
              <div className="ph" style={{ backgroundImage: `url(${photos[0]?.url || a?.photo_url || animalFallback(a?.animal_type)})` }}>
                <div className="cap"><div><span className="tag tag-orange">{T("EAR TAG: #")}{c.ear_tag || c.aadhaar_last4 ? (c.ear_tag || `••${c.aadhaar_last4}`) : "—"}</span><b>{DM(c.animal_name)}</b></div><span className={`tag ${c.status === "issued" ? "tag-white" : "tag-orange"}`}><Icon name={c.status === "issued" ? "check-circle" : "clock"} /> {c.status === "issued" ? T("APPROVED") : T(STATUS_LABEL[c.status]).toUpperCase()}</span></div>
              </div>
              <div className="kv">
                <div><div className="k">{T("Application ID:")}</div><div className="v">{c.application_no}</div></div>
                <div><div className="k">{T("Submission Date:")}</div><div className="v">{fmtDate(c.created_at, { day: "2-digit", month: "long", year: "numeric" })}</div></div>
                <div><div className="k">{T("Owner / Farm Name:")}</div><div className="v">{ownerTxt}</div></div>
                <div><div className="k">{T("Facility Location:")}</div><div className="v">{locTxt}</div></div>
              </div>
              {c.status === "issued" && (
                <div className="row between center" style={{ padding: "0 16px 8px" }}>
                  <b className="row center gap8 green" style={{ fontSize: 14 }}><Icon name="award" />  {T("Purity Grade")}</b>
                  <GradeScale />
                </div>
              )}
              <div className="row between center" style={{ padding: "0 16px 10px" }}>
                <b className="row center gap8 green" style={{ fontSize: 15 }}><Icon name="activity" />  {T("Verification Workflow Progression")}</b>
                <span className="tag tag-blue">{pct}{T("% Completed")}</span>
              </div>
              <ul className="timeline">
                {STEPS.map((s, i) => {
                  const done = stepDone(s.k); const active = s.k === "issued" && c.status === "issued";
                  const date = s.k === "applied" ? fmtDate(c.created_at) : s.k === "issued" && c.issued_date ? fmtDate(c.issued_date) : s.k === "under_process" && c.officer ? `${T("Officer:")} ${c.officer}` : "";
                  return (
                    <li key={s.k} className={active ? "active" : done ? "done" : ""}>
                      <div className={active ? "box" : ""}>
                        <div className="t">{T(s.t)}{date && <small>{date}</small>}</div>
                        <div className="d">{T(s.d)}{i === STEPS.length - 1 && c.certificate_no ? ` ${T("Certificate")} ${c.certificate_no}.` : ""}</div>
                      </div>
                    </li>
                  );
                })}
                {c.status === "rejected" && <li className="active"><div className="box" style={{ background: "var(--red-50)" }}><div className="t red">{T("Application Rejected")}</div><div className="d">{DM(c.remarks)}</div></div></li>}
              </ul>
            </div>

            {/* Submitted photographs (on-screen only) */}
            {!!photos.length && (
              <div className="card pad no-print">
                <h3 className="row center gap8" style={{ fontSize: 15, margin: "0 0 10px" }}><Icon name="camera" className="blue" /> {T("Submitted Photographs")}</h3>
                <div className="cert-gallery">
                  {photos.map((m) => (
                    <figure key={m.id}><img src={m.url} alt={m.label} /><figcaption>{T(m.label || "")}</figcaption></figure>
                  ))}
                </div>
                {video && <a href={video.url} target="_blank" rel="noreferrer" className="btn btn-line btn-sm mt10"><Icon name="play" size={13} /> {T("View submitted video")}</a>}
              </div>
            )}

            <div className="card lookup">
              <h3><Icon name="shield-check" className="blue" />  {T("Instant Certificate Authenticity Lookup")}</h3>
              <div className="xs muted mb10">{T("Check any certificate issued by ICAR-NDRI Karnal")}</div>
              <label className="fld">{T("Enter Certificate Number or 12-Digit Ear Tag ID")}</label>
              <form onSubmit={doLookup} className="col" style={{ gap: 8 }}>
                <div className="inp-ic"><Icon name="qr" /><input className="input lite" value={lookup} onChange={(e) => setLookup(e.target.value)} placeholder={c.certificate_no || "NDRI/BP/2026/KNL-08492"} /></div>
                <div className="row gap8"><button className="btn btn-primary flex1"><Icon name="search" />  {T("Verify Authenticity")} <span className="hi hi-annot">(पुष्टि करें)</span></button><button type="button" className="btn btn-line btn-icon" onClick={() => { setLookup(""); setFound(null); }} aria-label={T("Reset")}><Icon name="refresh" /></button></div>
              </form>
              {found && found !== "none" && <div className="ok mt10"><Icon name="check-circle" className="ok" /><div><b>{T("Verified:")}</b>  {T("Matched genuine record at Karnal Central Server.")} <Link to={`/certificates/${found.id}`}>{T("Open →")}</Link></div></div>}
              {found === "none" && <div className="note red mt10"><Icon name="alert" />  {T("No matching record found.")}</div>}
            </div>
          </div>

          {/* ---------------- Right: document ---------------- */}
          <div className="col">
            <div className="card doc-tools">
              <h2><span className="dot" />  {view === "report" ? T("Evaluation Report Preview") : T("Official Document Preview")} <span className="tag tag-blue">{T("PDF/A-1a Certified")}</span></h2>
              <div className="row gap8 wrap" style={{ marginLeft: "auto" }}>
                <span className="doc-lang"><a className={view === "cert" ? "active" : ""} onClick={() => setView("cert")} role="button">{T("Certificate")}</a>{" / "}<a className={view === "report" ? "active" : ""} onClick={() => setView("report")} role="button">{T("Report")}</a></span>
                <span className="doc-lang">{T("Language:")} <a className={docLang === "en" ? "active" : ""} onClick={() => setDocLang("en")} role="button">English</a>{" / "}<a className={`hi ${docLang === "hi" ? "active" : ""}`} onClick={() => setDocLang("hi")} role="button">हिन्दी</a></span>
                <button className="btn btn-ghost btn-sm" onClick={share}><Icon name="share" /> {copied ? T("Link Copied") : T("Share Link")}</button>
                <button className="btn btn-line btn-sm" onClick={() => printAs("report")} disabled={c.status !== "issued"}><Icon name="file-text" />  {T("Download Report")}</button>
                <button className="btn btn-primary btn-sm" onClick={() => printAs("cert")} disabled={c.status !== "issued"}><Icon name="download" />  {T("Download Certificate")}</button>
              </div>
            </div>

            {c.status !== "issued" && <div className="note orange mb14"><Icon name="clock" /> <div><b>{D(STATUS_LABEL[c.status])}</b>  {D("— this is a preview. The certificate and report become valid once the committee grades and issues them.")}</div></div>}

            {/* ========== CERTIFICATE ========== */}
            {view === "cert" && (
              <div className="doc" lang={docLang}>
                <div className="hd">
                  <img src="/assets/img/emblem.svg" alt="ICAR-NDRI" />
                  <div className="hi">भा.कृ.अनु.प. - राष्ट्रीय डेरी अनुसंधान संस्थान, करनाल (हरियाणा)</div>
                  <h2>{D("ICAR – NATIONAL DAIRY RESEARCH INSTITUTE")}</h2>
                  <div className="s">{D("(Deemed to be University, Indian Council of Agricultural Research, Govt. of India)")}</div>
                  <div className="s2">{D("Animal Genetics & Breeding Division · Breed Purity Certification Cell")}</div>
                  <div className="ttl">{D("ANIMAL BREED PURITY CERTIFICATE")}</div>
                  <div className="ttl-hi hi">{docLang === "hi" ? "(Animal Breed Purity Certificate)" : "(पशु नस्ल शुद्धता प्रमाण-पत्र)"}</div>
                </div>
                <div className="ids">
                  <div><div className="k">{D("Certificate Identification No.:")}</div><div className="v">{c.certificate_no || D("Pending issue")}</div></div>
                  <div><div className="k">{D("Date of Certificate Issue:")}</div><div className="v">{c.issued_date ? dfmt(c.issued_date, { day: "2-digit", month: "long", year: "numeric" }) : "—"}</div></div>
                  <div><div className="k">{D("Validity Period:")}</div><div className="v green">{c.valid_till ? `${D("Valid till")} ${dfmt(c.valid_till, { day: "2-digit", month: "long", year: "numeric" })}` : "—"}</div></div>
                </div>

                {/* Grade band */}
                <div className="grade-band">
                  <div><div className="k">{D("Breed Purity Grade")} <span className="hi hi-annot">(नस्ल शुद्धता श्रेणी)</span></div><div className="xs muted">{D("Assessed by the NDRI evaluation committee · 1 = lower purity, 5 = highest purity")}</div></div>
                  <GradeScale big />
                </div>

                <h3><Icon name="paw" />  {D("Animal Particulars")} <span className="hi hi-annot">(पशु का विवरण)</span></h3>
                <div className="pgrid">
                  <div className="c"><div className="k">{D("Animal ID:")}</div><div className="v big">{animalId}</div></div>
                  <div className="c"><div className="k">{D("Animal Category:")}</div><div className="v">{species}</div></div>
                  <div className="c"><div className="k">{D("Breed / नस्ल:")}</div><div className="v green">{D(c.breed)}</div></div>
                  <div className="c"><div className="k">{D("Age / आयु:")}</div><div className="v">{ageTxt}</div></div>
                  <div className="c"><div className="k">{D("Owner / Farmer:")}</div><div className="v">{DM(ownerTxt)}</div></div>
                  <div className="c wide"><div className="k">{D("Location:")}</div><div className="v">{DM(locTxt)}</div></div>
                  <div className="c"><div className="k">{D("Current Status:")}</div><div className="v">{c.milk_status === "dry" ? D("Dry") : c.milk_status === "in_milk" ? D("In milk") : "—"}</div></div>
                </div>

                <div className="decl">
                  <div className="qr"><img src="/assets/img/qr.svg" alt={D("Scan to verify")} /><b>{D("Scan to Verify")}</b><small>{location.host}</small></div>
                  <div className="txt"><b>{D("Certification:")}</b><p>{D("This is to certify that the dairy animal described above has been evaluated by ICAR-NDRI, Karnal and found to conform to the registered breed standard of")} <b>{D(c.breed)}</b>  {D("under the NDRI breed purity evaluation protocol, and is graded")} <b>{c.grade ? `${c.grade}/5` : "—"}</b> {D("for breed purity.")}</p></div>
                  <div className="sign">
                    <div className="ds"><Icon name="badge-check" /> {c.status === "issued" ? D("DIGITALLY SIGNED") : D("AWAITING SIGNATURE")}</div>
                    <div className="nm">{c.officer || D("Authorized Signatory")}</div>
                    <div className="ro">{D("Authorized Signatory")}</div>
                    <div>{D("ICAR - NDRI, Karnal - 132001")}</div>
                  </div>
                </div>
                <div className="legal">{D("Verify this certificate at")} {location.host}/certification · {D("Helpline")} {t("footer.helpline")}</div>
              </div>
            )}

            {/* ========== EVALUATION REPORT ========== */}
            {view === "report" && (
              <div className="doc" lang={docLang}>
                <div className="hd">
                  <img src="/assets/img/emblem.svg" alt="ICAR-NDRI" />
                  <h2>{D("ICAR – NATIONAL DAIRY RESEARCH INSTITUTE")}</h2>
                  <div className="s2">{D("Animal Genetics & Breeding Division · Breed Purity Certification Cell")}</div>
                  <div className="ttl">{D("BREED PURITY EVALUATION REPORT")}</div>
                </div>
                <div className="ids">
                  <div><div className="k">{D("Report No.:")}</div><div className="v">{c.report_no || D("Pending issue")}</div></div>
                  <div><div className="k">{D("Application No.:")}</div><div className="v">{c.application_no}</div></div>
                  <div><div className="k">{D("Date of Evaluation:")}</div><div className="v">{c.issued_date ? dfmt(c.issued_date, { day: "2-digit", month: "long", year: "numeric" }) : "—"}</div></div>
                </div>

                <h3><Icon name="user" />  {D("Farmer & Location")}</h3>
                <div className="pgrid">
                  <div className="c"><div className="k">{D("Farmer:")}</div><div className="v">{DM(ownerTxt)}</div></div>
                  <div className="c"><div className="k">{D("Village / VPO:")}</div><div className="v">{DM(c.village) || "—"}</div></div>
                  <div className="c"><div className="k">{D("District:")}</div><div className="v">{DM(c.district) || "—"}</div></div>
                  <div className="c"><div className="k">{D("State / PIN:")}</div><div className="v">{[DM(c.state), c.pincode].filter(Boolean).join(" · ") || "—"}</div></div>
                </div>

                <h3><Icon name="paw" />  {D("Animal Particulars (as submitted)")}</h3>
                <div className="pgrid">
                  <div className="c"><div className="k">{D("Animal ID:")}</div><div className="v big">{animalId}</div></div>
                  <div className="c"><div className="k">{D("Category:")}</div><div className="v">{species}</div></div>
                  <div className="c"><div className="k">{D("Breed:")}</div><div className="v green">{D(c.breed)}</div></div>
                  <div className="c"><div className="k">{D("Age:")}</div><div className="v">{ageTxt}</div></div>
                  <div className="c"><div className="k">{D("Approx. weight:")}</div><div className="v">{weightTxt}</div></div>
                  <div className="c"><div className="k">{D("No. of calvings:")}</div><div className="v">{c.calvings ?? "—"}</div></div>
                  <div className="c"><div className="k">{D("Pregnancy:")}</div><div className="v">{c.pregnant ? `${D("Pregnant")}${c.pregnancy_month ? ` · ${c.pregnancy_month}${D("m")}` : ""}` : D("Not pregnant")}</div></div>
                  <div className="c"><div className="k">{D("Lactation yield:")}</div><div className="v">{c.lactation_yield ? `${c.lactation_yield} ${D("kg")}` : "—"}</div></div>
                  <div className="c"><div className="k">{D("Peak milk yield:")}</div><div className="v">{c.peak_yield ? `${c.peak_yield} ${D("L/day")}` : "—"}</div></div>
                  <div className="c"><div className="k">{D("Current status:")}</div><div className="v">{c.milk_status === "dry" ? D("Dry") : c.milk_status === "in_milk" ? D("In milk") : "—"}</div></div>
                </div>

                {!!photos.length && (
                  <>
                    <h3><Icon name="camera" />  {D("Photographic Evidence")}</h3>
                    <div className="cert-gallery doc-gallery">
                      {photos.map((m) => <figure key={m.id}><img src={m.url} alt={m.label} /><figcaption>{D(m.label || "")}</figcaption></figure>)}
                    </div>
                  </>
                )}

                <div className="grade-band" style={{ marginTop: 16 }}>
                  <div><div className="k">{D("Committee Grading")}</div><div className="xs muted">{D("1 = lower purity, 5 = highest purity")}</div></div>
                  <GradeScale big />
                </div>
                {c.remarks && <div className="note mt10"><b>{D("Committee remarks:")}</b> {DM(c.remarks)}</div>}

                <div className="decl" style={{ gridTemplateColumns: "1fr 190px" }}>
                  <div className="txt"><b>{D("Conclusion:")}</b><p>{D("Based on physical evaluation against the registered breed standard, the animal is graded")} <b>{c.grade ? `${c.grade}/5` : "—"}</b> {D("for breed purity under the NDRI breed purity evaluation protocol.")}</p></div>
                  <div className="sign">
                    <div className="ds"><Icon name="badge-check" /> {c.status === "issued" ? D("DIGITALLY SIGNED") : D("DRAFT")}</div>
                    <div className="nm">{c.officer || D("Authorized Signatory")}</div>
                    <div className="ro">{D("ICAR - NDRI, Karnal")}</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Page>
  );
}
