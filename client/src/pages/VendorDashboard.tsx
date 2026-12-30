import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Page, Crumb, StatusChip, money, fmtDate, SectionHead } from "../components/Layout";
import Sidebar, { NavItem } from "../components/Sidebar";
import Icon from "../components/Icon";
import { api } from "../api/client";
import { pay } from "../api/payments";
import { useAuth } from "../auth";
import { useContent, T } from "../content";
import { Vendor, Order } from "../types";

const CAT_LABEL: Record<string, string> = {
  feed: "Animal Feed", veterinary: "Veterinary Medicine / Supplements", equipment: "Dairy Equipment", other: "Others",
};

export const vendorNav = (): NavItem[] => [
  { to: "/vendor", label: "Dashboard", icon: "home", end: true },
  { to: "/vendor/orders", label: "Orders", icon: "package" },
  { to: "/vendor/products", label: "My Products", icon: "box" },
  { to: "/inputs", label: "View Store", icon: "store" },
];

export default function VendorDashboard() {
  const { user, loading, refresh } = useAuth();
  const [v, setV] = useState<Vendor | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!user) return;
    api.get("/vendors/me").then((r) => setV(r.data)).catch(() => setV(null));
    api.get("/orders/supplier").then((r) => setOrders(r.data)).catch(() => setOrders([]));
  }, [user]);

  if (loading) return <Page><div className="loading">{T("Loading…")}</div></Page>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "supplier" && user.role !== "admin") return <Navigate to="/dashboard" replace />;

  async function payNow() {
    setBusy(true); setErr("");
    try { if (await pay("vendor_subscription")) { await refresh(); api.get("/vendors/me").then((r) => setV(r.data)); } }
    catch (e: any) { setErr(e?.response?.data?.error || T("Payment failed")); } finally { setBusy(false); }
  }

  const active = v?.subscription_status === "active";
  const maskedAcc = v?.account_number ? `•••• ${v.account_number.slice(-4)}` : "—";
  const pendingOrders = orders.filter((o) => !["delivered", "cancelled"].includes(o.status));

  return (
    <Page>
      <Crumb items={[{ label: T("Vendor Workspace") }]} status={<StatusChip icon="building">{T("Supplier Portal")}</StatusChip>} />
      <div className="container">
        <div className="ws">
          <Sidebar user={user} items={vendorNav()} subtitle={v?.company_name || T("Vendor")} badge={<span className={`tag ${active ? "tag-green" : "tag-grey"}`}>{active ? T("Active") : T("Pending payment")}</span>} />
          <section className="col" style={{ gap: 18 }}>
            {/* Header + subscription state */}
            <div className="card pad row between start wrap gap20">
              <div>
                <div className="row center gap8 mb6"><span className="tag tag-solid caps">{T("Vendor")}</span>{v && <span className="tag tag-blue">{T(CAT_LABEL[v.category] || v.category)}</span>}</div>
                <h1 className="title-xl" style={{ fontSize: 28 }}>{v?.company_name || user.name}</h1>
                <p className="muted mb0">
                  {active
                    ? <>{T("Subscription active")}{v?.subscription_expiry ? <> {T("· valid till")} <b>{fmtDate(v.subscription_expiry)}</b></> : null} {v?.plan_name ? <>  — <b>{v.plan_name}</b></> : null}</>
                    : T("Your subscription payment is pending. Complete it to go live.")}
                </p>
              </div>
              {!active && (
                <button className="btn btn-orange btn-lg" disabled={busy} onClick={payNow}>
                  <Icon name="award" /> {busy ? T("Processing…") : <>{T("Pay")} {v?.plan_price ? money(v.plan_price) : ""} {T("subscription")}</>}
                </button>
              )}
            </div>
            {err && <div className="note red"><Icon name="alert" /> {err}</div>}

            {/* Incoming orders */}
            <div className="card pad">
              <SectionHead title={T("Incoming Orders")} kicker={T("Orders placed on your products — you fulfil and collect payment directly")}
                right={<span className={`tag ${pendingOrders.length ? "tag-orange" : "tag-grey"}`}>{pendingOrders.length} {T("awaiting action")}</span>} />
              {orders.length === 0 ? (
                <div className="note"><Icon name="info" /><div>{T("No orders yet. When a buyer orders your products, it will appear here and you'll be notified by email/SMS.")}</div></div>
              ) : (
                <div className="col" style={{ gap: 8 }}>
                  {orders.slice(0, 3).map((o) => (
                    <div key={o.id} className="row between center wrap gap8 card tint flat pad-sm">
                      <div className="small"><b>{T("Order #")}{o.order_no}</b> <span className={`tag ${o.status === "delivered" ? "tag-green" : o.status === "cancelled" ? "tag-red" : "tag-blue"}`}>{o.status.toUpperCase()}</span>
                        <div className="xs muted">{fmtDate(o.created_at)} · {o.items.length} {T("items")} · {money(o.total)} · {T(o.payment_method === "supplier" ? "Pay you directly" : "COD")}</div></div>
                    </div>
                  ))}
                </div>
              )}
              <div className="row gap8 mt14 wrap">
                <Link to="/vendor/orders" className="btn btn-primary"><Icon name="package" /> {T("Manage orders")}{pendingOrders.length ? ` (${pendingOrders.length})` : ""}</Link>
              </div>
            </div>

            {/* Manage products */}
            <div className="card pad" id="products">
              <SectionHead title={T("Manage Your Products")} kicker={T("Feed, veterinary supplies & equipment you sell")} right={<span className={`tag ${active ? "tag-green" : "tag-grey"}`}>{active ? T("Store live") : T("Locked until payment")}</span>} />
              <div className="note">
                <Icon name="info" />
                <div>{active
                  ? T("Your store is live. Add and manage your feed, veterinary supplies and equipment. Orders placed on the portal are fulfilled and paid directly to you (COD or your UPI/QR).")
                  : T("Complete your subscription payment above to unlock product publishing.")}</div>
              </div>
              <div className="row gap8 mt14 wrap">
                <Link to="/vendor/products" className="btn btn-primary"><Icon name="box" /> {T("Manage products")}</Link>
                <Link to="/inputs" className="btn btn-line"><Icon name="store" /> {T("View Inputs Store")}</Link>
              </div>
            </div>

            {/* Profile + KYC (masked) */}
            <div className="card pad">
              <SectionHead title={T("Business Profile")} kicker={T("As submitted during registration")} />
              <div className="feat">
                {[
                  ["Director / Manager", v?.director_name],
                  ["Phone", v?.director_phone],
                  ["Email", v?.director_email],
                  ["GSTIN", v?.gstin],
                  ["PAN", v?.pan_last4 ? `•••••• ${v.pan_last4}` : undefined],
                  ["Aadhaar", v?.aadhaar_last4 ? `•••• •••• ${v.aadhaar_last4}` : undefined],
                  ["Address", [v?.company_address, v?.company_pincode].filter(Boolean).join(" · ")],
                  ["Query contact", [v?.support_phone, v?.support_email].filter(Boolean).join(" · ")],
                ].filter(([, val]) => val).map(([k, val]) => (
                  <div key={k as string} className="f"><div className="k">{T(k as string)}</div><div className="v">{val as string}</div></div>
                ))}
              </div>
              {v?.company_brief && <p className="muted mt14 mb0" style={{ fontSize: 13.5 }}>{v.company_brief}</p>}
            </div>

            {/* Payout details (shown to buyers) */}
            <div className="card pad">
              <SectionHead title={T("Payment Details")} kicker={T("Shown to buyers at checkout — they pay you directly")} />
              <div className="feat">
                {[
                  ["Bank", v?.bank_name],
                  ["Account holder", v?.account_holder],
                  ["Account number", v?.account_number ? maskedAcc : undefined],
                  ["IFSC", v?.ifsc],
                  ["UPI", v?.upi],
                ].filter(([, val]) => val).map(([k, val]) => (
                  <div key={k as string} className="f"><div className="k">{T(k as string)}</div><div className="v">{val as string}</div></div>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>
    </Page>
  );
}
