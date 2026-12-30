import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { Page, Crumb, StatusChip, money, fmtDate } from "../components/Layout";
import Sidebar from "../components/Sidebar";
import Icon from "../components/Icon";
import Lightbox from "../components/Lightbox";
import { vendorNav } from "./VendorDashboard";
import { api } from "../api/client";
import { useAuth } from "../auth";
import { T } from "../content";
import { Order } from "../types";

// Status the supplier can move an order to, in fulfilment order. "placed" is the buyer's starting state.
const FLOW: Order["status"][] = ["placed", "confirmed", "dispatched", "delivered"];
const NEXT: Partial<Record<Order["status"], Order["status"]>> = { placed: "confirmed", confirmed: "dispatched", dispatched: "delivered" };
const NEXT_LABEL: Record<string, string> = { confirmed: "Confirm order", dispatched: "Mark dispatched", delivered: "Mark delivered" };
const TONE: Record<string, string> = { placed: "tag-blue", confirmed: "tag-blue", dispatched: "tag-orange", delivered: "tag-green", cancelled: "tag-red" };

const photoUrl = (id: number) => `${api.defaults.baseURL || "/api"}/orders/${id}/photo`;

export default function VendorOrders() {
  const { user, loading } = useAuth();
  const [rows, setRows] = useState<Order[]>([]);
  const [busy, setBusy] = useState(0);
  const [err, setErr] = useState("");
  const [lb, setLb] = useState<string | null>(null);

  const reload = () => api.get("/orders/supplier").then((r) => setRows(r.data)).catch(() => setRows([]));
  useEffect(() => { if (user) reload(); }, [user]);

  if (loading) return <Page><div className="loading">{T("Loading…")}</div></Page>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "supplier" && user.role !== "admin") return <Navigate to="/dashboard" replace />;

  async function setStatus(o: Order, status: Order["status"]) {
    setBusy(o.id); setErr("");
    try { await api.patch(`/orders/${o.id}/status`, { status }); await reload(); }
    catch (e: any) { setErr(e?.response?.data?.error || T("Could not update the order")); }
    finally { setBusy(0); }
  }

  const pending = rows.filter((o) => !["delivered", "cancelled"].includes(o.status));

  return (
    <Page>
      <Crumb items={[{ label: T("Vendor Workspace"), to: "/vendor" }, { label: T("Orders") }]} status={<StatusChip icon="package">{T("Fulfilment")}</StatusChip>} />
      <div className="container">
        <div className="ws">
          <Sidebar user={user} items={vendorNav()} subtitle={T("Vendor")} />
          <section className="col" style={{ gap: 18 }}>
            <div className="card pad">
              <h1 className="title-xl" style={{ fontSize: 28 }}>{T("Orders")} <span className="hi hi-annot" style={{ fontSize: 18, fontWeight: 600 }}>(ऑर्डर)</span></h1>
              <p className="muted mb0">{rows.length} {T("orders")} · {pending.length} {T("awaiting action")} · {T("Buyers pay you directly (COD or your UPI/QR); the portal collects no money.")}</p>
            </div>

            {err && <div className="note red"><Icon name="alert" /> {err}</div>}

            {rows.length === 0 && (
              <div className="empty">{T("No orders yet. Orders placed on your products will appear here.")}</div>
            )}

            {rows.map((o) => {
              const idx = o.status === "cancelled" ? -1 : FLOW.indexOf(o.status);
              const next = NEXT[o.status];
              return (
                <div key={o.id} className="card pad">
                  <div className="row between center wrap gap10">
                    <div className="row center gap10">
                      <span className="ic-sq solid"><Icon name="package" /></span>
                      <div>
                        <b>{T("Order #")}{o.order_no}</b> <span className={`tag ${TONE[o.status] || "tag-grey"}`}>{o.status.toUpperCase()}</span>
                        <div className="xs muted">
                          {T("Placed:")} {fmtDate(o.created_at)} · {T(o.payment_method === "supplier" ? "Pay you directly" : "Cash on Delivery")} · {money(o.total)}
                        </div>
                      </div>
                    </div>
                    <div className="row gap6">
                      {next && (
                        <button className="btn btn-primary btn-sm" disabled={busy === o.id} onClick={() => setStatus(o, next)}>
                          <Icon name="check" size={13} /> {busy === o.id ? T("Saving…") : T(NEXT_LABEL[next])}
                        </button>
                      )}
                      {!["delivered", "cancelled"].includes(o.status) && (
                        <button className="btn btn-ghost btn-sm" disabled={busy === o.id}
                          onClick={() => { if (confirm(T("Cancel this order?"))) setStatus(o, "cancelled"); }}>
                          <Icon name="x" size={13} /> {T("Cancel")}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Line items */}
                  <div className="grid g2 mt14" style={{ gap: 10 }}>
                    {o.items.map((it) => (
                      <div key={it.id} className="card tint flat pad-sm small"><b>{it.name}</b>
                        <div className="xs muted">{T("Qty:")} {it.qty} × {money(it.price)} = <b>{money(it.qty * it.price)}</b></div>
                      </div>
                    ))}
                  </div>

                  {/* Totals */}
                  <div className="xs muted mt10">
                    {T("Subtotal")} {money(o.subtotal)} · {T("GST")} {money(o.gst)} · {T("Delivery")} {money(o.delivery_fee)} · <b>{T("Total")} {money(o.total)}</b>
                  </div>

                  {/* Delivery details */}
                  <div className="note mt10">
                    <Icon name="map-pin" />
                    <div>
                      <b>{T("Deliver to:")}</b> {o.buyer_name ? <>{o.buyer_name} · </> : null}{o.address || T("—")}{o.phone ? <> · {o.phone}</> : null}
                      {o.gps_lat ? (
                        <div className="xs mt6">
                          <a href={`https://www.google.com/maps?q=${o.gps_lat},${o.gps_lon}`} target="_blank" rel="noopener noreferrer" className="blue">
                            <Icon name="map-pin" size={12} /> {T("Open delivery location")} ({o.gps_lat}, {o.gps_lon})
                          </a>
                          {o.has_photo ? <> · <button type="button" className="btn btn-link btn-xs" onClick={() => setLb(photoUrl(o.id))}><Icon name="image" size={12} /> {T("View GPS live photo")}</button></> : null}
                        </div>
                      ) : o.has_photo ? (
                        <div className="xs mt6"><button type="button" className="btn btn-link btn-xs" onClick={() => setLb(photoUrl(o.id))}><Icon name="image" size={12} /> {T("View GPS live photo")}</button></div>
                      ) : null}
                    </div>
                  </div>

                  {/* Fulfilment progress */}
                  {o.status !== "cancelled" && (
                    <>
                      <div className="xs caps b mt14 mb6">{T("Fulfilment Progress")}</div>
                      <div className="row gap6" style={{ alignItems: "stretch" }}>
                        {FLOW.map((s, i) => (
                          <div key={s} className="flex1 tac">
                            <div style={{ height: 3, background: i <= idx ? "var(--blue)" : "var(--line)", borderRadius: 2, marginBottom: 8 }} />
                            <span className="ic-sq" style={{ width: 28, height: 28, margin: "0 auto 6px", background: i <= idx ? "var(--blue)" : "#e7edf2", color: i <= idx ? "#fff" : "var(--muted)" }}>
                              <Icon name={i < idx ? "check" : i === idx ? "truck" : "clock"} size={14} />
                            </span>
                            <div className="xs b">{T(s.charAt(0).toUpperCase() + s.slice(1))}</div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </section>
        </div>
      </div>
      {lb && <Lightbox items={[{ url: lb, label: "GPS live photo" }]} index={0} onClose={() => setLb(null)} onIndex={() => {}} />}
    </Page>
  );
}
