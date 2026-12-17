import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Page, StatCard, money, fmtDate, animalFallback } from "../components/Layout";
import Sidebar, { NavItem } from "../components/Sidebar";
import AnimalCard from "../components/AnimalCard";
import ProductCard from "../components/ProductCard";
import Icon from "../components/Icon";
import { api } from "../api/client";
import { useAuth } from "../auth";
import { useContent, T } from "../content";
import { Animal, Enquiry, Order, Product } from "../types";

const ORDER_STEPS: Order["status"][] = ["placed", "confirmed", "dispatched", "delivered"];
const STEP_LABEL: Record<string, [string, string]> = { placed: ["Order Placed", "COD confirmed"], confirmed: ["Supplier Confirmed", "Batch verified"], dispatched: ["In Transit", "NDRI Extension Hub"], delivered: ["Delivered", "Pay on delivery"] };
const ENQ: Record<string, [string, string]> = { new: ["Awaiting seller", "tag-orange-light"], contacted: ["Contact shared", "tag-blue"], answered: ["Answered", "tag-green"], closed: ["Closed", "tag-grey"] };

const buyerNav = (c?: any): NavItem[] => [
  { to: "/buyer", label: T("Overview"), hi: "डैशबोर्ड", icon: "layout", end: true },
  { to: "/buyer/orders", label: T("My Orders"), hi: "मेरे ऑर्डर", icon: "package", pill: c?.active ? `${c.active} ${T("Active")}` : c?.orders, pillTone: "blue" },
  { to: "/buyer/enquiries", label: T("Livestock Enquiries"), hi: "पशु पूछताछ", icon: "message", pill: c?.enquiries ? `${c.enquiries} ${T("Deals")}` : undefined, pillTone: "orange" },
  { to: "/buyer/saved", label: T("Saved Dairy Animals"), hi: "सहेजे गए पशु", icon: "heart", pill: c?.saved },
  { to: "/help", label: T("NDRI Extension & Help Desk"), hi: "सहायता", icon: "headset" },
];

export default function BuyerDashboard({ tab = "overview" }: { tab?: "overview" | "orders" | "enquiries" | "saved" }) {
  const { user } = useAuth();
  const { t, pick, M } = useContent();
  const nav = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [sent, setSent] = useState<Enquiry[]>([]);
  const [saved, setSaved] = useState<Animal[]>([]);
  const [recs, setRecs] = useState<Product[]>([]);
  const [pts, setPts] = useState<any>(null);

  useEffect(() => {
    api.get("/orders/mine").then((r) => setOrders(r.data));
    api.get("/enquiries/sent").then((r) => setSent(r.data));
    api.get("/saved").then((r) => setSaved(r.data));
    api.get("/products", { params: { sort: "rating", limit: 3 } }).then((r) => setRecs(r.data.data));
    api.get("/points").then((r) => setPts(r.data));
  }, []);

  const spend = orders.reduce((s, o) => s + (o.total || 0), 0);
  const activeOrders = orders.filter((o) => !["delivered", "cancelled"].includes(o.status));
  const liveEnq = sent.filter((e) => e.status !== "closed");
  const latest = orders[0];
  const order = (p: Product, qty: number) => nav("/checkout", { state: { items: [{ product: p, qty }] } });
  const unsave = async (id: number) => { await api.delete(`/saved/${id}`); setSaved((s) => s.filter((a) => a.id !== id)); };

  const OrderCard = ({ o }: { o: Order }) => {
    const idx = o.status === "cancelled" ? -1 : ORDER_STEPS.indexOf(o.status);
    return (
      <div className="card pad">
        <div className="row between center wrap gap10">
          <div className="row center gap10"><span className="ic-sq solid"><Icon name="truck" /></span><div><b>{T("Order #")}{o.order_no}</b> <span className={`tag ${o.status === "cancelled" ? "tag-red" : o.status === "delivered" ? "tag-green" : "tag-blue"}`}>{o.status.toUpperCase()}</span><div className="xs muted">{T("Placed:")} {fmtDate(o.created_at)}{o.supplier ? <> · {T("Supplier:")} {o.supplier}</> : null} · {T(o.payment_method === "supplier" ? "Pay supplier directly" : "COD")} · {money(o.total)}</div></div></div>
          <button className="btn btn-line btn-sm" onClick={() => window.print()}><Icon name="download" />  {T("Download Invoice PDF")}</button>
        </div>
        <div className="grid g2 mt14" style={{ gap: 10 }}>
          {o.items.map((it) => <div key={it.id} className="card tint flat pad-sm small"><b>{it.name}</b><div className="xs muted">{T("Qty:")} {it.qty} × {money(it.price)}</div></div>)}
        </div>
        <div className="xs muted mt10">{T("Deliver to:")} {o.address} · {o.phone}{o.gps_lat ? ` · Geo-tag ${o.gps_lat}, ${o.gps_lon}` : ""}</div>
        <div className="xs caps b mt14 mb6">{T("Consignment Progress")}</div>
        <div className="row gap6" style={{ alignItems: "stretch" }}>
          {ORDER_STEPS.map((s, i) => (
            <div key={s} className="flex1 tac" style={{ position: "relative" }}>
              <div style={{ height: 3, background: i <= idx ? "var(--blue)" : "var(--line)", borderRadius: 2, marginBottom: 8 }} />
              <span className="ic-sq" style={{ width: 28, height: 28, margin: "0 auto 6px", background: i <= idx ? "var(--blue)" : "#e7edf2", color: i <= idx ? "#fff" : "var(--muted)" }}><Icon name={i < idx ? "check" : i === idx ? "truck" : "clock"} size={14} /></span>
              <div className="xs b">{T(STEP_LABEL[s][0])}</div><div className="xxs muted">{T(STEP_LABEL[s][1])}</div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const EnqCard = ({ e }: { e: Enquiry }) => (
    <div className="card pad row gap14 wrap">
      <Link to={`/animals/${e.animal_id}`} style={{ width: 180, flex: "none" }}><div className="ph" style={{ aspectRatio: "4/3", borderRadius: 8, overflow: "hidden", background: "var(--blue-100)", position: "relative" }}><img src={e.photo_url || animalFallback(e.animal_type)} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /><span className="tag tag-dark" style={{ position: "absolute", top: 6, left: 6 }}>{T("Tag #")}{e.ear_tag}</span></div></Link>
      <div className="flex1">
        <div className="row between start wrap gap8"><div><Link to={`/animals/${e.animal_id}`} className="b" style={{ fontSize: 16, color: "var(--ink)" }}>{pick(e, "animal_title")}</Link><div className="xs muted">{T("Seller:")} <b>{e.farm_name}</b> ({e.seller_name})</div></div><span className={`tag ${ENQ[e.status][1]}`}>{T(ENQ[e.status][0])}</span></div>
        <div className="row gap20 mt10 wrap">
          <div><div className="xs muted caps">{T("Listed Price")}</div><div className="price" style={{ fontSize: 18 }}>{money(e.price)}</div></div>
          {e.offer_price && <div><div className="xs muted caps">{T("Your Offer")}</div><div className="b">{money(e.offer_price)}</div></div>}
          <div><div className="xs muted caps">{T("Sent")}</div><div className="b">{fmtDate(e.created_at)}</div></div>
        </div>
        <div className="note mt10"><Icon name="message" /><div><b>{T("Your message:")}</b> {M(e.message)}<div className="xs muted mt6">{e.status === "new" ? T("The seller will respond directly by phone / message. No payment is collected on the portal.") : T("Seller has responded; settle price, inspection and delivery directly with the seller.")}</div></div></div>
      </div>
    </div>
  );

  return (
    <Page>
      <div className="crumb"><div className="container">
        <div className="path"><span className="hi">राष्ट्रीय डेयरी अनुसंधान संस्थान</span><span className="sep">|</span><b>{T("Buyer Portal")}</b></div>
        <div className="status"><span className="chip-status"><span style={{ width: 8, height: 8, borderRadius: 4, background: "var(--blue)", display: "inline-block" }} />  {T("ICAR-NDRI Verified Buyer Channel")}</span><span>{new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })} IST</span></div>
      </div></div>
      <div className="container">
        <div className="ws">
          <Sidebar user={user} items={buyerNav({ orders: orders.length, active: activeOrders.length, enquiries: liveEnq.length, saved: saved.length })}
            subtitle={`${T("Buyer ID:")} #${user?.reg_id || "—"} · ${user?.district}, ${user?.state}`} badge={<span className="tag tag-blue">{T("Registered Herd Owner")}</span>} />
          <section className="col" style={{ gap: 18 }}>
            <div className="welcome">
              <div>
                {latest && <div className="tags"><span className="tag tag-white"><Icon name="truck" /> {latest.status === "placed" ? T("ORDER PLACED") : latest.status.toUpperCase()}</span></div>}
                <h2>{T("Welcome back,")} {user?.name}!</h2>
                <div className="sub">{latest ? <>{T("Your recent input order")} <b><u>#{latest.order_no}</u></b> is {latest.status === "dispatched" ? T("in transit via NDRI Extension Hub") : latest.status}{T(". Expected delivery within 48 hours.")}</> : <>{T("Browse verified dairy animals and order NDRI-certified inputs with Cash on Delivery.")}</>}</div>
              </div>
              <div className="r">{latest ? <Link to="/buyer/orders" className="btn btn-orange"><Icon name="map-pin" />  {T("Track Order")}</Link> : <Link to="/inputs" className="btn btn-white">{T("Shop Inputs")}</Link>}</div>
            </div>

            {tab === "overview" && (
              <>
                <div className="grid g4">
                  <StatCard label={T("Total Orders")} value={orders.length} icon="package" foot={<>{money(spend)} {T("lifetime spend")}</>}><div className="foot"><span>{orders.filter((o) => o.status === "delivered").length}  {T("Completed")}</span><span>{activeOrders.length}  {T("Processing")}</span></div></StatCard>
                  <StatCard label={T("Active Livestock Enquiries")} value={liveEnq.length} unit={T("Deals")} icon="message" tone="orange" foot={<>{T("Direct seller discussion in progress")}</>} />
                  <StatCard label={T("Saved Dairy Animals")} value={saved.length} unit={T("Heads")} icon="heart" foot={<>{T("Shortlisted Sahiwal, Gir & Murrah")}</>}><Link to="/buyer/saved" className="xs blue mt6">{T("View All")}</Link></StatCard>
                  <StatCard label={T("Reward Points")} value={pts?.points ?? user?.points ?? 0} unit={T("Pts")} icon="star" foot={<>{T("Referral code")} <b className="mono">{user?.referral_code}</b></>} />
                </div>
                {latest && <OrderCard o={latest} />}
                <div>
                  <div className="row between center mb10"><div><h3 className="mb0 row center gap8">{T("Livestock Purchase Enquiries")} <span className="pill-count orange">{liveEnq.length}  {T("Live")}</span></h3><div className="xs muted">{T("Enquiry-only: price, inspection and delivery are settled directly with the seller.")}</div></div><Link to="/buyer/enquiries" className="btn btn-link">{T("View All")} <Icon name="arrow-right" /></Link></div>
                  <div className="col">{sent.slice(0, 2).map((e) => <EnqCard key={e.id} e={e} />)}{!sent.length && <div className="empty">{T("No enquiries yet.")} <Link to="/buy-animals">{T("Browse verified animals")}</Link>.</div>}</div>
                </div>
                {recs.length > 0 && (
                  <div className="card pad">
                    <div className="row between center mb14"><div><h3 className="mb0">{T("NDRI Certified Inputs for Your Herd")}</h3><div className="xs muted">{T("Top-rated feed, mineral and veterinary inputs · Cash on Delivery")}</div></div><Link to="/inputs" className="btn btn-link">{T("Store")} <Icon name="arrow-right" /></Link></div>
                    <div className="grid g3">{recs.map((p) => <ProductCard key={p.id} p={p} onOrder={order} />)}</div>
                  </div>
                )}
              </>
            )}
            {tab === "orders" && <><h3 className="mb0">{T("My Orders")} <span className="pill-count">{orders.length}</span></h3>{orders.map((o) => <OrderCard key={o.id} o={o} />)}{!orders.length && <div className="empty">{T("No orders yet.")} <Link to="/inputs">{T("Shop inputs")}</Link>.</div>}</>}
            {tab === "enquiries" && <><h3 className="mb0">{T("Livestock Enquiries")} <span className="pill-count">{sent.length}</span></h3>{sent.map((e) => <EnqCard key={e.id} e={e} />)}{!sent.length && <div className="empty">{T("No enquiries sent.")}</div>}</>}
            {tab === "saved" && <><h3 className="mb0">{T("Saved Dairy Animals")} <span className="pill-count">{saved.length}</span></h3>
              <div className="grid g3">{saved.map((a) => <div key={a.id} className="col" style={{ gap: 6 }}><AnimalCard a={a} variant="home" /><button className="btn btn-line btn-xs" onClick={() => unsave(a.id)}><Icon name="x" />  {T("Remove from saved")}</button></div>)}</div>
              {!saved.length && <div className="empty">{T("Nothing saved yet.")}</div>}</>}
            <div className="note"><Icon name="info" /><div><b>{t("detail.assurance_title")}</b><div className="xs mt6">{t("detail.assurance_text")}</div></div></div>
          </section>
        </div>
      </div>
    </Page>
  );
}
