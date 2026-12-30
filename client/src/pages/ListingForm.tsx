import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Page, Crumb, StatusChip } from "../components/Layout";
import Sidebar from "../components/Sidebar";
import Icon from "../components/Icon";
import ExampleImage from "../components/ExampleImage";
import { sellerNav } from "./SellerDashboard";
import { api } from "../api/client";
import { useAuth } from "../auth";
import { useContent, T, curLang } from "../content";
import { Breed, Region, AnimalMedia } from "../types";

const EMPTY = {
  title: "", title_hi: "", ear_tag: "", animal_type: "cow", breed: "",
  age_years: 3, age_months: 0, body_weight: "", milk_yield_day: 0, peak_yield: 0,
  lactation_no: 1, lactation_yield: 0, lactation_stage: "0-3",
  pregnant: 0, pregnancy_month: "", has_calf: 0, calf_sex: "female", calf_age_months: "",
  coat_color: "", horn_type: "", temperament: "", dam_yield: "", sire_id_ref: "",
  vaccination: "", health_status: "",
  village: "", district: "", state: "", pincode: "", aadhaar_last4: "",
  brucella_free: 0, award_winner: 0, ndri_pure_breed: 0, breed_purity_certified: 0,
  price: 0, description: "", photo_url: "", video_url: "",
};

// Multi-angle photo slots (PDF: Lateral / Front / Back / Udder views).
const ANGLES: { key: string; label: string; hi: string; hint: string; dist: string; eg: string }[] = [
  { key: "Lateral", label: "Lateral view", hi: "पार्श्व", hint: "Full side profile — legs, head and tail visible", dist: "3–5 m", eg: "/assets/img/guide/ex-lateral.jpg" },
  { key: "Front", label: "Front view", hi: "सामने", hint: "Facing the camera, standing straight", dist: "3–5 m", eg: "/assets/img/guide/ex-front.jpg" },
  { key: "Back", label: "Back view", hi: "पीछे", hint: "From directly behind the animal", dist: "3–5 m", eg: "/assets/img/guide/ex-back.jpg" },
  { key: "Udder", label: "Udder view", hi: "थन", hint: "From behind & slightly below; all four teats visible", dist: "1–1.5 m", eg: "/assets/img/guide/ex-udder.jpg" },
];

// Optional credibility certificates (PDF "Optional Certifications" block).
const CERTS: { key: string; label: string; hi: string; flag?: string; note: string }[] = [
  { key: "brucella", label: "Brucella-Free (Health Status)", hi: "ब्रुसेला-मुक्त", flag: "brucella_free", note: "Upload the brucellosis-free test report" },
  { key: "vaccination", label: "Vaccination Certificate (BQ, HS, FMD)", hi: "टीकाकरण", note: "Upload the vaccination certificate" },
  { key: "breed_purity", label: "NDRI Breed Purity Certificate", hi: "नस्ल शुद्धता", flag: "ndri_pure_breed", note: "Apply separately on the Certification page; mark here if you want it" },
  { key: "award", label: "Animal Award Certificate", hi: "पुरस्कार", flag: "award_winner", note: "Upload the award / recognition certificate" },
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
/** Read any file (PDF certificate etc.) as a data-URL. */
function readRaw(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("read failed"));
    r.readAsDataURL(file);
  });
}

// Field helpers are defined at module scope (not inside the component) so their
// identity is stable across renders — otherwise every keystroke would remount the
// input and drop focus.
const Txt = ({ f, set, k, label, type = "text", ph, req, step }: any) => (
  <div className="field"><label className="fld">{label}{req && <span className="red"> *</span>}</label>
    <input className="input" type={type} step={step} placeholder={ph ? T(ph) : undefined} required={req} value={f[k] ?? ""} onChange={(e) => set(k, type === "number" ? +e.target.value : e.target.value)} /></div>
);
const YesNo = ({ f, set, k, label }: any) => (
  <div className="field"><label className="fld">{label}</label>
    <div className="seg"><button type="button" className={!f[k] ? "on" : ""} onClick={() => set(k, 0)}>{T("No")}</button><button type="button" className={f[k] ? "on" : ""} onClick={() => set(k, 1)}>{T("Yes")}</button></div></div>
);
const Sec = ({ icon, title, hi, children }: any) => (
  <div className="co-sec"><h3 className="row center gap8"><span className="ic-sq" style={{ width: 30, height: 30 }}><Icon name={icon} size={16} /></span>{title} {hi && curLang() !== "hi" && <span className="hi muted" style={{ fontWeight: 500, fontSize: 13 }}>({hi})</span>}</h3>{children}</div>
);

export default function ListingForm() {
  const { id } = useParams();
  const nav = useNavigate();
  const { user } = useAuth();
  const { t } = useContent();
  const [f, setF] = useState<any>(EMPTY);
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [certs, setCerts] = useState<Record<string, string>>({});
  const [breeds, setBreeds] = useState<Breed[]>([]);
  const [regions, setRegions] = useState<Region[]>([]);
  const [guide, setGuide] = useState(false);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const editing = !!id;

  useEffect(() => {
    api.get("/breeds").then((r) => setBreeds(r.data));
    api.get("/regions").then((r) => setRegions(r.data));
    if (id) {
      api.get(`/animals/${id}`).then((r) => setF({ ...EMPTY, ...r.data }));
      api.get(`/animals/${id}/media`).then((r) => {
        const ph: Record<string, string> = {}, ct: Record<string, string> = {};
        (r.data as AnimalMedia[]).forEach((m) => {
          if (m.kind === "photo" && m.label) ph[m.label] = m.url;
          if (m.kind === "certificate") {
            const c = CERTS.find((x) => x.label === m.label);
            if (c) ct[c.key] = m.url;
          }
        });
        setPhotos(ph); setCerts(ct);
      });
    } else if (user) {
      // Prefill farmer location from the seller's profile (PDF "Registration – Farmer details").
      setF((s: any) => ({ ...s, district: user.district || "", state: user.state || "" }));
    }
  }, [id, user]);

  const set = (k: string, v: any) => setF((s: any) => ({ ...s, [k]: v }));
  const states = Array.from(new Set(regions.map((r) => r.state)));

  async function onAngle(key: string, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    try { setPhotos((p) => ({ ...p, [key]: "" })); const url = await readImage(file); setPhotos((p) => ({ ...p, [key]: url })); }
    catch { setErr(T("Could not read that image. Please try another photo.")); }
  }
  async function onCert(key: string, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    try { const url = file.type.startsWith("image/") ? await readImage(file) : await readRaw(file); setCerts((c) => ({ ...c, [key]: url })); }
    catch { setErr(T("Could not read that file.")); }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      const media: { url: string; kind: string; label: string; sort_order: number }[] = [];
      ANGLES.forEach((a, i) => { if (photos[a.key]) media.push({ url: photos[a.key], kind: "photo", label: a.key, sort_order: i }); });
      if (f.video_url) media.push({ url: f.video_url, kind: "video", label: "Video", sort_order: 10 });
      CERTS.forEach((c, i) => { if (certs[c.key]) media.push({ url: certs[c.key], kind: "certificate", label: c.label, sort_order: 20 + i }); });
      // Card thumbnail = lateral (fallback front / any).
      const photo_url = photos.Lateral || photos.Front || Object.values(photos).find(Boolean) || f.photo_url || "";
      // Title is optional in the form; derive a sensible one from breed + type when blank.
      const TYPE_LABEL: Record<string, string> = { cow: "Cow", buffalo: "Buffalo", heifer: "Heifer" };
      const title = (f.title || "").trim() || `${f.breed || "Dairy"} ${TYPE_LABEL[f.animal_type] || "Animal"}`.trim();
      const payload = {
        ...f, title, photo_url, media,
        pregnancy_month: f.pregnant ? f.pregnancy_month || null : null,
        calf_sex: f.has_calf ? f.calf_sex : null,
        calf_age_months: f.has_calf ? f.calf_age_months || null : null,
      };
      if (editing) await api.put(`/animals/${id}`, payload); else await api.post("/animals", payload);
      nav("/seller/listings");
    } catch (e: any) { setErr(e?.response?.data?.error || T("Could not save listing")); } finally { setBusy(false); }
  }

  return (
    <Page>
      <Crumb items={[{ label: "Seller Workspace", to: "/seller" }, { label: "My Animal Listings", to: "/seller/listings" }, { label: editing ? "Edit Animal" : "List New Animal" }]} status={<StatusChip>{T("Registry: ICAR-NDRI Karnal")}</StatusChip>} />
      <div className="container">
        <div className="ws">
          <Sidebar user={user} items={sellerNav({}, user)} />
          <section className="col" style={{ gap: 18 }}>
            <div className="card pad row between start wrap gap20">
              <div>
                <h1 className="title-xl" style={{ fontSize: 28 }}>{editing ? T("Edit Animal Listing") : T("List a New Animal")} <span className="hi hi-annot" style={{ fontSize: 18, fontWeight: 600 }}>({editing ? "सूची संपादित करें" : "नया पशु सूचीबद्ध करें"})</span></h1>
                <p className="muted mb0">{T("Listings stay live for")} <b>{t("listing.days", "15")} {T("days")}</b>  {T("and can be re-uploaded. Each new listing earns")} <b>+{t("listing.points", "10")}  {T("reward points")}</b>{T(". Buyers contact you directly; no payment is collected on the portal.")}</p>
              </div>
              <Link to="/seller/listings" className="btn btn-line"><Icon name="arrow-left" />  {T("Back to listings")}</Link>
            </div>

            <form onSubmit={submit} className="card pad col" style={{ gap: 6 }}>
              {/* 1 ─ Farmer / Seller details --------------------------------------- */}
              <Sec icon="user" title={T("Farmer Details")} hi="किसान विवरण">
                <div className="grid g2">
                  <div className="field"><label className="fld">{T("Farmer / Seller name")}</label>
                    <input className="input" value={user?.name || ""} disabled /></div>
                  <Txt f={f} set={set} k="village" label={T("Village / VPO")} ph="e.g. Rambha" />
                  <div className="field"><label className="fld">{T("State")} <span className="red">*</span></label>
                    <select className="input" required value={f.state} onChange={(e) => set("state", e.target.value)}><option value="">{T("Select state")}</option>{states.map((s) => <option key={s}>{s}</option>)}</select></div>
                  <div className="field"><label className="fld">{T("District")} <span className="red">*</span></label>
                    <input className="input" list="districts" required value={f.district} onChange={(e) => set("district", e.target.value)} />
                    <datalist id="districts">{regions.filter((r) => r.district && (!f.state || r.state === f.state)).map((r) => <option key={r.id} value={r.district} />)}</datalist></div>
                  <Txt f={f} set={set} k="pincode" label={T("PIN code")} ph="132001" />
                </div>
              </Sec>

              {/* 2 ─ Animal media -------------------------------------------------- */}
              <Sec icon="camera" title={T("Animal Photos & Video")} hi="फोटो व वीडियो">
                <div className="row between center wrap gap10" style={{ marginBottom: 10 }}>
                  <p className="muted mb0" style={{ fontSize: 13 }}>{T("Upload clear, recent, well-lit photos from each angle. These are shown to buyers in the gallery.")}</p>
                  <button type="button" className="btn btn-line btn-sm" onClick={() => setGuide((g) => !g)}><Icon name="info" size={14} /> {T("Photo guide")}</button>
                </div>
                {guide && (
                  <div className="note" style={{ marginBottom: 12 }}>
                    <div className="row center gap8" style={{ fontWeight: 700, marginBottom: 6 }}><Icon name="camera" size={16} /> {T("Photo Guide")}</div>
                    <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, lineHeight: 1.6 }}>
                      {PHOTO_TIPS.map((tip) => <li key={tip}>{T(tip)}</li>)}
                    </ul>
                  </div>
                )}
                <div className="grid g2">
                  {ANGLES.map((a) => (
                    <div key={a.key} className="field">
                      <div className="row between center gap8" style={{ marginBottom: 6 }}>
                        <label className="fld" style={{ margin: 0 }}>{T(a.label)} {curLang() !== "hi" && <span className="hi muted">({a.hi})</span>} <span className="xs muted">· {a.dist}</span></label>
                        <ExampleImage src={a.eg} label={T(a.label)} hint={T(a.hint)} />
                      </div>
                      <div className="photo-box" style={{ minHeight: 150 }}>
                        {photos[a.key] ? <img src={photos[a.key]} alt={a.label} style={{ width: "100%", height: "auto", objectFit: "contain", borderRadius: 8 }} />
                          : <div className="muted xs tac"><Icon name="image" size={26} /><div>{T(a.hint)}</div></div>}
                        <input type="file" accept="image/*" onChange={(e) => onAngle(a.key, e)} className="mt10" />
                      </div>
                    </div>
                  ))}
                </div>
                <Txt f={f} set={set} k="video_url" label={T("Video URL (optional — YouTube / hosted)")} ph="https://…" />
              </Sec>

              {/* 3 ─ Production performance ---------------------------------------- */}
              <Sec icon="droplet" title={T("Animal Production Performance")} hi="उत्पादन प्रदर्शन">
                <div className="grid g3">
                  <Txt f={f} set={set} k="ear_tag" label={T("Animal Tag No. (INAPH, 12 digits)")} ph="HR0612345678" req />
                  <div className="field"><label className="fld">{T("Aadhaar number (optional)")}</label>
                    <input className="input" inputMode="numeric" maxLength={12} placeholder={f.aadhaar_last4 ? `•••• •••• ${f.aadhaar_last4}` : "XXXX XXXX XXXX"}
                      onChange={(e) => set("aadhaar_last4", e.target.value.replace(/\D/g, "").slice(-4))} />
                    <span className="xs muted"><Icon name="shield-check" size={11} /> {T("Only the last 4 digits are stored.")}</span></div>
                  <div className="field"><label className="fld">{T("Animal Type")} <span className="red">*</span></label>
                    <div className="seg">{[["cow", "Cow"], ["buffalo", "Buffalo"], ["heifer", "Heifer"]].map(([v, l]) => <button type="button" key={v} className={f.animal_type === v ? "on" : ""} onClick={() => set("animal_type", v)}>{T(l)}</button>)}</div></div>
                  <div className="field"><label className="fld">{T("Breed")} <span className="red">*</span></label>
                    <input className="input" list="breeds" required value={f.breed} onChange={(e) => set("breed", e.target.value)} placeholder={T("Select or type breed")} />
                    <datalist id="breeds">{breeds.filter((b) => b.animal_type === f.animal_type || f.animal_type === "heifer").map((b) => <option key={b.id} value={b.name}>{b.name_hi}</option>)}</datalist></div>
                  <Txt f={f} set={set} k="age_years" label={T("Age (years)")} type="number" req />
                  <Txt f={f} set={set} k="age_months" label={T("Age (months)")} type="number" />
                  <Txt f={f} set={set} k="body_weight" label={T("Approximate weight")} ph="e.g. 420 kg" />
                  <Txt f={f} set={set} k="milk_yield_day" label={T("Milk Yield / day (L)")} type="number" step="0.1" req />
                  <Txt f={f} set={set} k="peak_yield" label={T("Peak Yield (L/day)")} type="number" step="0.1" />
                  <div className="field"><label className="fld">{T("Lactation")}</label>
                    <div className="seg">{[1, 2, 3].map((n) => <button type="button" key={n} className={f.lactation_no === n ? "on" : ""} onClick={() => set("lactation_no", n)}>{n}</button>)}</div></div>
                  <Txt f={f} set={set} k="lactation_yield" label={T("Lactation total yield (kg)")} type="number" />
                  <div className="field"><label className="fld">{T("Lactation Stage")}</label>
                    <select className="input" value={f.lactation_stage} onChange={(e) => set("lactation_stage", e.target.value)}>
                      <option value="0-3">{T("0–3 months")}</option><option value="4-7">{T("4–7 months")}</option><option value="7+">{T("7 months onwards")}</option>
                    </select></div>
                  <Txt f={f} set={set} k="calvings" label={T("Number of Calvings")} type="number" />
                </div>

                <div className="grid g3" style={{ marginTop: 6 }}>
                  <YesNo f={f} set={set} k="pregnant" label={T("Pregnant?")} />
                  {f.pregnant ? <Txt f={f} set={set} k="pregnancy_month" label={T("Pregnancy month (1–9)")} type="number" /> : <div className="field" />}
                  <div className="field" />
                  <YesNo f={f} set={set} k="has_calf" label={T("Calf with the animal?")} />
                  {f.has_calf ? (
                    <div className="field"><label className="fld">{T("Calf sex")}</label>
                      <div className="seg"><button type="button" className={f.calf_sex === "female" ? "on" : ""} onClick={() => set("calf_sex", "female")}>{T("Female")}</button><button type="button" className={f.calf_sex === "male" ? "on" : ""} onClick={() => set("calf_sex", "male")}>{T("Male")}</button></div></div>
                  ) : <div className="field" />}
                  {f.has_calf ? <Txt f={f} set={set} k="calf_age_months" label={T("Calf age (months)")} type="number" /> : <div className="field" />}
                </div>

                <div className="grid g3" style={{ marginTop: 6 }}>
                  <Txt f={f} set={set} k="price" label={T("Selling Price (₹)")} type="number" req />
                </div>
              </Sec>

              {/* 4 ─ Optional certificates ----------------------------------------- */}
              <Sec icon="award" title={T("Optional Certificates")} hi="वैकल्पिक प्रमाण-पत्र">
                <p className="muted" style={{ fontSize: 13, marginTop: -4 }}>{T("Completely optional — but they build buyer trust and attract more enquiries.")}</p>
                <div className="grid g2">
                  {CERTS.map((c) => (
                    <div key={c.key} className="field" style={{ border: "1px solid #dce7ef", borderRadius: 10, padding: 12 }}>
                      <label className="row center gap8" style={{ cursor: "pointer", fontWeight: 600 }}>
                        <input type="checkbox" checked={c.flag ? !!f[c.flag] : !!certs[c.key]} onChange={(e) => c.flag && set(c.flag, e.target.checked ? 1 : 0)} />
                        {T(c.label)} {curLang() !== "hi" && <span className="hi muted" style={{ fontWeight: 500 }}>({c.hi})</span>}
                      </label>
                      <span className="xs muted" style={{ display: "block", margin: "4px 0 8px" }}>{T(c.note)}</span>
                      {c.key === "breed_purity" ? (
                        <Link to="/certification" className="btn btn-line btn-sm"><Icon name="file-text" size={13} /> {T("Go to Certification")}</Link>
                      ) : (
                        <>
                          <input type="file" accept="image/*,application/pdf" onChange={(e) => onCert(c.key, e)} />
                          {certs[c.key] && <span className="xs" style={{ color: "#2e6a45", display: "block", marginTop: 4 }}><Icon name="check-circle" size={12} /> {T("Uploaded")}</span>}
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </Sec>

              {/* 5 ─ Additional details (optional) --------------------------------- */}
              <button type="button" className="btn btn-link row center gap6" style={{ alignSelf: "flex-start" }} onClick={() => setMore((m) => !m)}>
                <Icon name={more ? "chevron-up" : "chevron-down"} size={14} /> {more ? T("Hide additional details") : T("Add more details (optional)")}
              </button>
              {more && (
                <Sec icon="list-check" title={T("Additional Details")} hi="अतिरिक्त विवरण">
                  <div className="grid g2">
                    <Txt f={f} set={set} k="title" label={T("Listing title (English)")} ph="e.g. Sahiwal Cow – 3rd Lactation" />
                    <Txt f={f} set={set} k="title_hi" label={T("Listing title (हिन्दी)")} ph="साहीवाल गाय" />
                    <Txt f={f} set={set} k="coat_color" label={T("Coat Colour")} />
                    <Txt f={f} set={set} k="horn_type" label={T("Horn Type")} />
                    <Txt f={f} set={set} k="temperament" label={T("Temperament")} ph="Docile / Calm" />
                    <Txt f={f} set={set} k="dam_yield" label={T("Dam Yield (mother)")} ph="e.g. 18 L/day" />
                    <Txt f={f} set={set} k="sire_id_ref" label={T("Sire ID / Bull reference")} />
                    <Txt f={f} set={set} k="vaccination" label={T("Vaccination summary")} ph="FMD, HS, BQ – 2025" />
                  </div>
                  <div className="field"><label className="fld">{T("Description")}</label>
                    <textarea className="input" rows={4} value={f.description} onChange={(e) => set("description", e.target.value)} placeholder={T("Feeding regime, milking times, reason for sale…")} /></div>
                </Sec>
              )}

              {err && <div className="note red"><Icon name="alert" /> {err}</div>}
              <div className="row between center wrap gap10 mt10">
                <span className="xs muted"><Icon name="info" size={12} />  {T("By publishing you confirm the details are true and the animal is in your lawful possession.")}</span>
                <div className="row gap8"><Link to="/seller/listings" className="btn btn-line">{T("Cancel")}</Link><button className="btn btn-primary btn-lg" disabled={busy}><Icon name="upload" /> {busy ? T("Saving…") : editing ? T("Save Changes") : T("Publish Listing")}</button></div>
              </div>
            </form>
          </section>
        </div>
      </div>
    </Page>
  );
}
