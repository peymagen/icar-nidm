import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Page, Crumb, StatusChip, money, SectionHead } from "../components/Layout";
import Sidebar from "../components/Sidebar";
import Icon from "../components/Icon";
import { vendorNav } from "./VendorDashboard";
import { api } from "../api/client";
import { useAuth } from "../auth";
import { T } from "../content";
import { Product, Vendor } from "../types";

const CATS = [
  { key: "feed", label: "Animal Feed" },
  { key: "veterinary", label: "Veterinary Medicine / Supplements" },
  { key: "equipment", label: "Dairy Equipment" },
  { key: "other", label: "Others" },
];
const catLabel = (k: string) => CATS.find((c) => c.key === k)?.label || k;

const EMPTY: any = {
  id: 0, name: "", name_hi: "", category: "feed", price: 0, mrp: 0, unit: "", unit_hi: "",
  stock: 0, batch: "", image_url: "", description: "", supplier_url: "", payment_info: "",
};

/** Resize an image file to a <=800px JPEG data-URL. */
function readImage(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => { const c = document.createElement("canvas"); const s = Math.min(1, 800 / img.width); c.width = img.width * s; c.height = img.height * s; c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL("image/jpeg", 0.82)); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("img")); };
    img.src = url;
  });
}

// Module-scope field helper (stable identity → inputs keep focus).
const Txt = ({ f, set, k, label, type = "text", ph, step, span }: any) => (
  <div className="field" style={span ? { gridColumn: "1 / -1" } : undefined}><label className="fld">{label}</label>
    <input className="input" type={type} step={step} placeholder={ph ? T(ph) : undefined} value={f[k] ?? ""} onChange={(e) => set(k, type === "number" ? +e.target.value : e.target.value)} /></div>
);

export default function VendorProducts() {
  const { user, loading } = useAuth();
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [rows, setRows] = useState<Product[]>([]);
  const [f, setF] = useState<any>(EMPTY);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const reload = () => api.get("/products/mine").then((r) => setRows(r.data)).catch(() => setRows([]));
  useEffect(() => {
    if (!user) return;
    api.get("/vendors/me").then((r) => setVendor(r.data)).catch(() => setVendor(null));
    reload();
  }, [user]);

  if (loading) return <Page><div className="loading">{T("Loading…")}</div></Page>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "supplier" && user.role !== "admin") return <Navigate to="/dashboard" replace />;

  const active = vendor?.subscription_status === "active";
  const set = (k: string, v: any) => setF((s: any) => ({ ...s, [k]: v }));

  function startAdd() { setF({ ...EMPTY, category: vendor?.category || "feed" }); setEditing(true); setErr(""); }
  function startEdit(p: Product) { setF({ ...EMPTY, ...p }); setEditing(true); setErr(""); window.scrollTo({ top: 0, behavior: "smooth" }); }
  function cancel() { setEditing(false); setF(EMPTY); setErr(""); }

  async function onImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    try { set("image_url", await readImage(file)); } catch { setErr(T("Could not read that image.")); }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      if (f.id) await api.put(`/products/${f.id}`, f);
      else await api.post("/products", f);
      await reload(); cancel();
    } catch (e: any) {
      if (e?.response?.data?.subscription_required) setErr(T("Complete your subscription payment to publish products."));
      else setErr(e?.response?.data?.error || T("Could not save product"));
    } finally { setBusy(false); }
  }
  async function remove(p: Product) {
    if (!confirm(T("Remove this product from your store?"))) return;
    try { await api.delete(`/products/${p.id}`); await reload(); } catch { setErr(T("Could not remove product")); }
  }

  return (
    <Page>
      <Crumb items={[{ label: T("Vendor Workspace"), to: "/vendor" }, { label: T("My Products") }]} status={<StatusChip icon="box">{T("Catalogue")}</StatusChip>} />
      <div className="container">
        <div className="ws">
          <Sidebar user={user} items={vendorNav()} subtitle={vendor?.company_name || T("Vendor")} badge={<span className={`tag ${active ? "tag-green" : "tag-grey"}`}>{active ? T("Active") : T("Pending payment")}</span>} />
          <section className="col" style={{ gap: 18 }}>
            <div className="card pad row between center wrap gap20">
              <div>
                <h1 className="title-xl" style={{ fontSize: 28 }}>{T("My Products")} <span className="hi hi-annot" style={{ fontSize: 18, fontWeight: 600 }}>(मेरे उत्पाद)</span></h1>
                <p className="muted mb0">{rows.length} {T("products")} · {T("Orders are fulfilled and paid directly to you (COD or your UPI/QR).")}</p>
              </div>
              {!editing && <button className="btn btn-primary" onClick={startAdd}><Icon name="plus" /> {T("Add product")}</button>}
            </div>

            {!active && (
              <div className="note" style={{ background: "#fff6e9", borderColor: "#f0d9b5" }}>
                <Icon name="alert" /><div>{T("Your subscription is pending. You can draft products, but publishing needs an active subscription.")} <Link to="/vendor">{T("Complete payment →")}</Link></div>
              </div>
            )}

            {/* Add / edit form */}
            {editing && (
              <form onSubmit={save} className="card pad col" style={{ gap: 6 }}>
                <SectionHead title={f.id ? T("Edit product") : T("New product")} kicker={T("Shown to buyers in the Dairy Inputs store")} />
                <div className="grid g2">
                  <Txt f={f} set={set} k="name" label={T("Product name (English)")} ph="e.g. Bypass Fat Supplement (25 kg bag)" />
                  <Txt f={f} set={set} k="name_hi" label={T("Product name (हिन्दी)")} />
                  <div className="field"><label className="fld">{T("Category")}</label>
                    <select className="input" value={f.category} onChange={(e) => set("category", e.target.value)}>{CATS.map((c) => <option key={c.key} value={c.key}>{T(c.label)}</option>)}</select></div>
                  <Txt f={f} set={set} k="batch" label={T("Batch / SKU")} ph="e.g. BF-2026-07" />
                  <Txt f={f} set={set} k="price" label={T("Selling price (₹)")} type="number" />
                  <Txt f={f} set={set} k="mrp" label={T("MRP (₹, optional)")} type="number" />
                  <Txt f={f} set={set} k="unit" label={T("Unit / pack")} ph="e.g. 25 kg bag" />
                  <Txt f={f} set={set} k="stock" label={T("Stock (units)")} type="number" />
                  <Txt f={f} set={set} k="supplier_url" label={T("Payment / website link (optional)")} ph="https://…" />
                  <Txt f={f} set={set} k="payment_info" label={T("Payment instructions shown to buyers")} ph="UPI / COD details" />
                </div>
                <Txt f={f} set={set} k="description" label={T("Description")} span />
                <div className="field"><label className="fld">{T("Product image")}</label>
                  <div className="photo-box" style={{ minHeight: 120 }}>
                    {f.image_url ? <img src={f.image_url} alt="" style={{ maxHeight: 140, objectFit: "contain", borderRadius: 8 }} /> : <div className="muted xs tac"><Icon name="image" size={24} /><div>{T("Upload a product photo (JPG/PNG)")}</div></div>}
                    <input type="file" accept="image/*" onChange={onImage} className="mt10" />
                  </div></div>
                {err && <div className="note red"><Icon name="alert" /> {err}</div>}
                <div className="row gap8 mt10">
                  <button className="btn btn-primary btn-lg" disabled={busy}><Icon name="upload" /> {busy ? T("Saving…") : f.id ? T("Save changes") : T("Publish product")}</button>
                  <button type="button" className="btn btn-line" onClick={cancel}>{T("Cancel")}</button>
                </div>
              </form>
            )}

            {/* Catalogue table */}
            <div className="card">
              <div className="pad" style={{ paddingBottom: 8 }}><h3 className="mb0">{T("Catalogue")}</h3></div>
              {rows.length === 0 ? (
                <div className="pad muted tac" style={{ paddingTop: 0 }}>{T("No products yet. Click “Add product” to list your first item.")}</div>
              ) : (
                <table className="tbl">
                  <thead><tr><th>{T("Product")}</th><th>{T("Category")}</th><th className="tar">{T("Price")}</th><th className="tar">{T("Stock")}</th><th className="tar">{T("Actions")}</th></tr></thead>
                  <tbody>
                    {rows.map((p) => (
                      <tr key={p.id}>
                        <td><div className="row center gap10">
                          <img src={p.image_url || "/assets/img/feed.svg"} alt="" style={{ width: 40, height: 40, objectFit: "cover", borderRadius: 6, background: "#f3f7fa" }} />
                          <div><b>{p.name}</b>{p.batch && <div className="xs muted mono">{p.batch}</div>}</div>
                        </div></td>
                        <td>{T(catLabel(p.category))}</td>
                        <td className="tar">{money(p.price)}{p.mrp ? <div className="xs muted" style={{ textDecoration: "line-through" }}>{money(p.mrp)}</div> : null}</td>
                        <td className="tar">{p.stock > 0 ? p.stock : <span className="tag tag-grey">{T("Out")}</span>}</td>
                        <td className="tar"><div className="row gap6" style={{ justifyContent: "flex-end" }}>
                          <button className="btn btn-line btn-sm" onClick={() => startEdit(p)}><Icon name="edit" size={13} /> {T("Edit")}</button>
                          <button className="btn btn-ghost btn-sm" onClick={() => remove(p)}><Icon name="trash" size={13} /></button>
                        </div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        </div>
      </div>
    </Page>
  );
}
