import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Page, Crumb, StatusChip, money } from "../components/Layout";
import Sidebar from "../components/Sidebar";
import Icon from "../components/Icon";
import ExampleImage from "../components/ExampleImage";
import { sellerNav } from "./SellerDashboard";
import { api } from "../api/client";
import { pay } from "../api/payments";
import { useAuth } from "../auth";
import { useContent, T, curLang } from "../content";
import { Animal, AnimalMedia, Breed, Region } from "../types";

const EMPTY = {
  animal_name: "", breed: "",
  village: "", district: "", state: "", pincode: "",
  animal_type: "cattle", id_type: "tag", ear_tag: "", aadhaar_last4: "",
  age_years: 3, age_months: 0, weight_kg: "", calvings: 1,
  pregnant: 0, pregnancy_month: "", lactation_yield: "", peak_yield: "",
  milk_status: "in_milk", video_url: "",
};

// Animal picture upload — the five angles the PDF requires, plus a video. (Breed Purity Certificate form)
const ANGLES: { key: string; label: string; hi: string; hint: string; dist: string; eg: string }[] = [
  { key: "Lateral", label: "Lateral view", hi: "पार्श्व", hint: "Full side profile — legs, head and tail visible", dist: "3–5 m", eg: "/assets/img/guide/ex-lateral.jpg" },
  { key: "Front", label: "Front view", hi: "सामने", hint: "Facing the camera, standing straight", dist: "3–5 m", eg: "/assets/img/guide/ex-front.jpg" },
  { key: "Back", label: "Back view", hi: "पीछे", hint: "From directly behind the animal", dist: "3–5 m", eg: "/assets/img/guide/ex-back.jpg" },
  { key: "Udder", label: "Udder view", hi: "थन", hint: "From behind & slightly below; all four teats visible", dist: "1–1.5 m", eg: "/assets/img/guide/ex-udder.jpg" },
  { key: "EarTag", label: "Ear tag view", hi: "कान का टैग", hint: "Close-up with the ear-tag number clearly readable", dist: "close-up", eg: "/assets/img/guide/pose-eartag.jpg" },
];

const PHOTO_TIPS = [
  "Maintain 3–5 metres for lateral, front and back views.",
  "Maintain 1–1.5 metres for a clear udder photograph.",
  "Capture the entire animal, including legs, head and tail.",
  "Keep the camera at the animal's body level.",
  "Ensure proper lighting; natural daylight is preferred.",
  "Keep the animal standing straight on level ground.",
  "Avoid shadows, blurry images and unnecessary background objects.",
  "Do not use digital zoom; ensure clear, high-resolution photographs.",
  "Capture the udder from behind and slightly below, with all four teats visible.",
];

const DISCLAIMER = [
  "A certificate is issued only to animals with a valid identification tag number or Aadhaar-linked identity. No certificate is issued to animals without a verifiable identity.",
  "All photographs must be recent, original and unedited. Do not apply filters, retouch, crop, alter colours, add/remove features or use AI tools. Photographs must represent the animal's actual appearance.",
  "Photographs must be captured directly with a camera or mobile phone. Screenshots, downloaded images, AI-generated images and digitally manipulated photographs are prohibited — any such image leads to permanent blacklisting from the portal.",
];

/** Resize an image file to a <=1000px JPEG data-URL (keeps DB payloads small). */
function readImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const c = document.createElement("canvas");
      const s = Math.min(1, 1000 / img.width);
      c.width = img.width * s; c.height = img.height * s;
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("bad image")); };
    img.src = url;
  });
}

const Txt = ({ f, set, k, label, type = "text", ph, req, step }: any) => (
  <div className="field"><label className="fld">{label}{req && <span className="red"> *</span>}</label>
    <input className="input" type={type} step={step} placeholder={ph ? T(ph) : undefined} required={req} value={f[k] ?? ""} onChange={(e) => set(k, type === "number" ? +e.target.value : e.target.value)} /></div>
);
const Sec = ({ icon, title, hi, children, step }: any) => (
  <div className="co-sec"><h3 className="row center gap8">{step != null && <span className="step-n">{step}</span>}<span className="ic-sq" style={{ width: 30, height: 30 }}><Icon name={icon} size={16} /></span>{title} {hi && curLang() !== "hi" && <span className="hi muted" style={{ fontWeight: 500, fontSize: 13 }}>({hi})</span>}</h3>{children}</div>
);

export default function CertificateApply() {
  const nav = useNavigate();
  const { user } = useAuth();
  const { t } = useContent();
  const [f, setF] = useState<any>(EMPTY);
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [breeds, setBreeds] = useState<Breed[]>([]);
  const [regions, setRegions] = useState<Region[]>([]);
  const [mine, setMine] = useState<Animal[]>([]);
  const [picked, setPicked] = useState("");
  const [guide, setGuide] = useState(false);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const fee = Number(t("certificate.fee", "1000"));

  useEffect(() => {
    api.get("/breeds").then((r) => setBreeds(r.data));
    api.get("/regions").then((r) => setRegions(r.data));
    api.get("/animals/mine").then((r) => setMine(r.data)).catch(() => {});
    if (user) setF((s: any) => ({ ...s, district: user.district || "", state: user.state || "" }));
  }, [user]);

  const set = (k: string, v: any) => setF((s: any) => ({ ...s, [k]: v }));

  // Prefill the form from one of the seller's existing listings.
  // Fields the listing doesn't carry (milk status, Aadhaar when it was a tag listing, etc.) are left blank.
  async function applyAnimal(a: Animal) {
    const num = (v: any) => (v === null || v === undefined || v === "" ? "" : v);
    const weight = a.body_weight ? String(a.body_weight).replace(/[^\d.]/g, "") : "";
    setF((s: any) => ({
      ...s,
      animal_name: a.title || "",
      breed: a.breed || "",
      village: a.village || "",
      district: a.district || "",
      state: a.state || "",
      pincode: a.pincode || "",
      animal_type: a.animal_type === "buffalo" ? "buffalo" : "cattle",
      id_type: a.ear_tag ? "tag" : a.aadhaar_last4 ? "aadhaar" : s.id_type,
      ear_tag: a.ear_tag || "",
      aadhaar_last4: a.aadhaar_last4 || "",
      age_years: num(a.age_years),
      age_months: num(a.age_months),
      weight_kg: weight,
      calvings: a.calvings || 1,
      pregnant: a.pregnant ? 1 : 0,
      pregnancy_month: num(a.pregnancy_month),
      lactation_yield: num(a.lactation_yield),
      peak_yield: num(a.peak_yield),
      video_url: a.video_url || "",
    }));
    // Pull the listing's gallery photos into the matching angle slots.
    // Listings store Lateral / Front / Back / Udder — the EarTag close-up isn't
    // captured there, so that slot is left for the seller to upload.
    try {
      const { data } = await api.get(`/animals/${a.id}/media`);
      const ph: Record<string, string> = {};
      (data as AnimalMedia[]).forEach((m) => {
        if (m.kind === "photo" && m.label && ANGLES.some((x) => x.key === m.label)) ph[m.label] = m.url;
      });
      if (!ph.Lateral && a.photo_url) ph.Lateral = a.photo_url;
      if (Object.keys(ph).length) setPhotos((p) => ({ ...p, ...ph }));
    } catch { /* no media — leave the photo slots empty */ }
  }
  const states = Array.from(new Set(regions.map((r) => r.state)));
  // Breed list: cattle → cow (+ heifer) breeds, buffalo → buffalo breeds.
  const breedList = breeds.filter((b) => f.animal_type === "buffalo" ? b.animal_type === "buffalo" : b.animal_type !== "buffalo");

  async function onAngle(key: string, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    try { setPhotos((p) => ({ ...p, [key]: "" })); const url = await readImage(file); setPhotos((p) => ({ ...p, [key]: url })); }
    catch { setErr(T("Could not read that image. Please try another photo.")); }
  }

  const photosDone = ANGLES.filter((a) => photos[a.key]).length;

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    if (!agree) { setErr(T("Please read and accept the certification declaration before submitting.")); return; }
    if (f.id_type === "tag" && !f.ear_tag.trim()) { setErr(T("A valid tag number is required (no certificate is issued without a verifiable identity).")); return; }
    if (f.id_type === "aadhaar" && !f.aadhaar_last4) { setErr(T("Enter the animal's Aadhaar number (only the last 4 digits are stored).")); return; }
    if (photosDone < ANGLES.length) { setErr(T("Please upload all five required animal photographs.")); return; }
    setBusy(true);
    try {
      const media: { url: string; kind: string; label: string; sort_order: number }[] = [];
      ANGLES.forEach((a, i) => { if (photos[a.key]) media.push({ url: photos[a.key], kind: "photo", label: a.key, sort_order: i }); });
      if (f.video_url) media.push({ url: f.video_url, kind: "video", label: "Video", sort_order: 10 });
      const payload: any = {
        ...f,
        farmer_name: user?.name || "",
        ear_tag: f.id_type === "tag" ? f.ear_tag : "",
        aadhaar_last4: f.id_type === "aadhaar" ? f.aadhaar_last4 : "",
        pregnancy_month: f.pregnant ? f.pregnancy_month || null : null,
        weight_kg: f.weight_kg || null,
        lactation_yield: f.lactation_yield || null,
        peak_yield: f.peak_yield || null,
        media,
      };
      const { data } = await api.post("/certificates", payload);
      // Fee collected on submission (Razorpay; mock mode auto-succeeds without keys).
      await pay("certificate", data.id);
      nav(`/certificates/${data.id}`);
    } catch (e: any) { setErr(e?.response?.data?.error || T("Could not submit the application")); setBusy(false); }
  }

  return (
    <Page>
      <Crumb items={[{ label: "Seller Workspace", to: "/seller" }, { label: "Breed Purity Certificates", to: "/certification" }, { label: "Apply for Certification" }]} status={<StatusChip>{T("ICAR-NDRI Breed Evaluation Protocol")}</StatusChip>} />
      <div className="container">
        <div className="ws">
          <Sidebar user={user} items={sellerNav({}, user)} />
          <section className="col" style={{ gap: 18 }}>
            <div className="card pad row between start wrap gap20">
              <div style={{ maxWidth: 640 }}>
                <h1 className="title-xl" style={{ fontSize: 28 }}>{T("Apply for Breed Purity Certification")} <span className="hi hi-annot" style={{ fontSize: 18, fontWeight: 600 }}>(नस्ल शुद्धता प्रमाणन हेतु आवेदन)</span></h1>
                <p className="muted mb0">{T("Submit farmer details, well-lit photographs from each angle and the animal particulars. Pay the")} <b>{money(fee)}</b> {T("certification fee; an NDRI committee reviews and grades the animal (1–5) within 10 days.")}</p>
              </div>
              <Link to="/certification" className="btn btn-line"><Icon name="arrow-left" />  {T("Back")}</Link>
            </div>

            {/* Disclaimer */}
            <div className="note orange">
              <div className="row center gap8" style={{ fontWeight: 700, marginBottom: 6 }}><Icon name="alert" size={16} /> {T("Important — please read before applying")}</div>
              <ol style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, lineHeight: 1.6 }}>
                {DISCLAIMER.map((d) => <li key={d} style={{ marginBottom: 4 }}>{T(d)}</li>)}
              </ol>
            </div>

            <form onSubmit={submit} className="card pad col" style={{ gap: 6 }}>
              {/* 0 ─ Autofill from an existing listing ---------------------------- */}
              {mine.length > 0 && (
                <div className="note" style={{ marginBottom: 10 }}>
                  <div className="row between center wrap gap10">
                    <div className="row center gap8">
                      <span className="ic-sq" style={{ width: 30, height: 30 }}><Icon name="paw" size={16} /></span>
                      <div>
                        <b>{T("Autofill from your listings")}</b>
                        <div className="xs muted">{T("Pick an animal you have already listed to fill the details and photos below automatically. Anything we don't have on record (e.g. the ear-tag close-up) is left blank for you to complete.")}</div>
                      </div>
                    </div>
                    <select className="input" style={{ maxWidth: 340 }} value={picked}
                      onChange={(e) => { setPicked(e.target.value); const a = mine.find((x) => String(x.id) === e.target.value); if (a) applyAnimal(a); }}>
                      <option value="">{T("Select one of your animals…")}</option>
                      {mine.map((a) => <option key={a.id} value={a.id}>{a.ear_tag ? `#${a.ear_tag} — ` : ""}{a.title}{a.breed ? ` (${a.breed})` : ""}</option>)}
                    </select>
                  </div>
                </div>
              )}

              {/* 1 ─ Farmer details ------------------------------------------------ */}
              <Sec step={1} icon="user" title={T("Farmer Details")} hi="किसान विवरण">
                <div className="grid g2">
                  <div className="field"><label className="fld">{T("Farmer name")}</label><input className="input" value={user?.name || ""} disabled /></div>
                  <Txt f={f} set={set} k="village" label={T("Village / VPO")} ph="e.g. Rambha" req />
                  <div className="field"><label className="fld">{T("State")} <span className="red">*</span></label>
                    <select className="input" required value={f.state} onChange={(e) => set("state", e.target.value)}><option value="">{T("Select state")}</option>{states.map((s) => <option key={s}>{s}</option>)}</select></div>
                  <div className="field"><label className="fld">{T("District")} <span className="red">*</span></label>
                    <input className="input" list="c-districts" required value={f.district} onChange={(e) => set("district", e.target.value)} />
                    <datalist id="c-districts">{regions.filter((r) => r.district && (!f.state || r.state === f.state)).map((r) => <option key={r.id} value={r.district} />)}</datalist></div>
                  <Txt f={f} set={set} k="pincode" label={T("PIN code")} ph="132001" req />
                </div>
              </Sec>

              {/* 2 ─ Animal photos ------------------------------------------------- */}
              <Sec step={2} icon="camera" title={T("Animal Picture Upload")} hi="पशु चित्र अपलोड">
                <div className="row between center wrap gap10" style={{ marginBottom: 10 }}>
                  <p className="muted mb0" style={{ fontSize: 13 }}>{T("Upload clear, well-lit photos from each of the five angles below. A short video is optional.")}</p>
                  <span className="row center gap10">
                    <span className={`tag ${photosDone === ANGLES.length ? "tag-green" : "tag-orange"}`}>{photosDone}/{ANGLES.length} {T("photos")}</span>
                    <button type="button" className="btn btn-line btn-sm" onClick={() => setGuide((g) => !g)}><Icon name="info" size={14} /> {T("Photo guide")}</button>
                  </span>
                </div>
                {guide && (
                  <div className="note" style={{ marginBottom: 12 }}>
                    <div className="row center gap8" style={{ fontWeight: 700, marginBottom: 6 }}><Icon name="camera" size={16} /> {T("Photo Guide")}</div>
                    <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, lineHeight: 1.6 }}>{PHOTO_TIPS.map((tip) => <li key={tip}>{T(tip)}</li>)}</ul>
                  </div>
                )}
                <div className="grid g3">
                  {ANGLES.map((a) => (
                    <div key={a.key} className="field">
                      <div className="row between center gap8" style={{ marginBottom: 6 }}>
                        <label className="fld" style={{ margin: 0 }}>{T(a.label)} {curLang() !== "hi" && <span className="hi muted">({a.hi})</span>} <span className="xs muted">· {a.dist}</span><span className="red"> *</span></label>
                        <ExampleImage src={a.eg} label={T(a.label)} hint={T(a.hint)} />
                      </div>
                      <div className="photo-box" style={{ minHeight: 140 }}>
                        {photos[a.key] ? <img src={photos[a.key]} alt={a.label} style={{ width: "100%", height: "auto", objectFit: "contain", borderRadius: 8 }} />
                          : <div className="muted xs tac"><Icon name="image" size={24} /><div>{T(a.hint)}</div></div>}
                        <input type="file" accept="image/*" capture="environment" onChange={(e) => onAngle(a.key, e)} className="mt10" />
                      </div>
                    </div>
                  ))}
                  <Txt f={f} set={set} k="video_url" label={T("Video URL (optional — YouTube / hosted)")} ph="https://…" />
                </div>
              </Sec>

              {/* 3 ─ Animal details ------------------------------------------------ */}
              <Sec step={3} icon="paw" title={T("Animal Details")} hi="पशु का विवरण">
                <div className="grid g3">
                  <Txt f={f} set={set} k="animal_name" label={T("Animal name / reference")} ph="e.g. Ganga" req />
                  <div className="field"><label className="fld">{T("Animal Type")} <span className="red">*</span></label>
                    <div className="seg">{[["cattle", "Cattle"], ["buffalo", "Buffalo"]].map(([v, l]) => <button type="button" key={v} className={f.animal_type === v ? "on" : ""} onClick={() => { set("animal_type", v); set("breed", ""); }}>{T(l)}</button>)}</div></div>
                  <div className="field"><label className="fld">{T("Breed")} <span className="red">*</span></label>
                    <input className="input" list="c-breeds" required value={f.breed} onChange={(e) => set("breed", e.target.value)} placeholder={T("Select or type breed")} />
                    <datalist id="c-breeds">{breedList.map((b) => <option key={b.id} value={b.name}>{b.name_hi}</option>)}</datalist></div>

                  <div className="field"><label className="fld">{T("Animal Identification")} <span className="red">*</span></label>
                    <div className="seg">{[["tag", "Tag number"], ["aadhaar", "Aadhaar number"]].map(([v, l]) => <button type="button" key={v} className={f.id_type === v ? "on" : ""} onClick={() => set("id_type", v)}>{T(l)}</button>)}</div></div>
                  {f.id_type === "tag" ? (
                    <Txt f={f} set={set} k="ear_tag" label={T("Animal Tag No. (INAPH, 12 digits)")} ph="HR0612345678" />
                  ) : (
                    <div className="field"><label className="fld">{T("Animal Aadhaar number")}</label>
                      <input className="input" inputMode="numeric" maxLength={12} placeholder={f.aadhaar_last4 ? `•••• •••• ${f.aadhaar_last4}` : "XXXX XXXX XXXX"}
                        onChange={(e) => set("aadhaar_last4", e.target.value.replace(/\D/g, "").slice(-4))} />
                      <span className="xs muted"><Icon name="shield-check" size={11} /> {T("Only the last 4 digits are stored.")}</span></div>
                  )}
                  <Txt f={f} set={set} k="weight_kg" label={T("Approximate weight (kg)")} type="number" ph="e.g. 420" />

                  <Txt f={f} set={set} k="age_years" label={T("Age (years)")} type="number" req />
                  <Txt f={f} set={set} k="age_months" label={T("Age (months)")} type="number" />
                  <div className="field"><label className="fld">{T("Number of Calvings")}</label>
                    <div className="seg">{[1, 2, 3].map((n) => <button type="button" key={n} className={f.calvings === n ? "on" : ""} onClick={() => set("calvings", n)}>{n}</button>)}<button type="button" className={f.calvings > 3 ? "on" : ""} onClick={() => set("calvings", 4)}>{T("4+")}</button></div></div>

                  <Txt f={f} set={set} k="lactation_yield" label={T("Lactation yield (kg)")} type="number" step="0.1" />
                  <Txt f={f} set={set} k="peak_yield" label={T("Peak milk yield (L/day)")} type="number" step="0.1" />
                  <div className="field"><label className="fld">{T("Current status")}</label>
                    <div className="seg">{[["in_milk", "In milk"], ["dry", "Dry"]].map(([v, l]) => <button type="button" key={v} className={f.milk_status === v ? "on" : ""} onClick={() => set("milk_status", v)}>{T(l)}</button>)}</div></div>

                  <div className="field"><label className="fld">{T("Pregnancy status")}</label>
                    <div className="seg"><button type="button" className={!f.pregnant ? "on" : ""} onClick={() => set("pregnant", 0)}>{T("Not pregnant")}</button><button type="button" className={f.pregnant ? "on" : ""} onClick={() => set("pregnant", 1)}>{T("Pregnant")}</button></div></div>
                  {f.pregnant ? <Txt f={f} set={set} k="pregnancy_month" label={T("Pregnancy month (1–9)")} type="number" /> : <div className="field" />}
                </div>
              </Sec>

              {/* Declaration + submit --------------------------------------------- */}
              <label className="row center gap8" style={{ cursor: "pointer", fontSize: 13, marginTop: 4 }}>
                <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                {T("I confirm the photographs are recent, original and unedited, and that all details are true. I understand manipulated or AI-generated images lead to permanent blacklisting.")}
              </label>

              {err && <div className="note red"><Icon name="alert" /> {err}</div>}
              <div className="row between center wrap gap10 mt10">
                <span className="xs muted"><Icon name="info" size={12} />  {T("Flow: Submit → Pay")} {money(fee)} → {T("NDRI committee review (≤10 days) → Grading (1–5) → Certificate generated.")}</span>
                <div className="row gap8"><Link to="/certification" className="btn btn-line">{T("Cancel")}</Link>
                  <button className="btn btn-primary btn-lg" disabled={busy}><Icon name="rupee" /> {busy ? T("Submitting…") : `${T("Submit & Pay")} ${money(fee)}`}</button></div>
              </div>
            </form>
          </section>
        </div>
      </div>
    </Page>
  );
}
