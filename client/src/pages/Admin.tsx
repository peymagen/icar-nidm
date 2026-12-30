import { useEffect, useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { Page, Crumb, StatusChip, StatCard, money, fmtDate } from "../components/Layout";
import Icon from "../components/Icon";
import { api, ADMIN_PATH } from "../api/client";
import { useAuth } from "../auth";
import { useContent, T, mtConfigured } from "../content";
import { Certificate, Faq, KmsResource, ResearchCentre, StaticPageRow, Order, Enquiry, Animal, Product } from "../types";
import { STATUS_LABEL, statusTone } from "./Certificates";

type Tab = "users" | "vendors" | "animals" | "products" | "certs" | "orders" | "enquiries" | "updates" | "content" | "i18n" | "centres" | "kms" | "faqs" | "pages" | "archive";
interface ArchivedRow { table: string; id: number; label: string; sub: string | null; archived_at: string; archived_by_name: string | null }
interface JobInfo { last: { at: string; ms: number; expired: number; purged: Record<string, number>; trigger: string } | null; interval_minutes: number; retention_years: number }
const PAGE_SLUGS = ["about", "about-ndri", "director-message", "help", "privacy", "terms", "copyright", "hyperlinking", "accessibility", "disclaimer"];

export default function Admin() {
  const { user, loading } = useAuth();
  const { reload, pick, lang, M } = useContent();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const viewUser = (id: number) => navigate(`${ADMIN_PATH}/users/${id}`);
  const TABS: Tab[] = ["users", "vendors", "animals", "products", "certs", "orders", "enquiries", "updates", "content", "i18n", "centres", "kms", "faqs", "pages", "archive"];
  const tab: Tab = TABS.includes(params.get("tab") as Tab) ? (params.get("tab") as Tab) : "users";
  const setTab = (v: Tab) => setParams(v === "users" ? {} : { tab: v }, { replace: true });
  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  const [certs, setCerts] = useState<Certificate[]>([]);
  const [grades, setGrades] = useState<Record<number, number>>({});
  const [orders, setOrders] = useState<(Order & { buyer_name?: string; item_count?: number })[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [products, setProducts] = useState<(Product & { supplier_name?: string; farm_name?: string; company_name?: string; vendor_status?: string; subscription_status?: string })[]>([]);
  const [updates, setUpdates] = useState<any[]>([]);
  const [nu, setNu] = useState({ text: "", text_hi: "", posted_on: "" });
  const [content, setContent] = useState<Record<string, { v: string; v_hi?: string }>>({});
  const [cq, setCq] = useState("");
  const [dirty, setDirty] = useState<Record<string, { v: string; v_hi: string }>>({});
  const [centres, setCentres] = useState<ResearchCentre[]>([]);
  const [nc, setNc] = useState({ title: "", title_hi: "", image_url: "", link: "" });
  const [kmsRes, setKmsRes] = useState<KmsResource[]>([]);
  const emptyKms = { kind: "blog", slug: "", title: "", title_hi: "", description: "", description_hi: "", body: "", image_url: "", url: "", published_on: "" };
  const [nk, setNk] = useState<Record<string, string>>(emptyKms);
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [nf, setNf] = useState({ question: "", question_hi: "", answer: "", answer_hi: "" });
  const [tr, setTr] = useState<Record<string, string>>({});
  const [tq, setTq] = useState("");
  const [tOnly, setTOnly] = useState(false);
  const [tDirty, setTDirty] = useState<Record<string, string>>({});
  const [nt, setNt] = useState({ en: "", hi: "" });
  const [pageSlug, setPageSlug] = useState("about");
  const [page, setPage] = useState<StaticPageRow | null>(null);
  const [saved, setSaved] = useState("");
  const [archive, setArchive] = useState<{ items: ArchivedRow[]; types: Record<string, string>; retention_years: number }>({ items: [], types: {}, retention_years: 10 });
  const [jobs, setJobs] = useState<JobInfo | null>(null);
  const [jobBusy, setJobBusy] = useState(false);

  function loadAll() {
    api.get("/admin/stats").then((r) => setStats(r.data));
    api.get("/admin/users").then((r) => setUsers(r.data));
    api.get("/admin/vendors").then((r) => setVendors(r.data));
    api.get("/admin/certificates").then((r) => setCerts(r.data));
    api.get("/admin/orders").then((r) => setOrders(r.data));
    api.get("/admin/enquiries").then((r) => setEnquiries(r.data));
    api.get("/admin/animals").then((r) => setAnimals(r.data));
    api.get("/admin/products").then((r) => setProducts(r.data));
    api.get("/updates").then((r) => setUpdates(r.data));
    api.get("/admin/content").then((r) => setContent(r.data));
    api.get("/research-centres").then((r) => setCentres(r.data));
    api.get("/kms").then((r) => setKmsRes(r.data));
    api.get("/faqs").then((r) => setFaqs(r.data));
    api.get("/translations").then((r) => setTr(r.data));
    api.get("/admin/archive").then((r) => setArchive(r.data));
    api.get("/admin/jobs").then((r) => setJobs(r.data));
  }
  const restore = async (row: ArchivedRow) => { await api.post(`/admin/archive/${row.table}/${row.id}/restore`); loadAll(); reload(); flash(T("Record restored")); };
  const runJobs = async () => { setJobBusy(true); try { await api.post("/admin/jobs/run"); loadAll(); flash(T("Maintenance run complete")); } finally { setJobBusy(false); } };
  useEffect(() => { if (user?.role === "admin") loadAll(); }, [user]);
  useEffect(() => { if (user?.role === "admin") api.get(`/pages/${pageSlug}`).then((r) => setPage(r.data)).catch(() => setPage({ slug: pageSlug, title: "", body: "" })); }, [pageSlug, user]);

  if (loading) return <Page><div className="loading">{T("Loading…")}</div></Page>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "admin") return <Page><div className="container sec"><div className="empty">{T("Admin access only.")}</div></div></Page>;

  const flash = (m: string) => { setSaved(m); setTimeout(() => setSaved(""), 1800); };
  const setRole = async (id: number, role: string) => { await api.put(`/admin/users/${id}/role`, { role }); loadAll(); };
  const delUser = async (id: number) => { if (confirm(T("Delete this user?"))) { await api.delete(`/admin/users/${id}`); loadAll(); } };
  const setVendorStatus = async (id: number, status: string) => { await api.put(`/admin/vendors/${id}/status`, { status }); loadAll(); flash(status === "suspended" ? T("Vendor suspended") : T("Vendor re-activated")); };
  const delVendor = async (id: number) => { if (confirm(T("Remove this vendor? Their store and supplier account will be deactivated and archived."))) { await api.delete(`/admin/vendors/${id}`); loadAll(); } };
  const advance = async (id: number, status: string, grade?: number) => { await api.put(`/certificates/${id}/status`, { status, grade }); loadAll(); flash(status === "issued" ? T("Certificate issued") : status === "rejected" ? T("Application rejected") : T("Status updated")); };
  const setOrderStatus = async (id: number, status: string) => { await api.put(`/admin/orders/${id}/status`, { status }); loadAll(); flash(T("Order status updated")); };
  const setEnquiryStatus = async (id: number, status: string) => { await api.put(`/admin/enquiries/${id}/status`, { status }); loadAll(); flash(T("Enquiry status updated")); };
  const setAnimalStatus = async (id: number, status: string) => { await api.put(`/admin/animals/${id}/status`, { status }); loadAll(); flash(T("Listing status updated")); };
  const delAnimal = async (id: number) => { if (confirm(T("Remove this listing? It will be archived (restorable) and hidden from the marketplace."))) { await api.delete(`/admin/animals/${id}`); loadAll(); } };
  const delProduct = async (id: number) => { if (confirm(T("Remove this product? It will be archived (restorable) and hidden from the store."))) { await api.delete(`/admin/products/${id}`); loadAll(); } };
  const setProductStatus = async (id: number, status: string) => { await api.put(`/admin/products/${id}/status`, { status }); loadAll(); flash(T("Product status updated")); };
  const addUpdate = async (e: React.FormEvent) => { e.preventDefault(); await api.post("/admin/updates", nu); setNu({ text: "", text_hi: "", posted_on: "" }); loadAll(); };
  const delUpdate = async (id: number) => { await api.delete(`/admin/updates/${id}`); loadAll(); };
  const saveContent = async (k: string) => { const d = dirty[k]; if (!d) return; await api.put(`/admin/content/${encodeURIComponent(k)}`, d); setDirty((s) => { const n = { ...s }; delete n[k]; return n; }); loadAll(); reload(); flash(`${T("Saved")} ${k}`); };
  const saveAllContent = async () => { for (const k of Object.keys(dirty)) await api.put(`/admin/content/${encodeURIComponent(k)}`, dirty[k]); setDirty({}); loadAll(); reload(); flash(T("All content saved")); };
  const addCentre = async (e: React.FormEvent) => { e.preventDefault(); await api.post("/admin/research-centres", nc); setNc({ title: "", title_hi: "", image_url: "", link: "" }); loadAll(); };
  const delCentre = async (id: number) => { if (confirm(T("Remove this tile?"))) { await api.delete(`/admin/research-centres/${id}`); loadAll(); } };
  const addKms = async (e: React.FormEvent) => { e.preventDefault(); await api.post("/admin/kms", nk); setNk(emptyKms); loadAll(); reload(); };
  const delKms = async (id: number) => { if (confirm(T("Remove this resource?"))) { await api.delete(`/admin/kms/${id}`); loadAll(); } };
  const addFaq = async (e: React.FormEvent) => { e.preventDefault(); await api.post("/admin/faqs", nf); setNf({ question: "", question_hi: "", answer: "", answer_hi: "" }); loadAll(); };
  const delFaq = async (id: number) => { if (confirm(T("Delete this FAQ?"))) { await api.delete(`/admin/faqs/${id}`); loadAll(); } };
  const saveTranslations = async () => {
    const items = Object.entries(tDirty).map(([en, hi]) => ({ en, hi }));
    if (!items.length) return;
    await api.put("/admin/translations", { items }); setTDirty({}); loadAll(); reload(); flash(T("Translations saved"));
  };
  const addTranslation = async (e: React.FormEvent) => {
    e.preventDefault(); if (!nt.en.trim()) return;
    await api.put("/admin/translations", { items: [{ en: nt.en.trim(), hi: nt.hi }] }); setNt({ en: "", hi: "" }); loadAll(); reload(); flash(T("Translation added"));
  };
  const [mtBusy, setMtBusy] = useState("");
  const [mtMsg, setMtMsg] = useState("");
  const autoTranslate = async () => {
    setMtBusy("dict"); setMtMsg("");
    try { const r = await api.post("/admin/translations/auto"); setMtMsg(`${T("Filled")} ${r.data.filled} · ${T("Remaining")} ${r.data.remaining}`); loadAll(); reload(); }
    catch (e: any) { setMtMsg(e?.response?.data?.error || T("Bhashini request failed")); }
    setMtBusy("");
  };
  const backfillCms = async () => {
    setMtBusy("cms"); setMtMsg("");
    try { const r = await api.post("/admin/i18n/backfill"); const f = r.data.filled || {}; const n = Object.values(f).reduce((a: number, b: any) => a + Number(b), 0); setMtMsg(`${T("Filled")} ${n}: ${Object.entries(f).map(([k, v]) => `${k} ${v}`).join(", ") || "—"}`); loadAll(); reload(); }
    catch (e: any) { setMtMsg(e?.response?.data?.error || T("Bhashini request failed")); }
    setMtBusy("");
  };
  const delTranslation = async (en: string) => {
    if (!confirm(T("Delete this translation? The English text will be shown in Hindi mode."))) return;
    await api.delete("/admin/translations", { data: { en } }); loadAll(); reload();
  };
  const trKeys = Object.keys(tr).filter((en) => (!tOnly || !tr[en]) && (!tq || en.toLowerCase().includes(tq.toLowerCase()) || (tr[en] || "").includes(tq))).sort((a, b) => a.localeCompare(b));
  const savePage = async (e: React.FormEvent) => { e.preventDefault(); if (!page) return; await api.put(`/admin/pages/${pageSlug}`, page); flash(T("Page saved")); };

  const keys = Object.keys(content).filter((k) => !cq || k.includes(cq.toLowerCase()) || (content[k].v || "").toLowerCase().includes(cq.toLowerCase())).sort();
  const val = (k: string, f: "v" | "v_hi") => (dirty[k] ? dirty[k][f] : (content[k]?.[f] ?? "")) as string;
  const edit = (k: string, f: "v" | "v_hi", x: string) => setDirty((s) => ({ ...s, [k]: { v: s[k]?.v ?? content[k]?.v ?? "", v_hi: s[k]?.v_hi ?? content[k]?.v_hi ?? "", [f]: x } }));

  const NAV: { v: Tab; l: string; icon: string; n?: number }[] = [
    { v: "users", l: "Users (RBAC)", icon: "users", n: users.length },
    { v: "vendors", l: "Vendors", icon: "building", n: vendors.length },
    { v: "animals", l: "Animals", icon: "cow", n: animals.length },
    { v: "products", l: "Products", icon: "box", n: products.length },
    { v: "certs", l: "Certificate Approvals", icon: "file-check", n: certs.filter((c) => !["issued", "rejected"].includes(c.status)).length },
    { v: "orders", l: "Orders", icon: "package", n: orders.length },
    { v: "enquiries", l: "Enquiries", icon: "message", n: enquiries.length },
    { v: "updates", l: "Latest Updates", icon: "megaphone", n: updates.length },
    { v: "i18n", l: "Translations", icon: "globe", n: Object.keys(tr).length },
    { v: "content", l: "Site Content", icon: "layout", n: Object.keys(content).length },
    { v: "centres", l: "Research Tiles", icon: "grid", n: centres.length },
    { v: "kms", l: "KMS Resources", icon: "bookmark", n: kmsRes.length },
    { v: "faqs", l: "FAQs", icon: "info", n: faqs.length },
    { v: "pages", l: "Static Pages", icon: "file-text" },
    { v: "archive", l: "Archive", icon: "box", n: archive.items.length },
  ];
  const statClick: Record<string, () => void> = {
    users: () => setTab("users"),
    vendors: () => setTab("vendors"),
    certificates: () => setTab("certs"),
    animals: () => setTab("animals"),
    products: () => setTab("products"),
    orders: () => setTab("orders"),
    enquiries: () => setTab("enquiries"),
  };

  return (
    <Page>
      <Crumb items={[{ label: "Admin Console" }]} status={<StatusChip icon="lock">{T("Role: Administrator")}</StatusChip>} />
      <div className="container sec">
        <div className="row between center wrap gap10 mb14"><div><h1 className="title-xl" style={{ fontSize: 28 }}>{T("Admin Console")} <span className="hi hi-annot" style={{ fontSize: 18, fontWeight: 600 }}>(प्रशासन)</span></h1><div className="muted">{T("Users & roles, certificate approvals, and all portal content (CMS).")}</div></div>{saved && <span className="tag tag-green"><Icon name="check" /> {saved}</span>}</div>
        <div className="grid g4 mb14">
          {stats && Object.entries(stats).map(([k, v]) => <StatCard key={k} label={T(k.replace(/_/g, " "))} value={String(v)} icon={k.includes("vendor") ? "building" : k.includes("user") ? "users" : k.includes("animal") ? "cow" : k.includes("cert") ? "file-check" : k.includes("order") ? "package" : "activity"} onClick={statClick[k]} />)}
        </div>
        <div className="ws">
          <aside className="side">
            <div className="card">
              <div className="me">
                <span className="ic-sq"><Icon name="shield" /></span>
                <div className="flex1">
                  <div className="nm">{user.name} <Icon name="badge-check" /></div>
                  <div className="rg">{T("Administrator")}</div>
                </div>
              </div>
            </div>
            <div className="card">
              <ul className="sidenav">
                {NAV.map((n) => (
                  <li key={n.v}>
                    <button type="button" className={tab === n.v ? "active" : ""} onClick={() => setTab(n.v)}>
                      <span className="l"><Icon name={n.icon} /><span>{T(n.l)}</span></span>
                      {n.n != null && <span className="pill-count">{n.n}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
          <section className="col" style={{ gap: 18 }}>

        {tab === "users" && (
          <div className="card"><div style={{ overflowX: "auto" }}><table className="tbl hover">
            <thead><tr><th>{T("Name")}</th><th>{T("Contact")}</th><th>{T("Location")}</th><th>{T("Role")}</th><th>{T("Membership")}</th><th>{T("Points")}</th><th></th></tr></thead>
            <tbody>{users.map((u) => (
              <tr key={u.id}>
                <td><button type="button" className="link-btn" onClick={() => viewUser(u.id)} title={T("View this user's animals, products, enquiries & orders")}><b>{u.name}</b></button><div className="xs muted">{u.farm_name} · {u.reg_id}</div></td>
                <td className="small">{u.email}<div className="xs muted">{u.phone}</div></td>
                <td className="small">{T(u.district)}, {T(u.state)}</td>
                <td><select className="input" value={u.role} onChange={(e) => setRole(u.id, e.target.value)} style={{ padding: "4px 8px" }}>{["buyer", "seller", "vet", "supplier", "admin"].map((r) => <option key={r} value={r}>{T(r)}</option>)}</select></td>
                <td><span className={`tag ${u.membership === "gold" ? "tag-gold" : "tag-grey"}`}>{T(u.membership)}</span></td>
                <td>{u.points}</td>
                <td><div className="row gap6" style={{ justifyContent: "flex-end" }}>
                  <button className="btn btn-line btn-xs" onClick={() => viewUser(u.id)} title={T("View details")}><Icon name="eye" /></button>
                  <button className="btn btn-danger btn-xs" onClick={() => delUser(u.id)} disabled={u.id === user.id}><Icon name="trash" /></button>
                </div></td>
              </tr>))}</tbody></table></div></div>
        )}

        {tab === "vendors" && (
          <div className="card"><div style={{ overflowX: "auto" }}><table className="tbl hover">
            <thead><tr><th>{T("Vendor")}</th><th>{T("Director / Contact")}</th><th>{T("Category")}</th><th>{T("Plan")}</th><th>{T("Subscription")}</th><th className="tar">{T("Products")}</th><th>{T("Status")}</th><th className="tar">{T("Actions")}</th></tr></thead>
            <tbody>
              {vendors.length === 0 && <tr><td colSpan={8} className="muted tac" style={{ padding: 30 }}>{T("No vendors registered yet.")}</td></tr>}
              {vendors.map((v) => {
                const catL: Record<string, string> = { feed: "Animal Feed", veterinary: "Veterinary Medicine", equipment: "Dairy Equipment", other: "Others" };
                const subTone = v.subscription_status === "active" ? "tag-green" : v.subscription_status === "expired" ? "tag-grey" : "tag-orange";
                return (
                  <tr key={v.id} style={v.status === "suspended" ? { opacity: 0.6 } : undefined}>
                    <td><button type="button" className="link-btn" onClick={() => viewUser(v.user_id)} title={T("View this vendor's products, orders & enquiries")}><b>{v.company_name || "—"}</b></button>{v.gstin && <div className="xs muted mono">GSTIN {v.gstin}</div>}</td>
                    <td className="small">{v.director_name}<div className="xs muted">{v.phone}{v.email ? ` · ${v.email}` : ""}</div></td>
                    <td className="small">{T(catL[v.category] || v.category)}</td>
                    <td className="small">{v.plan_name || v.plan || "—"}{v.plan_price ? <div className="xs muted">{money(v.plan_price)}</div> : null}</td>
                    <td><span className={`tag ${subTone}`}>{T(v.subscription_status)}</span>{v.subscription_expiry && <div className="xs muted">{T("till")} {fmtDate(v.subscription_expiry)}</div>}</td>
                    <td className="tar">{v.product_count}</td>
                    <td><span className={`tag ${v.status === "active" ? "tag-blue" : "tag-red"}`}>{T(v.status)}</span></td>
                    <td className="tar"><div className="row gap6" style={{ justifyContent: "flex-end" }}>
                      <button className="btn btn-line btn-xs" onClick={() => viewUser(v.user_id)} title={T("View details")}><Icon name="eye" /></button>
                      {v.status === "active"
                        ? <button className="btn btn-line btn-xs" onClick={() => setVendorStatus(v.id, "suspended")} title={T("Suspend — hides their products")}><Icon name="pause" /> {T("Suspend")}</button>
                        : <button className="btn btn-green btn-xs" onClick={() => setVendorStatus(v.id, "active")}><Icon name="check" /> {T("Activate")}</button>}
                      <button className="btn btn-danger btn-xs" onClick={() => delVendor(v.id)} title={T("Remove vendor")}><Icon name="trash" /></button>
                    </div></td>
                  </tr>);
              })}
            </tbody></table></div></div>
        )}

        {tab === "animals" && (
          <div className="card"><div style={{ overflowX: "auto" }}><table className="tbl hover">
            <thead><tr><th>{T("Listing")}</th><th>{T("Seller")}</th><th className="tar">{T("Price")}</th><th className="tar">{T("Enquiries")}</th><th>{T("Status")}</th><th>{T("Listed")}</th><th className="tar">{T("Actions")}</th></tr></thead>
            <tbody>
              {animals.length === 0 && <tr><td colSpan={7} className="muted tac" style={{ padding: 30 }}>{T("No listings yet.")}</td></tr>}
              {animals.map((a) => {
                const tone = a.status === "active" ? "tag-green" : a.status === "sold" ? "tag-blue" : a.status === "inactive" ? "tag-orange" : "tag-grey";
                const opts = ["active", "inactive", "sold"];
                if (!opts.includes(a.status)) opts.unshift(a.status);
                return (
                  <tr key={a.id}>
                    <td><b>{pick(a, "title")}</b>{a.in_deal ? <span className="tag tag-gold" style={{ marginLeft: 6 }}><Icon name="award" size={11} /> {T("Deal")}</span> : null}<div className="xs muted">{T(a.breed)} · {T(a.animal_type)}{a.ear_tag ? ` · #${a.ear_tag}` : ""}</div></td>
                    <td className="small">{a.farm_name || a.seller_name || "—"}<div className="xs muted">{[a.district, a.state].filter(Boolean).map((x) => T(x as string)).join(", ")}</div></td>
                    <td className="tar">{money(a.price)}</td>
                    <td className="tar">{a.enquiry_count ?? 0}</td>
                    <td><select className={`input tag-select ${tone}`} value={a.status} onChange={(e) => setAnimalStatus(a.id, e.target.value)} style={{ padding: "4px 8px", width: 120 }}>{opts.map((s) => <option key={s} value={s}>{T(s)}</option>)}</select></td>
                    <td className="small">{a.created_at ? fmtDate(a.created_at) : "—"}</td>
                    <td className="tar"><div className="row gap6" style={{ justifyContent: "flex-end" }}>
                      <a href={`/animals/${a.id}`} target="_blank" rel="noreferrer" className="btn btn-line btn-xs" title={T("View listing")}><Icon name="eye" /></a>
                      <button className="btn btn-danger btn-xs" onClick={() => delAnimal(a.id)} title={T("Remove listing")}><Icon name="trash" /></button>
                    </div></td>
                  </tr>);
              })}
            </tbody></table></div></div>
        )}

        {tab === "products" && (
          <div className="card"><div style={{ overflowX: "auto" }}><table className="tbl hover">
            <thead><tr><th>{T("Product")}</th><th>{T("Supplier")}</th><th className="tar">{T("Price")}</th><th className="tar">{T("Stock")}</th><th>{T("Status")}</th><th className="tar">{T("Actions")}</th></tr></thead>
            <tbody>
              {products.length === 0 && <tr><td colSpan={6} className="muted tac" style={{ padding: 30 }}>{T("No products yet.")}</td></tr>}
              {products.map((p) => {
                const catL: Record<string, string> = { feed: "Animal Feed", veterinary: "Veterinary", equipment: "Equipment", other: "Others" };
                const st = p.status || "active";
                const tone = st === "inactive" ? "tag-orange" : "tag-green";
                // even when 'active', a product can still be hidden from the store by a vendor suspension or zero stock
                const note = p.vendor_status === "suspended" ? "Hidden — vendor suspended" : (p.stock ?? 0) <= 0 ? "Out of stock" : "";
                return (
                  <tr key={p.id}>
                    <td><div className="row center gap8">{p.image_url ? <img src={p.image_url} alt="" style={{ width: 38, height: 38, objectFit: "cover", borderRadius: 6 }} /> : null}<div><b>{pick(p, "name")}</b><div className="xs muted">{p.brand ? `${p.brand} · ` : ""}{T(catL[p.category] || p.category)}</div></div></div></td>
                    <td className="small">{p.company_name || p.farm_name || p.supplier_name || T("NDRI Catalogue")}</td>
                    <td className="tar">{money(p.price)}{p.mrp && p.mrp > p.price ? <div className="xs muted" style={{ textDecoration: "line-through" }}>{money(p.mrp)}</div> : null}</td>
                    <td className="tar">{p.stock ?? 0}{p.unit ? <span className="xs muted"> {p.unit}</span> : null}</td>
                    <td><select className={`input tag-select ${tone}`} value={st} onChange={(e) => setProductStatus(p.id, e.target.value)} style={{ padding: "4px 8px", width: 120 }}>{["active", "inactive"].map((s) => <option key={s} value={s}>{T(s)}</option>)}</select>{note && st === "active" && <div className="xs muted mt6">{T(note)}</div>}</td>
                    <td className="tar"><button className="btn btn-danger btn-xs" onClick={() => delProduct(p.id)} title={T("Remove product")}><Icon name="trash" /></button></td>
                  </tr>);
              })}
            </tbody></table></div></div>
        )}

        {tab === "certs" && (
          <div className="card"><div style={{ overflowX: "auto" }}><table className="tbl hover">
            <thead><tr><th>{T("Application")}</th><th>{T("Animal")}</th><th>{T("Breeder")}</th><th>{T("Amount")}</th><th>{T("Status / Grade")}</th><th>{T("Committee Action")}</th></tr></thead>
            <tbody>{certs.map((c) => {
              const reviewable = ["submitted", "under_process"].includes(c.status);
              const g = grades[c.id] ?? 3;
              return (
              <tr key={c.id}>
                <td><b>{c.application_no}</b><div className="xs muted">{fmtDate(c.created_at)}</div>{c.certificate_no && <div className="xs b">{c.certificate_no}</div>}</td>
                <td>{M(c.animal_name)}<div className="xs muted">{T(c.breed)} · {c.ear_tag ? `#${c.ear_tag}` : c.aadhaar_last4 ? `${T("Aadhaar")} ••${c.aadhaar_last4}` : "—"}</div><a href={`/certificates/${c.id}`} target="_blank" rel="noreferrer" className="xs"><Icon name="eye" size={11} /> {T("Review photos & details")}</a></td>
                <td>{c.farm_name}<div className="xs muted">{c.seller_name}</div></td>
                <td>{money(c.amount)}</td>
                <td><span className={`tag ${statusTone(c.status)}`}>{T(STATUS_LABEL[c.status])}</span>{c.status === "issued" && c.grade ? <div className="mt6"><span className="tag tag-gold"><Icon name="award" size={11} /> {T("Grade")} {c.grade}/5</span></div> : null}</td>
                <td><div className="row gap6 wrap">
                  {c.status === "submitted" && <button className="btn btn-line btn-xs" onClick={() => advance(c.id, "under_process")}>{T("Mark Under Process")}</button>}
                  {reviewable && <>
                    <label className="row center gap4 xs" title={T("1 = lower purity, 5 = highest")}>{T("Grade")}
                      <select className="input" style={{ height: 28, padding: "0 4px", width: 52 }} value={g} onChange={(e) => setGrades((s) => ({ ...s, [c.id]: +e.target.value }))}>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</select>
                    </label>
                    <button className="btn btn-green btn-xs" onClick={() => advance(c.id, "issued", g)}><Icon name="check" />  {T("Issue (Grade")} {g})</button>
                    <button className="btn btn-danger btn-xs" onClick={() => advance(c.id, "rejected")}>{T("Reject")}</button>
                  </>}
                  {c.status === "applied" && <span className="xs muted">{T("Awaiting fee")}</span>}
                </div></td>
              </tr>);})}</tbody></table></div></div>
        )}

        {tab === "orders" && (
          <div className="card"><div style={{ overflowX: "auto" }}><table className="tbl hover">
            <thead><tr><th>{T("Order")}</th><th>{T("Buyer")}</th><th>{T("Supplier")}</th><th className="tar">{T("Items")}</th><th className="tar">{T("Total")}</th><th>{T("Payment")}</th><th>{T("Status")}</th><th>{T("Placed")}</th></tr></thead>
            <tbody>
              {orders.length === 0 && <tr><td colSpan={8} className="muted tac" style={{ padding: 30 }}>{T("No orders placed yet.")}</td></tr>}
              {orders.map((o) => {
                const tone = o.status === "delivered" ? "tag-green" : o.status === "cancelled" ? "tag-red" : o.status === "placed" ? "tag-orange" : "tag-blue";
                return (
                  <tr key={o.id}>
                    <td><b>{o.order_no}</b></td>
                    <td className="small">{o.buyer_name || "—"}{o.phone && <div className="xs muted">{o.phone}</div>}</td>
                    <td className="small">{o.supplier || "—"}</td>
                    <td className="tar">{o.item_count ?? 0}</td>
                    <td className="tar">{money(o.total)}</td>
                    <td><span className="tag tag-grey">{T(o.payment_method === "supplier" ? "Pay supplier" : "COD")}</span></td>
                    <td><select className={`input tag-select ${tone}`} value={o.status} onChange={(ev) => setOrderStatus(o.id, ev.target.value)} style={{ padding: "4px 8px", width: 130 }}>{["placed", "confirmed", "dispatched", "delivered", "cancelled"].map((s) => <option key={s} value={s}>{T(s)}</option>)}</select></td>
                    <td className="small">{fmtDate(o.created_at)}</td>
                  </tr>);
              })}
            </tbody></table></div></div>
        )}

        {tab === "enquiries" && (
          <div className="card"><div style={{ overflowX: "auto" }}><table className="tbl hover">
            <thead><tr><th>{T("Animal")}</th><th>{T("Buyer")}</th><th>{T("Seller")}</th><th>{T("Message / Offer")}</th><th>{T("Status")}</th><th>{T("Date")}</th></tr></thead>
            <tbody>
              {enquiries.length === 0 && <tr><td colSpan={6} className="muted tac" style={{ padding: 30 }}>{T("No enquiries yet.")}</td></tr>}
              {enquiries.map((e) => {
                const tone = e.status === "closed" ? "tag-grey" : e.status === "answered" ? "tag-green" : e.status === "contacted" ? "tag-blue" : "tag-orange";
                return (
                  <tr key={e.id}>
                    <td><b>{M(e.animal_title)}</b>{e.ear_tag && <div className="xs muted">#{e.ear_tag}</div>}</td>
                    <td className="small">{e.buyer_name || "—"}<div className="xs muted">{[e.buyer_phone, [e.buyer_district, e.buyer_state].filter(Boolean).map((x) => T(x as string)).join(", ")].filter(Boolean).join(" · ")}</div></td>
                    <td className="small">{e.seller_name || "—"}{e.farm_name && <div className="xs muted">{e.farm_name}</div>}</td>
                    <td className="small" style={{ maxWidth: 320 }}>{e.message || <span className="muted">—</span>}{e.offer_price ? <div className="xs b">{T("Offer")}: {money(e.offer_price)}</div> : null}</td>
                    <td><select className={`input tag-select ${tone}`} value={e.status} onChange={(ev) => setEnquiryStatus(e.id, ev.target.value)} style={{ padding: "4px 8px", width: 120 }}>{["new", "contacted", "answered", "closed"].map((s) => <option key={s} value={s}>{T(s)}</option>)}</select></td>
                    <td className="small">{fmtDate(e.created_at)}</td>
                  </tr>);
              })}
            </tbody></table></div></div>
        )}

        {tab === "updates" && (
          <div className="grid g2">
            <form className="card pad" onSubmit={addUpdate}><h3>{T("Add Latest Update")}</h3>
              <div className="field"><label className="fld">{T("Text (English)")}</label><input className="input" value={nu.text} onChange={(e) => setNu({ ...nu, text: e.target.value })} required /></div>
              <div className="field"><label className="fld">{T("Text (हिन्दी)")}</label><input className="input" value={nu.text_hi} onChange={(e) => setNu({ ...nu, text_hi: e.target.value })} /></div>
              <div className="field"><label className="fld">{T("Date")}</label><input className="input" type="date" value={nu.posted_on} onChange={(e) => setNu({ ...nu, posted_on: e.target.value })} /></div>
              <button className="btn btn-primary"><Icon name="megaphone" />  {T("Publish")}</button></form>
            <div className="card pad"><h3>{T("Current Updates")}</h3>
              {updates.map((u) => <div key={u.id} className="row between center" style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}><div className="small">{pick(u, "text")}<div className="xs muted">{lang === "hi" ? u.text : u.text_hi} · {fmtDate(u.posted_on)}</div></div><button className="btn btn-danger btn-xs" onClick={() => delUpdate(u.id)}><Icon name="trash" /></button></div>)}</div>
          </div>
        )}

        {tab === "content" && (
          <div className="card">
            <div className="row between center pad-sm wrap gap10" style={{ borderBottom: "1px solid var(--line)" }}>
              <div className="inp-ic flex1" style={{ minWidth: 220 }}><Icon name="search" /><input className="input" placeholder={T("Filter keys (hero., footer., cert., gold.…)")} value={cq} onChange={(e) => setCq(e.target.value)} /></div>
              <button className="btn btn-primary btn-sm" disabled={!Object.keys(dirty).length} onClick={saveAllContent}><Icon name="check" />  {T("Save all changes (")}{Object.keys(dirty).length})</button>
            </div>
            <div style={{ overflowX: "auto" }}><table className="tbl">
              <thead><tr><th style={{ width: 200 }}>{T("Key")}</th><th>{T("English")}</th><th>हिन्दी</th><th></th></tr></thead>
              <tbody>{keys.map((k) => (
                <tr key={k} style={dirty[k] ? { background: "var(--orange-50, #fff7ea)" } : undefined}>
                  <td className="mono xs">{k}</td>
                  <td><textarea className="input" rows={val(k, "v").length > 80 ? 3 : 1} value={val(k, "v")} onChange={(e) => edit(k, "v", e.target.value)} /></td>
                  <td><textarea className="input hi" rows={val(k, "v_hi").length > 80 ? 3 : 1} value={val(k, "v_hi")} onChange={(e) => edit(k, "v_hi", e.target.value)} /></td>
                  <td><button className="btn btn-line btn-xs" disabled={!dirty[k]} onClick={() => saveContent(k)}>{T("Save")}</button></td>
                </tr>))}</tbody></table></div>
          </div>
        )}

        {tab === "i18n" && (
          <div className="card">
            <div className="pad-sm" style={{ borderBottom: "1px solid var(--line)" }}>
              <div className="muted xs mb10">{T("Every English label in the interface is listed here. Hindi mode shows the Hindi text; an empty Hindi cell falls back to English. Changes apply to the whole portal immediately after saving.")}</div>
              <div className="row center wrap gap10 mb10">
                <span className={`tag ${mtConfigured() ? "tag-green" : "tag-orange"}`}><Icon name={mtConfigured() ? "check-circle" : "clock"} /> {mtConfigured() ? T("Bhashini connected") : T("Bhashini not configured")}</span>
                <button className="btn btn-line btn-sm" disabled={!!mtBusy || !mtConfigured()} onClick={autoTranslate} title={T("Fill every empty Hindi cell with a Bhashini machine translation (you can edit the result).")}><Icon name="globe" />  {mtBusy === "dict" ? T("Translating…") : T("Auto-translate empty rows (Bhashini)")}</button>
                <button className="btn btn-line btn-sm" disabled={!!mtBusy || !mtConfigured()} onClick={backfillCms} title={T("Fill empty Hindi columns of listings, products, pages, FAQs and updates via Bhashini.")}><Icon name="globe" />  {mtBusy === "cms" ? T("Translating…") : T("Backfill CMS Hindi (Bhashini)")}</button>
                {mtMsg && <span className="xs muted">{mtMsg}</span>}
                {!mtConfigured() && <span className="xs muted">{T("Set BHASHINI_API_KEY / BHASHINI_USER_ID in server/.env to enable machine translation.")}</span>}
              </div>
              <form className="row center wrap gap10" onSubmit={addTranslation}>
                <input className="input flex1" style={{ minWidth: 220 }} placeholder={T("New English text")} value={nt.en} onChange={(e) => setNt({ ...nt, en: e.target.value })} />
                <input className="input hi flex1" style={{ minWidth: 220 }} placeholder={T("Hindi translation")} value={nt.hi} onChange={(e) => setNt({ ...nt, hi: e.target.value })} />
                <button className="btn btn-line btn-sm" type="submit"><Icon name="plus" />  {T("Add")}</button>
              </form>
            </div>
            <div className="row between center pad-sm wrap gap10" style={{ borderBottom: "1px solid var(--line)" }}>
              <div className="inp-ic flex1" style={{ minWidth: 220 }}><Icon name="search" /><input className="input" placeholder={T("Search English or Hindi text…")} value={tq} onChange={(e) => setTq(e.target.value)} /></div>
              <label className="row center gap6 xs"><input type="checkbox" checked={tOnly} onChange={(e) => setTOnly(e.target.checked)} /> {T("Only untranslated")}</label>
              <span className="xs muted">{T("Showing")} {trKeys.length} / {Object.keys(tr).length}</span>
              <button className="btn btn-primary btn-sm" disabled={!Object.keys(tDirty).length} onClick={saveTranslations}><Icon name="check" />  {T("Save all changes (")}{Object.keys(tDirty).length})</button>
            </div>
            <div style={{ overflowX: "auto", maxHeight: 640, overflowY: "auto" }}><table className="tbl">
              <thead><tr><th>{T("English")}</th><th>हिन्दी</th><th></th></tr></thead>
              <tbody>{trKeys.slice(0, 400).map((en) => {
                const hv = tDirty[en] ?? tr[en] ?? "";
                return (
                  <tr key={en} style={en in tDirty ? { background: "var(--orange-50, #fff7ea)" } : undefined}>
                    <td style={{ maxWidth: 420 }}>{en}</td>
                    <td><textarea className="input hi" rows={hv.length > 80 ? 3 : 1} value={hv} onChange={(e) => setTDirty((s) => ({ ...s, [en]: e.target.value }))} /></td>
                    <td><button className="btn btn-line btn-xs" onClick={() => delTranslation(en)} title={T("Remove")}><Icon name="trash" /></button></td>
                  </tr>);
              })}</tbody></table></div>
            {trKeys.length > 400 && <div className="pad-sm xs muted">{T("Showing the first 400 rows — refine the search to see more.")}</div>}
          </div>
        )}

        {tab === "centres" && (
          <div className="grid g2">
            <form className="card pad" onSubmit={addCentre}><h3>{T("Add Research Tile (Home)")}</h3>
              {[["title", "Title (English)"], ["title_hi", "Title (हिन्दी)"], ["image_url", "Image URL (/assets/img/…)"], ["link", "Link"]].map(([k, l]) => <div key={k} className="field"><label className="fld">{T(l)}</label><input className="input" value={(nc as any)[k]} onChange={(e) => setNc({ ...nc, [k]: e.target.value })} required={k === "title"} /></div>)}
              <button className="btn btn-primary"><Icon name="plus" />  {T("Add Tile")}</button></form>
            <div className="card pad"><h3>{T("Current Tiles")}</h3>
              {centres.map((c) => <div key={c.id} className="row between center gap10" style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}><img src={c.image_url} alt="" style={{ width: 56, height: 40, objectFit: "cover", borderRadius: 6 }} /><div className="flex1 small"><b>{pick(c, "title")}</b><div className="xs muted">{lang === "hi" ? c.title : c.title_hi}</div></div><button className="btn btn-danger btn-xs" onClick={() => delCentre(c.id)}><Icon name="trash" /></button></div>)}</div>
          </div>
        )}

        {tab === "kms" && (
          <div className="two" style={{ gridTemplateColumns: "380px 1fr" }}>
            <form className="card pad" onSubmit={addKms}><h3>{T("Add KMS Resource")}</h3>
              <div className="muted xs mb10">{T("Leave the Hindi fields empty to have Bhashini fill them automatically when it is configured.")}</div>
              <div className="field"><label className="fld">{T("Kind")}</label><select className="input" value={nk.kind} onChange={(e) => setNk({ ...nk, kind: e.target.value })}>{[["blog", "Blogs & Articles"], ["audio", "Audio Advisories"], ["video", "Video Library"], ["guide", "Research & Guidelines"]].map(([v, l]) => <option key={v} value={v}>{T(l)}</option>)}</select></div>
              {[["title", "Title (English)", true], ["title_hi", "Title (हिन्दी)", false], ["description", "Description (English)", false], ["description_hi", "Description (हिन्दी)", false], ["body", "Article body (English — '## ' sub-heading, '- ' bullet, blank line = paragraph)", false], ["slug", "Article page slug (for an on-site article; e.g. my-topic)", false], ["image_url", "Hero image URL (/assets/img/…)", false], ["url", "External link (used when there is no article body)", false], ["published_on", "Published on", false]].map(([k, l, req]) => <div key={k as string} className="field"><label className="fld">{T(l as string)}</label>{((k as string).startsWith("description") || k === "body") ? <textarea className={`input ${(k as string).endsWith("_hi") ? "hi" : ""}`} rows={k === "body" ? 7 : 2} value={nk[k as string]} onChange={(e) => setNk({ ...nk, [k as string]: e.target.value })} /> : <input className={`input ${(k as string).endsWith("_hi") ? "hi" : ""}`} type={k === "published_on" ? "date" : "text"} value={nk[k as string]} onChange={(e) => setNk({ ...nk, [k as string]: e.target.value })} required={!!req} />}</div>)}
              <div className="muted xs mb10">{T("Fill the body or a slug to publish a full article page at /kms/<slug>. Leave both empty and give an external link for a simple resource.")}</div>
              <button className="btn btn-primary btn-block"><Icon name="plus" />  {T("Add")}</button></form>
            <div className="card pad"><h3>{T("Published resources")} ({kmsRes.length})</h3>
              {kmsRes.map((r) => <div key={r.id} className="row between start gap10" style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}><span className="tag tag-blue caps">{T({ blog: "Blog", audio: "Audio", video: "Video", guide: "Guide" }[r.kind])}</span><div className="flex1 small"><b>{pick(r, "title")}</b><div className="xs muted">{lang === "hi" ? r.title : r.title_hi}</div><div className="xs">{pick(r, "description")}</div><div className="xs muted">{r.published_on ? fmtDate(r.published_on) : ""}{r.url && r.url !== "#" ? ` · ${r.url}` : ""}</div></div><button className="btn btn-danger btn-xs" onClick={() => delKms(r.id)}><Icon name="trash" /></button></div>)}
              {!kmsRes.length && <div className="empty">{T("No resources published yet.")}</div>}
            </div>
          </div>
        )}

        {tab === "faqs" && (
          <div className="grid g2">
            <form className="card pad" onSubmit={addFaq}><h3>{T("Add FAQ")}</h3>
              <div className="field"><label className="fld">{T("Question (English)")}</label><input className="input" value={nf.question} onChange={(e) => setNf({ ...nf, question: e.target.value })} required /></div>
              <div className="field"><label className="fld">{T("Question (हिन्दी)")}</label><input className="input" value={nf.question_hi} onChange={(e) => setNf({ ...nf, question_hi: e.target.value })} /></div>
              <div className="field"><label className="fld">{T("Answer (English)")}</label><textarea className="input" rows={3} value={nf.answer} onChange={(e) => setNf({ ...nf, answer: e.target.value })} required /></div>
              <div className="field"><label className="fld">{T("Answer (हिन्दी)")}</label><textarea className="input" rows={3} value={nf.answer_hi} onChange={(e) => setNf({ ...nf, answer_hi: e.target.value })} /></div>
              <button className="btn btn-primary"><Icon name="plus" />  {T("Add FAQ")}</button></form>
            <div className="card pad"><h3>{T("Current FAQs")}</h3>
              {faqs.map((q) => <div key={q.id} className="row between start gap10" style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}><div className="small"><b>{pick(q, "question")}</b><div className="xs muted">{pick(q, "answer")}</div></div><button className="btn btn-danger btn-xs" onClick={() => delFaq(q.id)}><Icon name="trash" /></button></div>)}</div>
          </div>
        )}

        {tab === "archive" && (
          <div className="col gap14">
            <div className="card pad row between center wrap gap12">
              <div>
                <h3 className="mb6">{T("Archived records")}</h3>
                <div className="small muted">{T("Nothing is deleted from the portal: removed users, listings, products and content are archived, hidden everywhere, and retained for")} {archive.retention_years} {T("years (SOW). Expired listings are kept too. Orders, certificates and enquiries are never removed.")}</div>
              </div>
              <a className="btn btn-line" href="/api/admin/archive/export" download><Icon name="download" /> {T("Export archive (JSON)")}</a>
            </div>
            <div className="card"><div style={{ overflowX: "auto" }}><table className="tbl hover">
              <thead><tr><th>{T("Type")}</th><th>{T("Record")}</th><th>{T("Archived on")}</th><th>{T("Archived by")}</th><th></th></tr></thead>
              <tbody>
                {archive.items.length === 0 && <tr><td colSpan={5} className="muted tac" style={{ padding: 30 }}>{T("Nothing archived yet")}</td></tr>}
                {archive.items.map((r) => (
                  <tr key={`${r.table}-${r.id}`}>
                    <td><span className="tag tag-grey">{T(archive.types[r.table] || r.table)}</span></td>
                    <td><b>{M(r.label)}</b>{r.sub && <div className="xs muted">{M(r.sub)}</div>}</td>
                    <td className="small">{fmtDate(r.archived_at, { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</td>
                    <td className="small">{r.archived_by_name || "—"}</td>
                    <td className="tar"><button className="btn btn-line btn-xs" onClick={() => restore(r)}><Icon name="refresh" /> {T("Restore")}</button></td>
                  </tr>))}
              </tbody></table></div></div>
            <div className="card pad">
              <div className="row between center wrap gap12">
                <div>
                  <h3 className="mb6">{T("Scheduled maintenance")}</h3>
                  <div className="small muted">{T("Expires 15-day listings, closes lapsed Gold memberships and purges archive older than the retention period. Runs every")} {jobs?.interval_minutes ?? "—"} {T("minutes")}.</div>
                  <div className="small mt6">{T("Last run")}: {jobs?.last ? <>{fmtDate(jobs.last.at, { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })} · {jobs.last.expired} {T("listing(s) expired")} · {jobs.last.ms} ms · {T(jobs.last.trigger)}</> : T("Never")}</div>
                </div>
                <button className="btn btn-primary" onClick={runJobs} disabled={jobBusy}><Icon name="refresh" /> {T("Run now")}</button>
              </div>
            </div>
          </div>
        )}

        {tab === "pages" && page && (
          <form className="card pad" onSubmit={savePage}>
            <div className="row between center wrap gap10 mb10"><h3 className="mb0">{T("Static Pages")}</h3><select className="input" style={{ width: 220 }} value={pageSlug} onChange={(e) => setPageSlug(e.target.value)}>{PAGE_SLUGS.map((s) => <option key={s} value={s}>{T(s)}</option>)}</select></div>
            <div className="grid g2">
              <div className="field"><label className="fld">{T("Title (English)")}</label><input className="input" value={page.title} onChange={(e) => setPage({ ...page, title: e.target.value })} required /></div>
              <div className="field"><label className="fld">{T("Title (हिन्दी)")}</label><input className="input" value={page.title_hi || ""} onChange={(e) => setPage({ ...page, title_hi: e.target.value })} /></div>
              <div className="field"><label className="fld">{T("Body (English) — blank line = new paragraph")}</label><textarea className="input" rows={14} value={page.body} onChange={(e) => setPage({ ...page, body: e.target.value })} /></div>
              <div className="field"><label className="fld">{T("Body (हिन्दी)")}</label><textarea className="input hi" rows={14} value={page.body_hi || ""} onChange={(e) => setPage({ ...page, body_hi: e.target.value })} /></div>
            </div>
            <button className="btn btn-primary"><Icon name="check" />  {T("Save Page")}</button>
          </form>
        )}
          </section>
        </div>
      </div>
    </Page>
  );
}
