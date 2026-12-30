import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Page, Crumb, StatusChip, money, fmtDate } from "../components/Layout";
import Sidebar from "../components/Sidebar";
import Icon from "../components/Icon";
import { sellerNav } from "./SellerDashboard";
import { pay } from "../api/payments";
import { api } from "../api/client";
import { useAuth } from "../auth";
import { useContent, T } from "../content";

export default function Subscription() {
  const { user, loading, refresh } = useAuth();
  const { t, L, M } = useContent();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [pts, setPts] = useState<any>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => { if (user) api.get("/points").then((r) => setPts(r.data)).catch(() => null); }, [user]);

  if (loading) return <Page><div className="loading">{T("Loading…")}</div></Page>;
  if (!user) return <Navigate to="/login" replace />;

  const threshold = Number(t("gold.points_threshold", "100"));
  const points = pts?.points ?? user.points ?? 0;
  const goldPrice = t("gold.price", "100");
  const freeFeatures = t("plan.free.features", "List animals (enquiry only)|Apply for NDRI Breed Purity Certificates|Earn reward points on listings & referrals").split("|");
  const goldDays = t("gold.period_days", "30");
  const goldFeatures = t("plan.gold.features", "Express Animal Deal: add any of your active listings for top placement in search|Express Deal badge on those listings|Gold verified-seller badge|Dedicated NDRI Extension Desk support").split("|");

  async function buyGold() {
    setBusy(true); setErr("");
    try { if (await pay("gold")) await refresh(); }
    catch (e: any) { setErr(e?.response?.data?.error || T("Payment could not be started. Please try again.")); }
    finally { setBusy(false); }
  }
  const copy = () => { navigator.clipboard?.writeText(user.referral_code || ""); setCopied(true); setTimeout(() => setCopied(false), 1500); };
  const isSeller = user.role === "seller" || user.role === "admin";

  const body = (
    <section className="col" style={{ gap: 18 }}>
      {err && <div className="note red" role="alert"><Icon name="alert" /> {err}</div>}
      <div className="card pad row between start wrap gap20">
        <div>
          <div className="row center gap8 mb6"><span className="tag tag-solid caps">{T("Membership")}</span><span className={`tag ${user.membership === "gold" ? "tag-gold" : "tag-grey"}`}>{(user.membership || "free").toUpperCase()} TIER</span></div>
          <h1 className="title-xl" style={{ fontSize: 28 }}>{L("subscription")}</h1>
          <p className="muted mb0">{T("Current plan:")} <b>{user.membership === "gold" ? T("NDRI Gold") : T("Free")}</b>{user.membership_expiry ? <>  {T("· valid till")} <b>{fmtDate(user.membership_expiry)}</b></> : null}{T(". Reach")} {threshold}  {T("reward points to unlock Gold membership free of cost.")} {T("The points are redeemed (balance resets to 0) each time Gold is granted this way.")}</p>
        </div>
        <div className="card tint flat pad-sm" style={{ minWidth: 260 }}>
          <div className="xs caps b muted">{T("Reward Points")}</div>
          <div className="row between center"><b style={{ fontSize: 26, color: "var(--green)" }}>{points} <small className="muted" style={{ fontSize: 13, fontWeight: 500 }}>/ {threshold}</small></b></div>
          <div className="progress mt6"><span style={{ width: `${Math.min(100, (points / threshold) * 100)}%` }} /></div>
          <div className="xs muted mt6">{T("Referral +")}{t("referral.points", "25")}  {T("pts · New listing +")}{t("listing.points", "10")} pts</div>
        </div>
      </div>

      <div className="grid g2">
        <div className="plan">
          <h3>{T("Free")} <span className="tag tag-grey" style={{ marginLeft: 6 }}>{T("Default")}</span></h3>
          <div className="price">₹0</div>
          <ul>{freeFeatures.map((f) => <li key={f}>{f}</li>)}</ul>
          {user.membership !== "gold" && <span className="tag tag-blue"><Icon name="check" />  {T("Current plan")}</span>}
        </div>
        <div className="plan gold">
          <span className="rib tag tag-orange"><Icon name="star" />  {T("Recommended for sellers")}</span>
          <h3>{T("NDRI Gold")} <span className="tag tag-orange" style={{ marginLeft: 6 }}><Icon name="sparkle" /> {L("express_deal")}</span></h3>
          <div className="price">{money(goldPrice)} <small className="muted" style={{ fontSize: 13, fontWeight: 500 }}>/ {goldDays} {T("days")}</small></div>
          <ul>{goldFeatures.map((f) => <li key={f}>{f.replace("{price}", goldPrice)}</li>)}</ul>
          {user.membership === "gold"
            ? <span className="tag tag-gold"><Icon name="badge-check" />  {T("Active")}{user.membership_expiry ? ` ${T("till")} ${fmtDate(user.membership_expiry)}` : ""}</span>
            : <div className="row gap8 wrap"><button className="btn btn-orange" disabled={busy} onClick={buyGold}><Icon name="award" /> {busy ? T("Processing…") : T("Upgrade to Gold")}</button></div>}
          <div className="xs muted mt10">{T("NDRI Gold and the Express Animal Deal are one plan: while Gold is active, use “Add to Deal” on any listing to push it to the top of search results.")} <Link to="/seller/listings">{T("Manage listings")}</Link></div>
        </div>
      </div>

      <div className="card pad row center wrap gap20">
        <span className="ic-sq lg"><Icon name="gift" /></span>
        <div className="flex1"><b>{T("Refer & earn")}</b><div className="xs muted">{T("Share your referral code. You get +")}{t("referral.points", "25")}  {T("points for every friend who registers with it (one time per referral).")}</div></div>
        <div className="referral"><code>{user.referral_code}</code><button className="btn btn-ghost btn-sm" onClick={copy}>{copied ? T("Copied ✓") : T("Copy")}</button>
          <a className="btn btn-green btn-sm" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`Join DHENUHAAT (ICAR-NDRI) with my referral code ${user.referral_code}: ${location.origin}/register?ref=${user.referral_code}`)}`}><Icon name="share" />  {T("Share")}</a></div>
      </div>

      {pts?.ledger?.length > 0 && (
        <div className="card">
          <div className="pad" style={{ paddingBottom: 8 }}><h3 className="mb0">{T("Points History")}</h3></div>
          <table className="tbl"><thead><tr><th>{T("Date")}</th><th>{T("Activity")}</th><th className="tar">{T("Points")}</th></tr></thead>
            <tbody>{pts.ledger.map((h: any) => <tr key={h.id}><td className="xs">{fmtDate(h.created_at)}</td><td>{M(h.reason)}</td><td className={`tar b ${h.delta < 0 ? "red" : "green"}`}>{h.delta > 0 ? "+" : ""}{h.delta}</td></tr>)}</tbody></table>
        </div>
      )}
    </section>
  );

  return (
    <Page>
      <Crumb items={isSeller ? [{ label: T("Seller Workspace"), to: "/seller" }, { label: L("subscription") }] : [{ label: T("Buyer Portal"), to: "/buyer" }, { label: L("subscription") }]} status={<StatusChip icon="award">{T("Points & membership")}</StatusChip>} />
      <div className="container">
        {isSeller ? <div className="ws"><Sidebar user={user} items={sellerNav({}, user)} />{body}</div> : <div className="sec" style={{ maxWidth: 960, margin: "0 auto" }}>{body}</div>}
      </div>
    </Page>
  );
}
