import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Page, Crumb, StatusChip, money, SectionHead } from "../components/Layout";
import ProductCard, { Stars } from "../components/ProductCard";
import Icon from "../components/Icon";
import Lightbox from "../components/Lightbox";
import { api } from "../api/client";
import { useContent, T } from "../content";
import { Product } from "../types";

const CAT_LABEL: Record<string, string> = { feed: "Animal Feed", veterinary: "Veterinary Medicine / Supplements", equipment: "Dairy Equipment & Machinery", other: "Other" };
const FALLBACK = "/assets/img/p-bypass-fat.svg";

export default function ProductDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { t, L, pick } = useContent();
  const [p, setP] = useState<Product | null>(null);
  const [gone, setGone] = useState(false);
  const [related, setRelated] = useState<Product[]>([]);
  const [photos, setPhotos] = useState<string[]>([]);
  const [cur, setCur] = useState(0);
  const [qty, setQty] = useState(1);
  const [lightbox, setLightbox] = useState<number | null>(null);

  useEffect(() => {
    setP(null); setGone(false); setQty(1); setLightbox(null); setRelated([]); setPhotos([]); setCur(0);
    api.get(`/products/${id}`).then((r) => {
      setP(r.data);
      api.get(`/products/${id}/media`)
        .then((m) => { const urls = (m.data as { url: string }[]).map((x) => x.url).filter(Boolean); setPhotos(urls.length ? urls : (r.data.image_url ? [r.data.image_url] : [])); })
        .catch(() => setPhotos(r.data.image_url ? [r.data.image_url] : []));
      api.get("/products", { params: { category: r.data.category, limit: 4 } })
        .then((s) => setRelated((s.data.data as Product[]).filter((x) => x.id !== r.data.id).slice(0, 3)))
        .catch(() => setRelated([]));
    }).catch(() => setGone(true));
  }, [id]);

  const order = (prod: Product, q: number) => nav("/checkout", { state: { items: [{ product: prod, qty: q }] } });

  if (gone) return (
    <Page>
      <div className="container sec">
        <div className="empty" style={{ textAlign: "center", padding: "60px 20px" }}>
          <Icon name="alert" size={40} />
          <h2 style={{ marginTop: 12 }}>{T("This product is no longer available")}</h2>
          <p className="muted">{T("It may have been removed or paused by the supplier.")}</p>
          <Link to="/inputs" className="btn btn-primary" style={{ marginTop: 10 }}>{T("Browse other products")}</Link>
        </div>
      </div>
    </Page>
  );
  if (!p) return <Page><div className="loading">{T("Loading…")}</div></Page>;

  const gallery = photos.length ? photos : [p.image_url || FALLBACK];
  const img = gallery[Math.min(cur, gallery.length - 1)];
  const hasReal = photos.length > 0;
  const off = p.mrp && p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
  const out = (p.stock ?? 0) <= 0;
  const paused = p.status === "inactive";

  return (
    <Page>
      <Crumb
        items={[{ label: t("store.title", "Dairy Inputs and Machinery"), to: "/inputs" }, { label: pick(p, "name") }]}
        status={<StatusChip icon="shield-check">{T("Batch-certified supply")}</StatusChip>}
      />
      <div className="container sec">
        {paused && <div className="note mb14"><Icon name="eye" /> {T("This product is paused and hidden from the public store. Only you (supplier) and admins can see this page.")}</div>}
        <div className="detail">
          {/* -------- Gallery -------- */}
          <div>
            <div className="card" style={{ position: "relative", overflow: "hidden" }}>
              <img src={img} alt={pick(p, "name")} style={{ width: "100%", aspectRatio: "1 / 1", objectFit: "cover", cursor: hasReal ? "zoom-in" : "default", display: "block" }} onClick={() => hasReal && setLightbox(cur)} />
              {off > 0 && <span className="tag tag-orange" style={{ position: "absolute", top: 12, right: 12 }}>{off}{T("% OFF")}</span>}
              {hasReal && (
                <button type="button" className="lb-open" onClick={() => setLightbox(cur)} aria-label={T("Zoom photo")}><Icon name="search" size={16} /> {T("Zoom")}</button>
              )}
            </div>
            {gallery.length > 1 && (
              <div className="pd-thumbs">
                {gallery.map((u, i) => (
                  <button key={i} className={i === cur ? "on" : ""} onClick={() => setCur(i)} aria-label={`${T("Photo")} ${i + 1}`}><img src={u} alt="" /></button>
                ))}
              </div>
            )}
          </div>

          {/* -------- Info / buy -------- */}
          <div className="col" style={{ gap: 14 }}>
            <div className="row center gap10 wrap">
              <span className="tag tag-blue caps">{T(CAT_LABEL[p.category] || p.category)}</span>
              {p.brand && <span className="small">{T("Brand:")} <b>{p.brand}</b></span>}
              <Stars r={p.rating} n={p.rating_count} />
            </div>
            <h1 className="title-xl mb0" style={{ fontSize: 28 }}>{pick(p, "name")}</h1>
            {p.description && <p className="muted mb0">{pick(p, "description")}</p>}

            <div className="card pad">
              <div className="row center gap10 wrap">
                <span className="price lg">{money(p.price)}</span>
                {off > 0 && <><span className="strike muted" style={{ textDecoration: "line-through" }}>{money(p.mrp)}</span><span className="tag tag-green">{T("Save")} {money((p.mrp || 0) - p.price)}</span></>}
                {p.unit && <span className="xs muted" style={{ marginLeft: "auto" }}>/ {pick(p, "unit")}</span>}
              </div>
              <div className="row center gap14 wrap mt10 small">
                {p.batch && <span>{T("Batch:")} <b>{p.batch}</b></span>}
                <span className={out ? "tag tag-orange" : "tag tag-green"}>{out ? T("Out of stock") : `${p.stock} ${T("in stock")}`}</span>
              </div>
              <div className="row center gap10 wrap mt14">
                <span className="qty">
                  <button onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label={T("Decrease")}>−</button>
                  <span>{qty}</span>
                  <button onClick={() => setQty((q) => Math.min(p.stock || 99, q + 1))} aria-label={T("Increase")}>+</button>
                </span>
                <button className="btn btn-primary btn-lg flex1" disabled={out} onClick={() => order(p, qty)}>
                  <Icon name="shopping-bag" /> {L("order_now")}
                </button>
              </div>
              {p.payment_info && <div className="xs muted mt10"><Icon name="wallet" size={12} /> {pick(p, "payment_info")}</div>}
              {p.supplier_url && <div className="xs mt6"><a href={p.supplier_url} target="_blank" rel="noopener noreferrer"><Icon name="external" size={12} /> {T("Supplier website")}</a></div>}
            </div>

            <div className="assure">
              <span className="ic-sq solid"><Icon name="truck" /></span>
              <div><b>{T("Direct Farm Dispatch")}</b><p>{T("Cash on Delivery or pay the supplier directly • NDRI Extension Hub within 48 hrs")}</p></div>
            </div>
          </div>
        </div>

        {lightbox !== null && hasReal && (
          <Lightbox items={gallery.map((u) => ({ url: u, label: pick(p, "name") }))} index={Math.min(lightbox, gallery.length - 1)} onClose={() => setLightbox(null)} onIndex={setLightbox} />
        )}

        {related.length > 0 && (
          <div className="mt24">
            <SectionHead kicker={T("More in this category")} title={T("Related Products")}
              right={<Link to={`/inputs?category=${p.category}`} className="btn btn-link">{T("View all")} <Icon name="arrow-right" /></Link>} />
            <div className="grid g3">{related.map((r) => <ProductCard key={r.id} p={r} onOrder={order} />)}</div>
          </div>
        )}
      </div>
    </Page>
  );
}
