import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Page, money, fmtDate, daysLeft, StatCard, animalFallback } from "../components/Layout";
import Sidebar from "../components/Sidebar";
import Icon from "../components/Icon";
import { sellerNav } from "./SellerDashboard";
import { api } from "../api/client";
import { pay } from "../api/payments";
import { useAuth } from "../auth";
import { useContent, T } from "../content";
import { Animal } from "../types";

export default function SellerListings() {
  const { user, refresh } = useAuth();
  const goldActive = user?.membership === "gold" && (!user.membership_expiry || new Date(user.membership_expiry) >= new Date(new Date().toDateString()));
  const { t, L, pick } = useContent();
  const [rows, setRows] = useState<Animal[]>([]);
  const [q, setQ] = useState("");
  const [breed, setBreed] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("recent");
  const [sel, setSel] = useState<number[]>([]);
  const [editing, setEditing] = useState<{ id: number; price: string } | null>(null);

  const load = () => api.get("/animals/mine").then((r) => setRows(r.data));
  useEffect(() => { load(); }, []);

  async function savePrice() {
    if (!editing) return;
    await api.put(`/animals/${editing.id}`, { price: Number(editing.price) }); setEditing(null); load();
  }
  // Express Animal Deal is part of NDRI Gold: Gold sellers add/remove listings freely; others buy Gold (₹gold.price) first.
  async function toggleDeal(a: Animal) {
    if (a.in_deal) await api.put(`/animals/${a.id}/deal`, { in_deal: 0 });
    else if (goldActive) await api.put(`/animals/${a.id}/deal`, { in_deal: 1 });
    else {
      if (!confirm(`${T("Express Animal Deal is part of NDRI Gold.")} ${T("Get Gold for")} ₹${t("gold.price", "100")} (${t("gold.period_days", "30")} ${T("days")}) ${T("and place this animal at the top of search?")}`)) return;
      const ok = await pay("gold", a.id); if (!ok) return;
      await refresh();
    }
    load();
  }
  const renew = async (id: number) => { await api.post(`/animals/${id}/renew`); load(); };
  // Lifecycle: mark sold (hidden from buyers, open enquiries closed), pause, or re-activate for 15 more days.
  async function changeStatus(a: Animal, status: "active" | "inactive" | "sold") {
    if (status === "sold" && !confirm(`${T("Mark")} "${a.title}" ${T("as sold? It will be removed from the marketplace and any open enquiries will be closed.")}`)) return;
    await api.put(`/animals/${a.id}/status`, { status }); load();
  }
  async function remove(a: Animal) { if (!confirm(`${T("Remove")} "${a.title}" ${T("from the marketplace?")}`)) return; await api.delete(`/animals/${a.id}`); load(); }
  async function bulk(action: "renew" | "remove") {
    if (!sel.length) return;
    if (action === "remove" && !confirm(`${T("Remove")} ${sel.length} ${T("selected listing(s)?")}`)) return;
    for (const id of sel) action === "renew" ? await api.post(`/animals/${id}/renew`) : await api.delete(`/animals/${id}`);
    setSel([]); load();
  }
  function exportCsv() {
    const cols = ["ear_tag", "title", "breed", "animal_type", "age_years", "milk_yield_day", "lactation_yield", "peak_yield", "calvings", "price", "status", "expires_at", "enquiry_count"];
    const csv = [cols.join(","), ...rows.map((r) => cols.map((c) => JSON.stringify((r as any)[c] ?? "")).join(","))].join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "my-animal-listings.csv"; a.click();
  }

  const breeds = Array.from(new Set(rows.map((r) => r.breed)));
  const shown = useMemo(() => {
    let x = rows.filter((r) => (!q || `${r.title} ${r.ear_tag} ${r.breed}`.toLowerCase().includes(q.toLowerCase())) && (!breed || r.breed === breed) &&
      (!status || (status === "deal" ? !!r.in_deal : status === "expiring" ? (r.status === "active" && daysLeft(r.expires_at) <= 3) : r.status === status)));
    if (sort === "price") x = [...x].sort((a, b) => b.price - a.price);
    if (sort === "yield") x = [...x].sort((a, b) => Number(b.milk_yield_day) - Number(a.milk_yield_day));
    if (sort === "enq") x = [...x].sort((a, b) => (b.enquiry_count || 0) - (a.enquiry_count || 0));
    return x;
  }, [rows, q, breed, status, sort]);

  const active = rows.filter((r) => r.status === "active");
  const soldCount = rows.filter((r) => r.status === "sold").length;
  const inactiveCount = rows.filter((r) => r.status === "inactive").length;
  const expiredCount = rows.filter((r) => r.status === "expired" || (r.status === "active" && daysLeft(r.expires_at) <= 0)).length;
  const avgYield = active.length ? (active.reduce((s, r) => s + Number(r.milk_yield_day), 0) / active.length).toFixed(1) : "0";
  const enq = rows.reduce((s, r) => s + (r.enquiry_count || 0), 0);
  const expiring = active.filter((r) => daysLeft(r.expires_at) > 0 && daysLeft(r.expires_at) <= 3).length;
  const listingDays = t("listing.days", "15");

  return (
    <Page>
      <div className="crumb"><div className="container">
        <div className="path"><Link to="/">{T("Portal Home")}</Link><span className="sep">/</span><Link to="/seller">{T("Seller Workspace")} <span className="hi hi-annot">(विक्रेता कार्यक्षेत्र)</span></Link><span className="sep">/</span><b>{T("My Animal Listings")} <span className="hi hi-annot">(मेरी पशु सूची)</span></b></div>
        <div className="status"><span className="chip-status"><span style={{ width: 8, height: 8, borderRadius: 4, background: "var(--blue)", display: "inline-block" }} />  {T("Registry synchronized")} {new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })} IST</span></div>
      </div></div>
      <div className="container">
        <div className="ws">
          <Sidebar user={user} items={sellerNav({ listings: rows.length, received: enq }, user)} subtitle={`${T("Reg ID:")} ${user?.reg_id || "—"}`} badge={<span className="tag tag-blue"><Icon name="badge-check" /> Verified</span>} />
          <section className="col" style={{ gap: 18 }}>
            <div className="card pad row between start wrap gap20">
              <div style={{ maxWidth: 560 }}>
                <h1 className="title-xl row center gap10 wrap" style={{ fontSize: 28 }}>{L("my_listings")} <span className="hi hi-annot" style={{ fontSize: 20, fontWeight: 600 }}>(पशु सूची व प्रबंधन)</span><span className="pill-count">{rows.length}  {T("Registered")}</span></h1>
                <p className="muted mb0 mt6">{T("Manage registered dairy cattle and buffaloes, update prices, add animals to the Express Deal, and re-upload listings after the")} {listingDays}{T("-day validity.")}</p>
              </div>
              <div className="row gap10 wrap">
                <button className="btn btn-orange" onClick={exportCsv}><Icon name="download" />  {T("Export CSV")}</button>
                <Link to="/seller/listings/new" className="btn btn-primary"><Icon name="plus" />  {T("List New Animal")}</Link>
              </div>
            </div>

            <div className="grid g4">
              <StatCard label={T("Total Herd Registered")} value={rows.length} unit={T("Animals")} icon="grid" foot={<>{active.length} {T("Active")} • {inactiveCount} {T("Inactive")} • {soldCount} {T("Sold")} • {expiredCount} {T("Expired")}</>} />
              <StatCard label={T("Avg. Milking Yield")} value={avgYield} unit={T("L/day")} icon="droplet" foot={<><Icon name="trending-up" size={12} className="ok" /> {T("across active listings")}</>} />
              <StatCard label={T("Enquiries Received")} value={enq} unit={T("Buyers")} icon="message" tone="orange" foot={<>{T("Direct buyer leads on your animals")}</>} />
              <StatCard label={T("Expiring in 3 Days")} value={expiring} icon="clock" tone={expiring ? "orange" : ""} foot={<>{T("Re-upload keeps the listing live for")} {listingDays} {T("days")}</>} />
            </div>

            <div className="card pad-sm row gap10 wrap center">
              <div className="inp-ic flex1" style={{ minWidth: 200 }}><Icon name="search" /><input className="input" placeholder={T("Search by INAPH ear-tag / title")} value={q} onChange={(e) => setQ(e.target.value)} /></div>
              <select className="input" style={{ width: 180 }} value={breed} onChange={(e) => setBreed(e.target.value)}><option value="">{T("Breed: All Breeds (नस्ल)")}</option>{breeds.map((b) => <option key={b}>{b}</option>)}</select>
              <select className="input" style={{ width: 190 }} value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="">{T("Status: All Records")}</option><option value="active">{T("Active")}</option><option value="inactive">{T("Inactive (paused)")}</option><option value="sold">{T("Sold")}</option><option value="expired">{T("Expired – re-upload")}</option><option value="deal">{T("In Express Deal")}</option><option value="expiring">{T("Expiring soon")}</option>
              </select>
              <select className="input" style={{ width: 180 }} value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="recent">{T("Sort: Recently Listed")}</option><option value="price">{T("Price (High → Low)")}</option><option value="yield">{T("Milk Yield")}</option><option value="enq">{T("Most Enquiries")}</option>
              </select>
            </div>

            <div className="card">
              <div className="row between center pad-sm" style={{ borderBottom: "1px solid var(--line)", background: "var(--blue-50)" }}>
                <label className="check xs caps b"><input type="checkbox" checked={sel.length === shown.length && shown.length > 0} onChange={(e) => setSel(e.target.checked ? shown.map((r) => r.id) : [])} />  {T("Select all (")}{shown.length}  {T("animals)")}</label>
                <span className="xs muted">{T("Showing 1-")}{shown.length} {T("of")} {rows.length}  {T("Listings")}</span>
              </div>

              {shown.map((a) => {
                const dl = daysLeft(a.expires_at);
                const sold = a.status === "sold";
                const inactive = a.status === "inactive";
                const expired = a.status === "expired" || (a.status === "active" && dl <= 0);
                const live = a.status === "active" && dl > 0;
                return (
                  <div key={a.id} className="lrow">
                    <input type="checkbox" checked={sel.includes(a.id)} onChange={(e) => setSel((s) => (e.target.checked ? [...s, a.id] : s.filter((x) => x !== a.id)))} style={{ marginTop: 4 }} />
                    <div className="ph">
                      <img src={a.photo_url || animalFallback(a.animal_type)} alt="" />
                      {a.ndri_pure_breed ? <span className="tl tag tag-solid">{T("NDRI Pure Breed")}</span> : null}
                      {a.video_url && <span className="bl tag tag-dark"><Icon name="video" />  {T("Video")}</span>}
                    </div>
                    <div className="body">
                      <div className="tags">
                        <span className="tag tag-mono">{T("TAG: #")}{a.ear_tag}</span>
                        {a.in_deal ? <span className="tag tag-orange"><Icon name="sparkle" /> {L("express_deal")}</span> : null}
                        {sold ? <span className="tag tag-dark"><Icon name="check-circle" />  {T("Sold")}</span>
                          : inactive ? <span className="tag tag-grey"><Icon name="pause" />  {T("Inactive — hidden from buyers")}</span>
                          : expired ? <span className="tag tag-red"><Icon name="alert" />  {T("Expired — re-upload required")}</span>
                          : <span className="tag tag-green"><Icon name="check" />  {T("Active Listed")}</span>}
                        {a.breed_purity_certified ? <span className="tag tag-blue"><Icon name="shield-check" />  {T("Breed Purity Certified")}</span> : null}
                      </div>
                      <h3>{pick(a, "title")}{a.title_hi && <span className="hi hi-annot">/ {a.title_hi}</span>}</h3>
                      <div className="specs">
                        <div><div className="k">{T("Daily Yield:")}</div><div className="v">{Number(a.milk_yield_day)}  {T("L/day")}</div><div className="xs muted">{T("(Peak")} {Number(a.peak_yield)} L)</div></div>
                        <div><div className="k">{T("Lactation Yield:")}</div><div className="v">{Number(a.lactation_yield).toLocaleString("en-IN")} kg</div></div>
                        <div><div className="k">{T("Age / Parity:")}</div><div className="v">{a.age_years}  {T("Yrs ·")} {a.calvings}  {T("Calving")}{a.calvings > 1 ? "s" : ""}</div></div>
                        <div><div className="k">{T("Enquiries:")}</div><div className="v">{a.enquiry_count || 0} {T("received")}</div><div className="xs muted">{T("Listed")} {fmtDate(a.created_at)}</div></div>
                      </div>
                    </div>
                    <div className="rside">
                      <div className="k">{a.in_deal ? T("Express Deal Price") : T("Asking Price")}</div>
                      {editing?.id === a.id ? (
                        <div className="row gap6"><input className="input" type="number" style={{ width: 120, padding: "6px 8px" }} value={editing.price} onChange={(e) => setEditing({ id: a.id, price: e.target.value })} autoFocus /><button className="btn btn-primary btn-xs" onClick={savePrice}>{T("Save")}</button><button className="btn btn-line btn-xs" onClick={() => setEditing(null)}>✕</button></div>
                      ) : <div className="price">{money(a.price)}</div>}
                      <div className={`xs ${expired ? "red" : sold || inactive ? "muted" : dl <= 3 ? "orange" : "muted"}`}>{
                        sold ? `${T("Sold")}${a.sold_at ? ` · ${fmtDate(a.sold_at)}` : ""}`
                        : inactive ? T("Paused — not shown to buyers")
                        : expired ? `${T("Expired")} ${fmtDate(a.expires_at)}`
                        : `${dl} ${dl !== 1 ? T("days left") : T("day left")} · ${T("valid till")} ${fmtDate(a.expires_at)}`
                      }</div>
                      <div className="acts">
                        <Link className="btn btn-primary btn-xs" to={`/seller/listings/${a.id}/edit`}><Icon name="edit" />  {T("Edit Info")}</Link>
                        {!sold && <button className="btn btn-orange btn-xs" onClick={() => setEditing({ id: a.id, price: String(a.price) })}><Icon name="rupee" />  {T("Update Price")}</button>}
                        {live && <button className="btn btn-ghost btn-xs" onClick={() => toggleDeal(a)}><Icon name="sparkle" /> {a.in_deal ? T("Remove from Deal") : goldActive ? T("Add to Deal") : `${T("Add to Deal")} (${T("Gold")} ₹${t("gold.price", "100")})`}</button>}
                        {live && <button className="btn btn-line btn-xs" onClick={() => changeStatus(a, "inactive")}><Icon name="pause" />  {T("Mark Inactive")}</button>}
                        {(live || expired) && <button className="btn btn-line btn-xs" onClick={() => changeStatus(a, "sold")}><Icon name="check-circle" />  {T("Mark Sold")}</button>}
                        {inactive && <button className="btn btn-green btn-xs" onClick={() => changeStatus(a, "active")}><Icon name="play" />  {T("Activate (")}{listingDays}  {T("days)")}</button>}
                        {expired && <button className="btn btn-green btn-xs" onClick={() => renew(a.id)}><Icon name="upload" />  {T("Re-upload (")}{listingDays}  {T("days)")}</button>}
                        {sold && <button className="btn btn-green btn-xs" onClick={() => changeStatus(a, "active")}><Icon name="refresh" />  {T("Re-list (")}{listingDays}  {T("days)")}</button>}
                        <button className="btn btn-danger btn-xs" onClick={() => remove(a)}><Icon name="trash" />  {T("Remove")}</button>
                      </div>
                    </div>
                  </div>
                );
              })}
              {!shown.length && <div className="empty" style={{ border: "none" }}>{T("No listings match.")} <Link to="/seller/listings/new">{T("List a new animal")}</Link>.</div>}

              <div className="bulk">
                <div className="row center gap8">{T("Bulk Actions:")}
                  <button className="btn btn-line btn-xs" disabled={!sel.length} onClick={() => bulk("renew")}>{T("Re-upload Selected")}</button>
                  <button className="btn btn-danger btn-xs" disabled={!sel.length} onClick={() => bulk("remove")}>{T("Remove Selected")}</button>
                </div>
                <span className="xs muted">{sel.length} {T("selected")}</span>
              </div>
            </div>

            <div className="assure">
              <span className="ic-sq solid"><Icon name="shield-check" /></span>
              <div><b>{t("pledge.title")}</b><p>{t("pledge.text")}</p></div>
              <Link to="/help" className="btn btn-orange btn-sm" style={{ marginLeft: "auto" }}>{T("View Seller Protocol Guidelines")}</Link>
            </div>
          </section>
        </div>
      </div>
    </Page>
  );
}
