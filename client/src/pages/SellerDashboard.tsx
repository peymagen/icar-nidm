import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Page, StatCard, money, fmtDate } from "../components/Layout";
import Sidebar, { NavItem } from "../components/Sidebar";
import AnimalCard from "../components/AnimalCard";
import Icon from "../components/Icon";
import { api } from "../api/client";
import { useAuth } from "../auth";
import { useContent, T } from "../content";
import { Animal, Enquiry, Certificate, User } from "../types";

/** Seller workspace navigation (R1: no payments/invoices, sales history or farm verification). */
export const sellerNav = (c?: any, user?: User | null): NavItem[] => [
  { to: "/seller", label: T("Overview"), hi: "समग्र सारांश", icon: "layout", end: true },
  { to: "/seller/listings", label: T("My Animal Listings"), hi: "पशु सूचियां", icon: "list", pill: c?.listings },
  { to: "/seller/listings/new", label: T("Add New Animal"), hi: "नया पशु जोड़ें", icon: "plus-circle" },
  { to: "/seller/enquiries", label: T("Enquiries Received"), hi: "प्राप्त पूछताछ", icon: "message", pill: c?.newEnq ? `${c.newEnq} ${T("New")}` : c?.received, pillTone: c?.newEnq ? "red" : "" },
  { to: "/seller/sent", label: T("Enquiries Sent"), hi: "भेजी गई पूछताछ", icon: "send", pill: c?.sent },
  { to: "/certification", label: T("NDRI Breed Purity Certificate"), hi: "एनडीआरआई नस्ल शुद्धता प्रमाणपत्र", icon: "file-check", pill: c?.certs != null ? `${c.certs} ${T("Active")}` : undefined, pillTone: "green" },
  { to: "/subscription", label: T("Subscription & Points"), hi: "सदस्यता व अंक", icon: "award", pill: (user?.membership || "free").toUpperCase(), pillTone: user?.membership === "gold" ? "orange" : "" },
];

const ENQ_STATUS: Record<string, [string, string]> = {
  new: ["New", "tag-red-solid"], contacted: ["Contact Shared", "tag-blue"], answered: ["Answered", "tag-green"], closed: ["Closed", "tag-grey"],
};

export default function SellerDashboard({ tab = "overview" }: { tab?: "overview" | "received" | "sent" }) {
  const { user } = useAuth();
  const { t, pick, M } = useContent();
  const [listings, setListings] = useState<Animal[]>([]);
  const [received, setReceived] = useState<Enquiry[]>([]);
  const [sent, setSent] = useState<Enquiry[]>([]);
  const [certs, setCerts] = useState<Certificate[]>([]);
  const [pts, setPts] = useState<any>(null);
  const [copied, setCopied] = useState(false);
  const [filter, setFilter] = useState("");

  function load() {
    api.get("/animals/mine").then((r) => setListings(r.data));
    api.get("/enquiries/received").then((r) => setReceived(r.data));
    api.get("/enquiries/sent").then((r) => setSent(r.data));
    api.get("/certificates/mine").then((r) => setCerts(r.data));
    api.get("/points").then((r) => setPts(r.data));
  }
  useEffect(load, []);

  const active = listings.filter((a) => a.status === "active");
  const newEnq = received.filter((e) => e.status === "new").length;
  const issued = certs.filter((c) => c.status === "issued").length;
  const counts = { listings: listings.length, received: received.length, newEnq, sent: sent.length, certs: issued };
  const threshold = Number(t("gold.points_threshold", "100"));
  const points = pts?.points ?? user?.points ?? 0;

  async function setStatus(e: Enquiry, status: string) { await api.put(`/enquiries/${e.id}/status`, { status }); load(); }
  function copyReferral() { navigator.clipboard?.writeText(user?.referral_code || ""); setCopied(true); setTimeout(() => setCopied(false), 1500); }
  const shareUrl = `https://wa.me/?text=${encodeURIComponent(`Join DHENUHAAT (ICAR-NDRI) with my referral code ${user?.referral_code} — ${location.origin}/register?ref=${user?.referral_code}`)}`;

  const table = (rows: Enquiry[], asSeller: boolean) => (
    <table className="tbl hover">
      <thead><tr>
        <th>{asSeller ? T("Buyer name & district") : T("Seller / Farm")}</th><th>{T("Animal interested in")}</th><th>{T("Enquiry date")}</th><th>{T("Offer / question note")}</th><th>{T("Status")}</th>{asSeller && <th>{T("Action")}</th>}
      </tr></thead>
      <tbody>
        {rows.map((e) => (
          <tr key={e.id} className="enq-row">
            <td className="who"><b>{asSeller ? e.buyer_name : e.farm_name || e.seller_name}</b><span className="xs muted">{asSeller ? `${e.buyer_district || ""}${e.buyer_state ? ", " + e.buyer_state : ""}` : ""}</span>{asSeller && e.status !== "new" && e.buyer_phone && <div className="xs blue">{e.buyer_phone}</div>}</td>
            <td><Link to={`/animals/${e.animal_id}`} className="b">{pick(e, "animal_title")}</Link><div className="xs muted">{T("Tag: #")}{e.ear_tag}</div></td>
            <td className="xs">{fmtDate(e.created_at, { day: "2-digit", month: "short" })}, {new Date(e.created_at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</td>
            <td style={{ maxWidth: 280 }}>{e.offer_price ? <b className="green">{T("Offered")} {money(e.offer_price)} · </b> : null}<span className="muted">“{M(e.message)}”</span></td>
            <td><span className={`tag ${ENQ_STATUS[e.status]?.[1]}`}>{T(ENQ_STATUS[e.status]?.[0] || "")}</span></td>
            {asSeller && <td>
              <div className="row gap6 wrap">
                {e.status === "new" && <button className="btn btn-primary btn-xs" onClick={() => setStatus(e, "contacted")}>{T("Share Contact")}</button>}
                {e.status === "contacted" && <button className="btn btn-ghost btn-xs" onClick={() => setStatus(e, "answered")}>{T("Mark Answered")}</button>}
                {e.status !== "closed" && <button className="btn btn-line btn-xs" onClick={() => setStatus(e, "closed")}>{T("Close")}</button>}
              </div>
            </td>}
          </tr>
        ))}
        {!rows.length && <tr><td colSpan={6} className="muted tac">{T("No enquiries yet.")}</td></tr>}
      </tbody>
    </table>
  );

  return (
    <Page>
      <div className="crumb"><div className="container">
        <div className="path"><Link to="/">{T("Portal Home")}</Link><span className="sep">/</span><span>{T("Seller Workspace")}</span><span className="sep">/</span><b>{tab === "overview" ? T("Unified Dashboard") : tab === "received" ? T("Enquiries Received") : T("Enquiries Sent")}</b></div>
        <div className="status"><span className="chip-status"><span style={{ width: 8, height: 8, borderRadius: 4, background: "var(--blue)", display: "inline-block" }} />  {T("Live Sync: NDRI Karnal Central Registry")}</span><span>{T("Server Time:")} {new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })} IST</span></div>
      </div></div>
      <div className="container">
        <div className="ws">
          <Sidebar user={user} items={sellerNav(counts, user)} subtitle={`NDRI #${user?.reg_id || "—"}`}
            badge={<><span className={`tag ${user?.membership === "gold" ? "tag-gold" : "tag-grey"}`}>{(user?.membership || "free").toUpperCase()} TIER</span><span className="tag tag-blue">{user?.district}, {user?.state}</span></>} />

          <section className="col" style={{ gap: 18 }}>
            {/* Welcome banner */}
            <div className="welcome">
              <div>
                <div className="tags"><span className="tag tag-orange">{T("VERIFIED SELLER")}</span><span className="tag tag-white">{T("NDRI Farmer ID: #")}{user?.reg_id}</span></div>
                <h2>{T("Welcome back,")} {user?.name}</h2>
                <div className="sub">{user?.farm_name} · {user?.district}, {user?.state}  {T("· National Dairy Development Registry & Animal Inputs Portal")}</div>
              </div>
              <div className="r">
                <Link to="/seller/listings/new" className="btn btn-white"><Icon name="plus" />  {T("List New Animal")}</Link>
                {listings[0] && <span>{T("Last listing:")} {fmtDate(listings[0].created_at)}</span>}
              </div>
            </div>

            {tab === "overview" && (
              <>
                <div className="grid g3">
                  <StatCard label={T("Total Animal Listings")} value={listings.length} unit={T("Animals Recorded")} icon="list" tone=""
                    foot={<><span className="tag tag-green">{active.length} {T("Active")}</span><span className="tag tag-grey">{listings.length - active.length} {T("Expired")}</span><span className="tag tag-orange-light">{listings.filter((a) => a.in_deal).length} {T("In Deal")}</span></>}>
                    <Link to="/seller/listings" className="xs row between mt6" style={{ color: "var(--blue)" }}>{T("Manage Livestock Inventory")} <Icon name="arrow-right" size={12} /></Link>
                  </StatCard>
                  <StatCard label={T("Buyer Enquiries")} value={received.length} unit={newEnq ? `+${newEnq} ${T("New")}` : undefined} icon="message" tone="orange"
                    foot={<>{T("Avg. response:")} <b>{T("within 24 hrs")}</b></>}>
                    <Link to="/seller/enquiries" className="xs row between mt6" style={{ color: "var(--blue)" }}>{T("View Unread Messages")} <Icon name="arrow-right" size={12} /></Link>
                  </StatCard>
                  <StatCard label={T("Enquiries Sent")} value={sent.length} unit={T("to other sellers")} icon="send"
                    foot={<>{sent.filter((e) => e.status === "answered").length} {T("answered")}</>}>
                    <Link to="/seller/sent" className="xs row between mt6" style={{ color: "var(--blue)" }}>{T("View Sent Enquiries")} <Icon name="arrow-right" size={12} /></Link>
                  </StatCard>
                  <StatCard label={T("NDRI Breed Purity Certificates")} value={certs.length} unit={T("Filings")} icon="file-check" tone="green"
                    foot={<><span className="tag tag-green">{issued} {T("Issued")}</span><span className="tag tag-orange">{certs.filter((c) => ["submitted", "under_process"].includes(c.status)).length} {T("In Progress")}</span></>}>
                    <Link to="/certification" className="xs row between mt6" style={{ color: "var(--blue)" }}>{T("Download Signed PDF")} <Icon name="arrow-right" size={12} /></Link>
                  </StatCard>
                  <StatCard label={T("Membership Plan")} value={<span style={{ fontSize: 22 }}>{T(user?.membership === "gold" ? "NDRI Gold Plan" : "NDRI Free Plan")}</span>} icon="award" tone="orange"
                    foot={user?.membership === "gold" && user?.membership_expiry ? <>{T("Valid till")} <b>{fmtDate(user.membership_expiry)}</b> · {T("Express Deal included")}</> : <>{T("Gold = Express Animal Deal: ₹")}{t("gold.price", "100")} / {t("gold.period_days", "30")} {T("days")}</>}>
                    <div className="row between center mt6"><Link to="/subscription" className="btn btn-orange btn-xs">{user?.membership === "gold" ? T("Renew Plan") : T("Upgrade")}</Link><span className="xs muted">{threshold}  {T("pts = free Gold")}</span></div>
                  </StatCard>
                  <StatCard label={T("Reward Points")} value={points} unit={`/ ${threshold}`} icon="star" tone=""
                    foot={<div className="progress" style={{ width: "100%" }}><span style={{ width: `${Math.min(100, (points / threshold) * 100)}%` }} /></div>}>
                    <div className="xs muted mt6">{T("Referral +")}{t("referral.points", "25")}  {T("· New listing +")}{t("listing.points", "10")}</div>
                  </StatCard>
                </div>

                {/* Referral */}
                <div className="card pad row center wrap gap20">
                  <span className="ic-sq lg"><Icon name="gift" /></span>
                  <div className="flex1">
                    <b>{T("Share your referral code")}</b>
                    <div className="xs muted">{T("Each friend who registers with your code earns you")} <b>+{t("referral.points", "25")} {T("points")}</b>  {T("(one-time per referral). Reach")} {threshold}  {T("points for free Gold membership.")}</div>
                  </div>
                  <div className="referral"><code>{user?.referral_code}</code>
                    <button className="btn btn-ghost btn-sm" onClick={copyReferral}>{copied ? T("Copied ✓") : T("Copy")}</button>
                    <a className="btn btn-green btn-sm" href={shareUrl} target="_blank" rel="noreferrer"><Icon name="share" />  {T("Share")}</a>
                  </div>
                </div>

                {/* Recent enquiries */}
                <div className="card">
                  <div className="row between center pad wrap" style={{ paddingBottom: 8 }}>
                    <div><h3 className="mb0 row center gap8">{T("Recent Buyer Enquiries")} {newEnq > 0 && <span className="pill-count red">{newEnq}  {T("New")}</span>}</h3><div className="xs muted hi">{T("हाल के खरीदार पूछताछ व कोटेशन (Direct ICAR Seller Channel)")}</div></div>
                    <div className="row gap8"><div className="inp-ic"><Icon name="filter" /><input className="input" placeholder={T("Filter enquiries…")} value={filter} onChange={(e) => setFilter(e.target.value)} style={{ width: 200 }} /></div><Link to="/seller/enquiries" className="btn btn-line btn-sm">{T("View All")}</Link></div>
                  </div>
                  <div style={{ overflowX: "auto" }}>{table(received.filter((e) => !filter || JSON.stringify(e).toLowerCase().includes(filter.toLowerCase())).slice(0, 5), true)}</div>
                </div>

                {/* Showcases */}
                <div className="card pad">
                  <div className="row between center mb14"><div><h3 className="mb0">{T("Active Livestock Showcases")}</h3><div className="xs muted">{T("Published to the National Dairy Animals Catalog")}</div></div><Link to="/seller/listings" className="btn btn-link">{T("Manage All (")}{listings.length}  {T("Animals)")} <Icon name="arrow-right" /></Link></div>
                  <div className="showcase">{active.slice(0, 3).map((a) => <AnimalCard key={a.id} a={a} variant="home" />)}</div>
                  {!active.length && <div className="empty">{T("No active listings.")} <Link to="/seller/listings/new">{T("List your first animal")}</Link>.</div>}
                </div>
              </>
            )}

            {tab === "received" && (
              <div className="card">
                <div className="pad" style={{ paddingBottom: 8 }}><h3 className="mb0">{T("Enquiries Received")} <span className="pill-count">{received.length}</span></h3><div className="xs muted">{T("Share your contact to move an enquiry forward. Price and delivery are settled directly with the buyer.")}</div></div>
                <div style={{ overflowX: "auto" }}>{table(received, true)}</div>
              </div>
            )}
            {tab === "sent" && (
              <div className="card">
                <div className="pad" style={{ paddingBottom: 8 }}><h3 className="mb0">{T("Enquiries Sent")} <span className="pill-count">{sent.length}</span></h3></div>
                <div style={{ overflowX: "auto" }}>{table(sent, false)}</div>
              </div>
            )}
          </section>
        </div>
      </div>
    </Page>
  );
}
