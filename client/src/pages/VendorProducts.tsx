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
  stock: 0, batch: "", image_url: "", description: "", supplier_url: "", payment_info: "", photos: [] as string[],
};
const MAX_PHOTOS = 6;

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

  function startAdd() { setF({ ...EMPTY, category: vendor?.category || "feed", photos: [] }); setEditing(true); setErr(""); }
  function startEdit(p: Product) {
    setF({ ...EMPTY, ...p, photos: p.image_url ? [p.image_url] : [] }); setEditing(true); setErr(""); window.scrollTo({ top: 0, behavior: "smooth" });
    // Load the full gallery; fall back to the cover image already set above if none.
    api.get(`/products/${p.id}/media`).then((r) => {
      const urls = (r.data as { url: string }[]).map((m) => m.url).filter(Boolean);
      if (urls.length) setF((s: any) => ({ ...s, photos: urls }));
    }).catch(() => {});
  }
  function cancel() { setEditing(false); setF(EMPTY); setErr(""); }

  async function onImage(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []); e.target.value = ""; if (!files.length) return;
    try {
      const added: string[] = [];
      for (const file of files) added.push(await readImage(file));
      setF((s: any) => ({ ...s, photos: [...(s.photos || []), ...added].slice(0, MAX_PHOTOS) }));
    } catch { setErr(T("Could not read that image.")); }
  }
  const removePhoto = (i: number) => setF((s: any) => ({ ...s, photos: (s.photos || []).filter((_: string, j: number) => j !== i) }));
  const makeCover = (i: number) => setF((s: any) => { const p = [...(s.photos || [])]; const [m] = p.splice(i, 1); return { ...s, photos: [m, ...p] }; });

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      const photos: string[] = f.photos || [];
      const payload = { ...f, image_url: photos[0] || "", media: photos.map((url, i) => ({ url, sort_order: i })) };
      if (f.id) await api.put(`/products/${f.id}`, payload);
      else await api.post("/products", payload);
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
  async function toggleStatus(p: Product) {
    const next = p.status === "inactive" ? "active" : "inactive";
    try { await api.put(`/products/${p.id}/status`, { status: next }); await reload(); } catch { setErr(T("Could not update product")); }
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
              <div className="note orange">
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
                <div className="field"><label className="fld">{T("Product photos")} <span className="muted xs">({T("the first photo is the cover; up to")} {MAX_PHOTOS})</span></label>
                  {(f.photos?.length ?? 0) > 0 && (
                    <div className="row wrap gap10 mb10">
                      {f.photos.map((url: string, i: number) => (
                        <div key={i} className="prod-thumb">
                          <img src={url} alt={`${T("Photo")} ${i + 1}`} />
                          {i === 0 && <span className="prod-thumb-cover">{T("Cover")}</span>}
                          <div className="prod-thumb-acts">
                            {i !== 0 && <button type="button" title={T("Make cover")} onClick={() => makeCover(i)}><Icon name="star" size={13} /></button>}
                            <button type="button" title={T("Remove photo")} onClick={() => removePhoto(i)}><Icon name="x" size={13} /></button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="photo-box" style={{ minHeight: 90 }}>
                    <div className="muted xs tac"><Icon name="image" size={24} /><div>{(f.photos?.length ?? 0) >= MAX_PHOTOS ? T("Photo limit reached — remove one to add another") : T("Upload product photos (JPG/PNG) — you can select several")}</div></div>
                    <input type="file" accept="image/*" multiple disabled={(f.photos?.length ?? 0) >= MAX_PHOTOS} onChange={onImage} className="mt10" />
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
                  <thead><tr><th>{T("Product")}</th><th>{T("Category")}</th><th className="tar">{T("Price")}</th><th className="tar">{T("Stock")}</th><th>{T("Status")}</th><th className="tar">{T("Actions")}</th></tr></thead>
                  <tbody>
                    {rows.map((p) => {
                      const paused = p.status === "inactive";
                      return (
                      <tr key={p.id} style={paused ? { opacity: 0.6 } : undefined}>
                        <td><div className="row center gap10">
                          <img src={p.image_url || "/assets/img/feed.svg"} alt="" style={{ width: 40, height: 40, objectFit: "cover", borderRadius: 6, background: "#f3f7fa" }} />
                          <div><b>{p.name}</b>{p.batch && <div className="xs muted mono">{p.batch}</div>}</div>
                        </div></td>
                        <td>{T(catLabel(p.category))}</td>
                        <td className="tar">{money(p.price)}{p.mrp ? <div className="xs muted" style={{ textDecoration: "line-through" }}>{money(p.mrp)}</div> : null}</td>
                        <td className="tar">{p.stock > 0 ? p.stock : <span className="tag tag-grey">{T("Out")}</span>}</td>
                        <td><span className={`tag ${paused ? "tag-orange" : "tag-green"}`}>{paused ? T("Paused") : T("Live")}</span></td>
                        <td className="tar"><div className="row gap6" style={{ justifyContent: "flex-end" }}>
                          <button className="btn btn-line btn-sm" onClick={() => toggleStatus(p)} title={paused ? T("Show this product in the store") : T("Hide this product from the store")}><Icon name={paused ? "play" : "pause"} size={13} /> {paused ? T("Activate") : T("Pause")}</button>
                          <button className="btn btn-line btn-sm" onClick={() => startEdit(p)}><Icon name="edit" size={13} /> {T("Edit")}</button>
                          <button className="btn btn-ghost btn-sm" onClick={() => remove(p)}><Icon name="trash" size={13} /></button>
                        </div></td>
                      </tr>
                    );})}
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
