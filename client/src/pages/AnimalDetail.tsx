import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Page, Crumb, StatusChip, money, fmtDate, animalFallback, SectionHead } from "../components/Layout";
import AnimalCard from "../components/AnimalCard";
import Icon from "../components/Icon";
import Lightbox from "../components/Lightbox";
import { api } from "../api/client";
import { useAuth } from "../auth";
import { useContent, T } from "../content";
import { Animal, AnimalMedia } from "../types";

const STAGE: Record<string, string> = { "0-3": "0–3 months", "4-7": "4–7 months", "7+": "7+ months" };
const ord = (n: number) => (n === 1 ? "1st" : n === 2 ? "2nd" : n === 3 ? "3rd" : `${n}th`);

export default function AnimalDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { user } = useAuth();
  const { t, L, pick, M } = useContent();
  const [a, setA] = useState<Animal | null>(null);
  const [gone, setGone] = useState(false);
  const [media, setMedia] = useState<AnimalMedia[]>([]);
  const [cur, setCur] = useState(0);
  const [similar, setSimilar] = useState<Animal[]>([]);
  const [msg, setMsg] = useState("");
  const [offer, setOffer] = useState("");
  const [sent, setSent] = useState(false);
  const [saved, setSaved] = useState(false);
  const [lightbox, setLightbox] = useState<number | null>(null);

  useEffect(() => {
    setA(null); setGone(false); setCur(0); setSent(false); setLightbox(null);
    api.get(`/animals/${id}`).then((r) => {
      setA(r.data);
      api.get("/animals", { params: { type: r.data.animal_type, limit: 4 } })
        .then((s) => setSimilar(s.data.data.filter((x: Animal) => x.id !== r.data.id).slice(0, 3)));
    }).catch(() => setGone(true));
    api.get(`/animals/${id}/media`).then((r) => setMedia(r.data));
  }, [id]);

  async function submitEnquiry(e: React.FormEvent) {
    e.preventDefault();
    if (!user) { nav("/login"); return; }
    await api.post("/enquiries", { animal_id: Number(id), message: msg, offer_price: offer || undefined });
    setSent(true); setMsg(""); setOffer("");
  }
  async function save() {
    if (!user) { nav("/login"); return; }
    await api.post(`/saved/${id}`); setSaved(true);
  }

  if (gone) return (
    <Page>
      <div className="container sec">
        <div className="empty" style={{ textAlign: "center", padding: "60px 20px" }}>
          <Icon name="alert" size={40} />
          <h2 style={{ marginTop: 12 }}>{T("This listing is no longer available")}</h2>
          <p className="muted">{T("The animal may have been sold or removed by the seller.")}</p>
          <Link to="/buy-animals" className="btn btn-primary" style={{ marginTop: 10 }}>{T("Browse other animals")}</Link>
        </div>
      </div>
    </Page>
  );
  if (!a) return <Page><div className="loading">{T("Loading…")}</div></Page>;

  const docs = media.filter((m) => m.kind === "certificate");         // optional uploaded certificates
  const visual = media.filter((m) => m.kind !== "certificate");        // photos + video for the gallery
  const gallery = visual.length ? visual : [{ id: 0, animal_id: a.id, url: a.photo_url || animalFallback(a.animal_type), kind: "photo" as const, label: "Front" }];
  if (a.video_url && !gallery.some((m) => m.kind === "video")) gallery.push({ id: -1, animal_id: a.id, url: a.video_url, kind: "video", label: "Video" });
  const main = gallery[Math.min(cur, gallery.length - 1)];
  const photoItems = gallery.filter((m) => m.kind !== "video").map((m) => ({ url: m.url, label: m.label }));
  const typeHi = a.animal_type === "buffalo" ? "भैंस" : a.animal_type === "heifer" ? "बाछी" : "गाय";

  // Every registration-form field (R1: "add all fields"); subspecies / milk solids / sire genetics removed.
  const reg: [string, any, string?][] = [
    ["Ear Tag (INAPH)", a.ear_tag, "Official identification"], ["Breed", T(a.breed), "Registered indigenous breed"],
    ["Animal Type", T(a.animal_type), undefined], ["Age", `${a.age_years} ${T("Yrs")} ${a.age_months || 0} ${T("Mo")}`, undefined],
    [L("calvings"), `${a.calvings} (${ord(a.calvings)} ${T("Parity")})`, undefined], [L("lactation_stage"), T(STAGE[a.lactation_stage]), "Days since calving"],
    ["Lactation", a.lactation_no ? `${ord(a.lactation_no)} ${T("lactation")}` : undefined, undefined],
    ["Pregnancy", a.pregnant ? `${T("Yes")}${a.pregnancy_month ? ` · ${a.pregnancy_month} ${T("month")}` : ""}` : T("No"), undefined],
    ["Calf", a.has_calf ? `${T("Yes")} · ${a.calf_sex === "male" ? T("Male") : T("Female")}${a.calf_age_months ? `, ${a.calf_age_months} ${T("mo")}` : ""}` : T("No"), undefined],
    ["Live Body Weight", a.body_weight, "Post-calving platform scale"], ["Coat Colour & Skin", M(a.coat_color), undefined],
    ["Horn Structure", M(a.horn_type), undefined], ["Temperament & Milking", M(a.temperament), undefined],
    ["Dam Yield", a.dam_yield, "Mother's lactation record"], ["Sire ID (reference)", a.sire_id_ref, undefined],
    ["Vaccination", M(a.vaccination), undefined], ["Health Status", M(a.health_status), undefined],
    ["Location", [a.village, a.district, a.state].filter(Boolean).map((x) => T(x!)).join(", "), a.pincode ? `${T("PIN")} ${a.pincode}` : undefined],
    ["Listed On", fmtDate(a.created_at), `${T("Valid till")} ${fmtDate(a.expires_at)}`],
  ];
  const certBadges = [
    a.breed_purity_certified && { icon: "shield-check", label: T("NDRI Breed Purity Certified") },
    a.brucella_free && { icon: "check-circle", label: T("Brucella-Free") },
    a.award_winner && { icon: "award", label: T("Award Winner") },
  ].filter(Boolean) as { icon: string; label: string }[];

  return (
    <Page>
      <Crumb items={[{ label: L("nav.buy"), to: "/buy-animals" }, { label: pick(a, "title") }]}
        status={<StatusChip>{T("NDRI Verified Listing")}</StatusChip>} />
      <div className="container sec">
        <div className="detail">
          {/* ---------------- Gallery ---------------- */}
          <div className="gallery">
            <div className="main">
              {main.kind === "video"
                ? <video src={main.url} controls style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                : <img src={main.url} alt={a.title} style={{ cursor: "zoom-in" }}
                    onClick={() => setLightbox(Math.max(0, photoItems.findIndex((p) => p.url === main.url)))} />}
              {main.kind !== "video" && (
                <button type="button" className="lb-open" onClick={() => setLightbox(Math.max(0, photoItems.findIndex((p) => p.url === main.url)))} aria-label={T("Zoom photo")}>
                  <Icon name="search" size={16} /> {T("Zoom")}
                </button>
              )}
              <div className="tl">
                {a.ndri_pure_breed ? <span className="tag tag-solid"><Icon name="shield-check" />  {T("NDRI Verified Purebred")}</span> : <span className="tag tag-solid"><Icon name="badge-check" /> {L("verified_seller")}</span>}
                {a.in_deal ? <span className="tag tag-orange"><Icon name="sparkle" /> {L("express_deal")}</span> : null}
              </div>
              <div className="bb"><span><Icon name="map-pin" size={11} /> {a.farm_name}, {T(a.district)}</span><span className="mono">{T("Listing #")}{a.id}</span></div>
            </div>
            {gallery.length > 1 && (
              <div className="thumbs">
                {gallery.map((m, i) => (
                  <button key={m.id} className={i === cur ? "on" : ""}
                    onClick={() => { setCur(i); if (m.kind !== "video") setLightbox(Math.max(0, photoItems.findIndex((p) => p.url === m.url))); }}
                    aria-label={m.label || `Photo ${i + 1}`}>
                    {m.kind === "video" ? <div style={{ display: "grid", placeItems: "center", height: "100%", background: "#0c4425", color: "#fff" }}><Icon name="play" /></div> : <img src={m.url} alt="" />}
                    {m.label && <span className="lb">{m.label}</span>}
                  </button>
                ))}
              </div>
            )}
            <div className="labbox">
              <div className="t">{T("Health & Vaccination Record")}</div>
              {a.health_status?.split(/[,/·]/).map((s) => s.trim()).filter(Boolean).map((s) => <span key={s} className="it"><Icon name="check-circle" /> {M(s)}</span>)}
              {a.vaccination && <span className="it"><Icon name="shield-check" /> {M(a.vaccination)}</span>}
              {!a.health_status && !a.vaccination && <span className="xs muted">{T("Not provided by seller.")}</span>}
            </div>
          </div>

          {lightbox !== null && photoItems.length > 0 && (
            <Lightbox items={photoItems} index={Math.min(lightbox, photoItems.length - 1)} onClose={() => setLightbox(null)} onIndex={setLightbox} />
          )}

          {/* ---------------- Head / price ---------------- */}
          <div className="dhead">
            <div className="row between center wrap">
              <span className="eartag">{T("INAPH EAR-TAG:")} {a.ear_tag || "—"}</span>
              <span className="hi xs">{a.title_hi || `पंजीकृत ${a.breed} ${typeHi}`}</span>
            </div>
            <h1>{pick(a, "title")}</h1>
            <div className="meta">
              <div><Icon name="paw" /> <b>{T("Breed:")}</b> {T(a.breed)}</div>
              <div><Icon name="calendar" /> <b>{L("age")}:</b> {a.age_years}  {T("Years")} {a.age_months || 0}  {T("Months")}</div>
              <div><Icon name="activity" /> <b>{T("Calved:")}</b> {ord(a.calvings)}  {T("Parity ·")} {T(STAGE[a.lactation_stage])}</div>
            </div>

            <div className="stat4">
              <div className="s"><div className="k"><Icon name="droplet" /> {L("milk_yield")}</div><div className="v">{Number(a.milk_yield_day)} L</div><div className="f">{T("Per Day (Benchmarked)")}</div></div>
              <div className="s"><div className="k"><Icon name="trending-up" /> {L("peak_yield")}</div><div className="v">{Number(a.peak_yield)} L</div><div className="f">{T("Peak lactation")}</div></div>
              <div className="s"><div className="k"><Icon name="activity" /> {L("lactation_yield")}</div><div className="v">{Number(a.lactation_yield).toLocaleString("en-IN")} kg</div><div className="f">{T("305-Day Standard Yield")}</div></div>
              <div className="s"><div className="k"><Icon name="list-check" /> {L("calvings")}</div><div className="v">{a.calvings}</div><div className="f">{ord(a.calvings)}  {T("Parity")}</div></div>
            </div>

            <div className="pricebox">
              <div>
                <div className="k">{T("Direct Farmer Price")}</div>
                <div className="p"><span className="price lg">{money(a.price)}</span>{a.in_deal ? <span className="tag tag-orange">{L("express_deal")}</span> : null}</div>
                <div className="n">{T("Zero middleman commissions • Price, payment and delivery are settled directly between buyer and seller.")}</div>
              </div>
              <div className="side">
                {a.breed_purity_certified ? <span className="tag tag-green"><Icon name="shield-check" />  {T("Breed Purity Certified")}</span> : a.ndri_pure_breed ? <span className="tag tag-blue"><Icon name="badge-check" />  {T("NDRI Pure Breed")}</span> : <span className="tag tag-grey">{T("Seller Declared")}</span>}
                <div>{T("Listing valid till")}<br /><b>{fmtDate(a.expires_at)}</b></div>
              </div>
              <div className="acts">
                <a href="#enquire" className="btn btn-primary btn-lg"><Icon name="file-text" />  {T("Send Purchase Enquiry / Book Inspection")}</a>
                <button className="btn btn-line btn-lg" onClick={save}><Icon name={saved ? "check" : "bookmark"} /> {saved ? T("Saved") : T("Save")}</button>
              </div>
              <div className="foot">
                {a.breed_purity_certified ? <Link to={`/certification?lookup=${encodeURIComponent(a.ear_tag || "")}`}><Icon name="download" size={12} />  {T("View / Download NDRI Breed Purity Certificate")}</Link> : <span>{T("Breed purity certificate: not issued for this animal")}</span>}
                <span className="mono">{T("Audit Stamp: NDRI/LST/")}{new Date(a.created_at || Date.now()).getFullYear()}/{String(a.id).padStart(4, "0")}</span>
              </div>
            </div>

            <div className="sellercard">
              <img className="avatar lg" src="/assets/img/avatar.svg" alt="" />
              <div>
                <div className="nm">{a.farm_name || a.seller_name} <Icon name="badge-check" /></div>
                <div className="m">{T("Owner:")} {a.seller_name}  {T("• Reg.")} {a.reg_id}</div>
                <div className="m">{a.seller_district}, {a.seller_state}{a.enquiry_count ? ` • ${a.enquiry_count} enquiries` : ""}</div>
              </div>
              <div className="acts">
                <a href="#enquire" className="btn btn-line btn-sm"><Icon name="phone" />  {T("Contact Breeder")}</a>
                <span>{T("Contact details are shared with the seller on enquiry")}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ---------------- Registration details (all form fields) ---------------- */}
        <div className="card pad mt24">
          <SectionHead title={T("Animal Registration Details")} kicker={T("As declared in the seller's listing form")} />
          <div className="feat">
            {reg.filter(([, v]) => v != null && v !== "" && v !== "undefined").map(([k, v, d]) => (
              <div key={k} className="f"><div className="k">{T(k)}</div><div className="v">{String(v)}</div>{d && <div className="d">{T(d)}</div>}</div>
            ))}
          </div>
          {a.description && <p className="muted mt14 mb0" style={{ fontSize: 13.5 }}>{pick(a, "description")}</p>}
        </div>

        {/* ---------------- Optional certificates (seller-uploaded credibility) ---------------- */}
        {(certBadges.length > 0 || docs.length > 0) && (
          <div className="card pad mt24">
            <SectionHead title={T("Certificates & Credentials")} kicker={T("Optional documents provided by the seller")} />
            {certBadges.length > 0 && (
              <div className="row wrap gap8" style={{ marginBottom: docs.length ? 14 : 0 }}>
                {certBadges.map((b) => <span key={b.label} className="tag tag-green"><Icon name={b.icon} /> {b.label}</span>)}
              </div>
            )}
            {docs.length > 0 && (
              <div className="row wrap gap10">
                {docs.map((d) => (
                  <a key={d.id} href={d.url} target="_blank" rel="noopener noreferrer" className="btn btn-line btn-sm">
                    <Icon name="file-text" size={14} /> {T(d.label || "Certificate")}
                  </a>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ---------------- Enquiry form (lead-generation only) ---------------- */}
        <div id="enquire" className="card pad mt24" style={{ maxWidth: 720 }}>
          <SectionHead title={T("Send an Enquiry to the Seller")} kicker={T("Enquiry only — no payment is collected on the portal")} />
          {sent ? (
            <div className="note green"><Icon name="check-circle" />  {T("Your enquiry has been sent. The seller will contact you directly.")}</div>
          ) : (
            <form onSubmit={submitEnquiry}>
              <div className="field">
                <label className="fld">{T("Your message")}</label>
                <textarea className="input" rows={3} value={msg} onChange={(e) => setMsg(e.target.value)}
                  placeholder={T("Is the animal available? Can I visit the farm for a physical inspection?")} required />
              </div>
              <div className="field" style={{ maxWidth: 260 }}>
                <label className="fld">{T("Offer price (optional)")}</label>
                <input className="input" type="number" value={offer} onChange={(e) => setOffer(e.target.value)} placeholder="₹" />
              </div>
              <button className="btn btn-primary"><Icon name="send" /> {user ? T("Submit Enquiry") : T("Login to Enquire")}</button>
            </form>
          )}
        </div>

        {/* ---------------- Similar stock — "View" only (R1) ---------------- */}
        {similar.length > 0 && (
          <div className="mt24">
            <SectionHead kicker={T("Explore alternatives")} title={T("Similar Verified Stock Nearby")}
              right={<Link to="/buy-animals" className="btn btn-link">{T("View All in Karnal Belt")} <Icon name="arrow-right" /></Link>} />
            <div className="grid g3">{similar.map((s) => <AnimalCard key={s.id} a={s} variant="home" />)}</div>
          </div>
        )}

        <div className="assure mt24">
          <span className="ic-sq solid"><Icon name="shield-check" /></span>
          <div><b>{t("detail.assurance_title")}</b><p>{t("detail.assurance_text")}</p></div>
          <span className="help">{T("HELPLINE:")} {t("footer.helpline")}</span>
        </div>
      </div>
    </Page>
  );
}
