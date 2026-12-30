import { useCallback, useEffect, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { Page, Crumb, StatusChip, money, fmtDate } from "../components/Layout";
import Icon from "../components/Icon";
import { api, ADMIN_PATH } from "../api/client";
import { useAuth } from "../auth";
import { useContent } from "../content";

/** Shape returned by GET /admin/users/:id/activity */
interface Activity {
  user: { id: number; role: string; name: string; email?: string; phone?: string; farm_name?: string; reg_id?: string; district?: string; state?: string; points?: number; membership?: string; created_at?: string };
  vendor: { id: number; company_name?: string; category?: string; plan?: string; plan_name?: string; status?: string; subscription_status?: string; subscription_expiry?: string } | null;
  animals: any[];
  products: any[];
  enquiriesSent: any[];
  enquiriesReceived: any[];
  ordersPlaced: any[];
  ordersReceived: any[];
}

type Key = "animals" | "products" | "enquiriesReceived" | "ordersReceived" | "ordersPlaced" | "enquiriesSent";

/**
 * Which activity blocks make sense for each role — a seller lists animals and may
 * only *buy* inputs; a supplier lists products and receives orders and never lists
 * animals; buyers/vets only purchase. A vendor (always a supplier account) is
 * covered by the supplier set. Admin falls back to everything.
 */
const ROLE_SECTIONS: Record<string, Key[]> = {
  buyer: ["ordersPlaced", "enquiriesSent"],
  vet: ["ordersPlaced", "enquiriesSent"],
  seller: ["animals", "enquiriesReceived", "ordersPlaced", "enquiriesSent"],
  supplier: ["products", "ordersReceived", "ordersPlaced", "enquiriesSent"],
  admin: ["animals", "products", "enquiriesReceived", "ordersReceived", "ordersPlaced", "enquiriesSent"],
};

const enqTone = (s: string) => (s === "closed" ? "tag-grey" : s === "answered" ? "tag-green" : s === "contacted" ? "tag-blue" : "tag-orange");
const ordTone = (s: string) => (s === "delivered" ? "tag-green" : s === "cancelled" ? "tag-red" : s === "placed" ? "tag-orange" : "tag-blue");
const aniTone = (s: string) => (s === "active" ? "tag-green" : s === "sold" ? "tag-blue" : s === "inactive" ? "tag-orange" : "tag-grey");
const ORDER_OPTS = ["placed", "confirmed", "dispatched", "delivered", "cancelled"];
const ENQ_OPTS = ["new", "contacted", "answered", "closed"];
const animalOpts = (cur: string) => { const o = ["active", "inactive", "sold"]; if (!o.includes(cur)) o.unshift(cur); return o; };

export default function AdminUserDetail() {
  const { id } = useParams();
  const { user, loading } = useAuth();
  const { T, pick, M } = useContent();
  const navigate = useNavigate();
  const [data, setData] = useState<Activity | null>(null);
  const [err, setErr] = useState("");
  const [saved, setSaved] = useState("");

  const load = useCallback(() => {
    api.get(`/admin/users/${id}/activity`).then((r) => setData(r.data)).catch(() => setErr("Could not load this user's activity."));
  }, [id]);
  useEffect(() => { if (user?.role === "admin") { setData(null); setErr(""); load(); } }, [load, user]);

  const flash = (m: string) => { setSaved(m); setTimeout(() => setSaved(""), 1600); };
  const after = (m: string) => { load(); flash(m); };
  const setAnimalStatus = async (aid: number, status: string) => { await api.put(`/admin/animals/${aid}/status`, { status }); after(T("Listing status updated")); };
  const setOrderStatus = async (oid: number, status: string) => { await api.put(`/admin/orders/${oid}/status`, { status }); after(T("Order status updated")); };
  const setEnquiryStatus = async (eid: number, status: string) => { await api.put(`/admin/enquiries/${eid}/status`, { status }); after(T("Enquiry status updated")); };
  const delAnimal = async (aid: number) => { if (confirm(T("Remove this listing? It will be archived (restorable) and hidden from the marketplace."))) await api.delete(`/admin/animals/${aid}`).then(() => after(T("Listing removed"))); };
  const delProduct = async (pid: number) => { if (confirm(T("Remove this product? It will be archived (restorable) and hidden from the store."))) await api.delete(`/admin/products/${pid}`).then(() => after(T("Product removed"))); };

  if (loading) return <Page><div className="loading">{T("Loading…")}</div></Page>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "admin") return <Page><div className="container sec"><div className="empty">{T("Admin access only.")}</div></div></Page>;

  const u = data?.user;
  const v = data?.vendor;
  const sections: Key[] = u ? (ROLE_SECTIONS[u.role] || ROLE_SECTIONS.buyer) : [];
  const show = (k: Key) => sections.includes(k);

  const Section = ({ icon, title, count, children }: { icon: string; title: string; count: number; children: React.ReactNode }) => (
    <div className="card pad">
      <div className="row center gap8 mb10"><Icon name={icon} size={16} /> <h3 className="mb0">{T(title)}</h3> <span className="pill-count">{count}</span></div>
      {count === 0 ? <div className="empty">{T("Nothing here yet.")}</div> : <div style={{ overflowX: "auto" }}>{children}</div>}
    </div>
  );

  return (
    <Page>
      <Crumb
        items={[{ label: "Admin Console", to: v ? `${ADMIN_PATH}?tab=vendors` : ADMIN_PATH }, { label: v ? (v.company_name || u?.name || "Vendor") : (u?.name || "User") }]}
        status={<StatusChip icon="lock">{T("Role: Administrator")}</StatusChip>}
      />
      <div className="container sec">
        <div className="row between center wrap gap10 mb14">
          <button className="btn btn-line" onClick={() => navigate(-1)}><Icon name="chevron-left" /> {T("Back to console")}</button>
          {saved && <span className="tag tag-green"><Icon name="check" /> {saved}</span>}
        </div>

        {err && <div className="empty">{T(err)}</div>}
        {!data && !err && <div className="loading">{T("Loading…")}</div>}

        {u && (
          <div className="col" style={{ gap: 18 }}>
            <div className="card pad">
              <div className="row center gap12 wrap">
                <span className="ic-sq" style={{ width: 44, height: 44, borderRadius: 10, background: "var(--blue-50)", color: "var(--blue)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Icon name={v ? "building" : "users"} size={22} /></span>
                <div className="flex1">
                  <h1 className="title-xl mb0" style={{ fontSize: 24 }}>{v?.company_name || u.name}</h1>
                  <div className="muted">{v ? u.name : u.farm_name || ""}{u.reg_id ? ` · ${u.reg_id}` : ""}</div>
                </div>
                <span className="tag tag-blue caps">{T(u.role)}</span>
              </div>
              <div className="udx-meta" style={{ marginTop: 12, borderTop: "1px solid var(--line)", paddingTop: 12 }}>
                {u.email && <span className="small"><Icon name="mail" size={12} /> {u.email}</span>}
                {u.phone && <span className="small"><Icon name="phone" size={12} /> {u.phone}</span>}
                {(u.district || u.state) && <span className="small"><Icon name="map-pin" size={12} /> {[u.district, u.state].filter(Boolean).map((x) => T(x as string)).join(", ")}</span>}
                <span className={`tag ${u.membership === "gold" ? "tag-gold" : "tag-grey"}`}>{T(u.membership || "silver")}</span>
                <span className="small">{u.points ?? 0} {T("points")}</span>
                {u.created_at && <span className="small muted">{T("Joined")} {fmtDate(u.created_at)}</span>}
              </div>
              {v && (
                <div className="udx-meta" style={{ marginTop: 4 }}>
                  {v.plan_name && <span className="small"><Icon name="award" size={12} /> {v.plan_name}</span>}
                  <span className={`tag ${v.status === "active" ? "tag-green" : "tag-red"}`}>{T(v.status || "")}</span>
                  <span className={`tag ${v.subscription_status === "active" ? "tag-green" : "tag-orange"}`}>{T("Subscription")}: {T(v.subscription_status || "")}</span>
                  {v.subscription_expiry && <span className="small muted">{T("till")} {fmtDate(v.subscription_expiry)}</span>}
                </div>
              )}
            </div>

            {show("animals") && (
              <Section icon="cow" title="Listed animals" count={data!.animals.length}>
                <table className="tbl hover"><thead><tr><th>{T("Listing")}</th><th className="tar">{T("Price")}</th><th className="tar">{T("Enquiries")}</th><th>{T("Status")}</th><th>{T("Listed")}</th><th className="tar">{T("Actions")}</th></tr></thead>
                  <tbody>{data!.animals.map((a) => (
                    <tr key={a.id}>
                      <td><a href={`/animals/${a.id}`} target="_blank" rel="noreferrer" className="link-btn"><b>{pick(a, "title")}</b></a>{a.in_deal ? <span className="tag tag-gold" style={{ marginLeft: 6 }}><Icon name="award" size={11} /> {T("Deal")}</span> : null}<div className="xs muted">{T(a.breed)} · {T(a.animal_type)}</div></td>
                      <td className="tar">{money(a.price)}</td>
                      <td className="tar">{a.enquiry_count ?? 0}</td>
                      <td><select className={`input tag-select ${aniTone(a.status)}`} value={a.status} onChange={(e) => setAnimalStatus(a.id, e.target.value)} style={{ padding: "4px 8px", width: 116 }}>{animalOpts(a.status).map((s) => <option key={s} value={s}>{T(s)}</option>)}</select></td>
                      <td className="small">{a.created_at ? fmtDate(a.created_at) : "—"}</td>
                      <td className="tar"><div className="row gap6" style={{ justifyContent: "flex-end" }}>
                        <a href={`/animals/${a.id}`} target="_blank" rel="noreferrer" className="btn btn-line btn-xs" title={T("View listing")}><Icon name="eye" /></a>
                        <button className="btn btn-danger btn-xs" onClick={() => delAnimal(a.id)} title={T("Remove listing")}><Icon name="trash" /></button>
                      </div></td>
                    </tr>))}</tbody></table>
              </Section>
            )}

            {show("products") && (
              <Section icon="box" title="Listed products" count={data!.products.length}>
                <table className="tbl hover"><thead><tr><th>{T("Product")}</th><th className="tar">{T("Price")}</th><th className="tar">{T("Stock")}</th><th>{T("Added")}</th><th className="tar">{T("Actions")}</th></tr></thead>
                  <tbody>{data!.products.map((p) => (
                    <tr key={p.id}>
                      <td><div className="row center gap8">{p.image_url ? <img src={p.image_url} alt="" style={{ width: 32, height: 32, objectFit: "cover", borderRadius: 6 }} /> : null}<div><a href={`/inputs/${p.id}`} target="_blank" rel="noreferrer" className="link-btn"><b>{pick(p, "name")}</b></a><div className="xs muted">{p.brand ? `${p.brand} · ` : ""}{T(p.category)}</div></div></div></td>
                      <td className="tar">{money(p.price)}</td>
                      <td className="tar">{p.stock ?? 0}{p.unit ? <span className="xs muted"> {p.unit}</span> : null}</td>
                      <td className="small">{p.created_at ? fmtDate(p.created_at) : "—"}</td>
                      <td className="tar"><button className="btn btn-danger btn-xs" onClick={() => delProduct(p.id)} title={T("Remove product")}><Icon name="trash" /></button></td>
                    </tr>))}</tbody></table>
              </Section>
            )}

            {show("ordersReceived") && (
              <Section icon="package" title="Orders received" count={data!.ordersReceived.length}>
                <table className="tbl hover"><thead><tr><th>{T("Order")}</th><th>{T("Buyer")}</th><th className="tar">{T("Items")}</th><th className="tar">{T("Total")}</th><th>{T("Status")}</th><th>{T("Placed")}</th></tr></thead>
                  <tbody>{data!.ordersReceived.map((o) => (
                    <tr key={o.id}>
                      <td><b>{o.order_no}</b></td>
                      <td className="small">{o.buyer_name || "—"}{o.buyer_phone && <div className="xs muted">{o.buyer_phone}</div>}</td>
                      <td className="tar">{o.item_count ?? 0}</td>
                      <td className="tar">{money(o.total)}</td>
                      <td><select className={`input tag-select ${ordTone(o.status)}`} value={o.status} onChange={(e) => setOrderStatus(o.id, e.target.value)} style={{ padding: "4px 8px", width: 124 }}>{ORDER_OPTS.map((s) => <option key={s} value={s}>{T(s)}</option>)}</select></td>
                      <td className="small">{fmtDate(o.created_at)}</td>
                    </tr>))}</tbody></table>
              </Section>
            )}

            {show("ordersPlaced") && (
              <Section icon="shopping-bag" title="Orders placed (purchases)" count={data!.ordersPlaced.length}>
                <table className="tbl hover"><thead><tr><th>{T("Order")}</th><th>{T("Supplier")}</th><th className="tar">{T("Items")}</th><th className="tar">{T("Total")}</th><th>{T("Status")}</th><th>{T("Placed")}</th></tr></thead>
                  <tbody>{data!.ordersPlaced.map((o) => (
                    <tr key={o.id}>
                      <td><b>{o.order_no}</b></td>
                      <td className="small">{o.supplier || "—"}</td>
                      <td className="tar">{o.item_count ?? 0}</td>
                      <td className="tar">{money(o.total)}</td>
                      <td><select className={`input tag-select ${ordTone(o.status)}`} value={o.status} onChange={(e) => setOrderStatus(o.id, e.target.value)} style={{ padding: "4px 8px", width: 124 }}>{ORDER_OPTS.map((s) => <option key={s} value={s}>{T(s)}</option>)}</select></td>
                      <td className="small">{fmtDate(o.created_at)}</td>
                    </tr>))}</tbody></table>
              </Section>
            )}

            {show("enquiriesReceived") && (
              <Section icon="message" title="Enquiries received" count={data!.enquiriesReceived.length}>
                <table className="tbl hover"><thead><tr><th>{T("Animal")}</th><th>{T("Buyer")}</th><th>{T("Message / Offer")}</th><th>{T("Status")}</th><th>{T("Date")}</th></tr></thead>
                  <tbody>{data!.enquiriesReceived.map((e) => (
                    <tr key={e.id}>
                      <td><b>{M(e.animal_title)}</b>{e.ear_tag && <div className="xs muted">#{e.ear_tag}</div>}</td>
                      <td className="small">{e.buyer_name || "—"}{e.buyer_phone && <div className="xs muted">{e.buyer_phone}</div>}</td>
                      <td className="small" style={{ maxWidth: 320 }}>{e.message || <span className="muted">—</span>}{e.offer_price ? <div className="xs b">{T("Offer")}: {money(e.offer_price)}</div> : null}</td>
                      <td><select className={`input tag-select ${enqTone(e.status)}`} value={e.status} onChange={(ev) => setEnquiryStatus(e.id, ev.target.value)} style={{ padding: "4px 8px", width: 116 }}>{ENQ_OPTS.map((s) => <option key={s} value={s}>{T(s)}</option>)}</select></td>
                      <td className="small">{fmtDate(e.created_at)}</td>
                    </tr>))}</tbody></table>
              </Section>
            )}

            {show("enquiriesSent") && (
              <Section icon="message" title="Enquiries sent" count={data!.enquiriesSent.length}>
                <table className="tbl hover"><thead><tr><th>{T("Animal")}</th><th>{T("Seller")}</th><th>{T("Message / Offer")}</th><th>{T("Status")}</th><th>{T("Date")}</th></tr></thead>
                  <tbody>{data!.enquiriesSent.map((e) => (
                    <tr key={e.id}>
                      <td><b>{M(e.animal_title)}</b>{e.ear_tag && <div className="xs muted">#{e.ear_tag}</div>}</td>
                      <td className="small">{e.seller_name || "—"}{e.farm_name && <div className="xs muted">{e.farm_name}</div>}</td>
                      <td className="small" style={{ maxWidth: 320 }}>{e.message || <span className="muted">—</span>}{e.offer_price ? <div className="xs b">{T("Offer")}: {money(e.offer_price)}</div> : null}</td>
                      <td><select className={`input tag-select ${enqTone(e.status)}`} value={e.status} onChange={(ev) => setEnquiryStatus(e.id, ev.target.value)} style={{ padding: "4px 8px", width: 116 }}>{ENQ_OPTS.map((s) => <option key={s} value={s}>{T(s)}</option>)}</select></td>
                      <td className="small">{fmtDate(e.created_at)}</td>
                    </tr>))}</tbody></table>
              </Section>
            )}
          </div>
        )}
      </div>
    </Page>
  );
}
