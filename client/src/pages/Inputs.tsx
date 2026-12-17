import { useEffect, useState } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { Page, Crumb, StatusChip, Pager } from "../components/Layout";
import ProductCard from "../components/ProductCard";
import Icon from "../components/Icon";
import { api } from "../api/client";
import { useContent, T } from "../content";
import { Product, Category } from "../types";

const LIMIT = 9;

export default function Inputs() {
  const [sp, setSp] = useSearchParams();
  const nav = useNavigate();
  const { t, L, pick } = useContent();
  const [data, setData] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [cats, setCats] = useState<Category[]>([]);
  const [category, setCategory] = useState(sp.get("category") || "");
  const [minRating, setMinRating] = useState("");
  const [inStock, setInStock] = useState(true);
  const [maxPrice, setMaxPrice] = useState(50000);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("recommended");
  const [page, setPage] = useState(1);

  useEffect(() => { api.get("/products/categories").then((r) => setCats(r.data.filter((c: Category) => c.slug !== "animals"))); }, []);

  function load() {
    setLoading(true);
    api.get("/products", { params: { category: category || undefined, minRating: minRating || undefined, q: q || undefined, sort, page, limit: LIMIT } })
      .then((r) => {
        let rows: Product[] = r.data.data;
        if (inStock) rows = rows.filter((p) => p.stock > 0);
        rows = rows.filter((p) => p.price <= maxPrice);
        setData(rows); setTotal(r.data.total);
      }).finally(() => setLoading(false));
  }
  useEffect(() => { load(); setSp(category ? { category } : {}); /* eslint-disable-next-line */ }, [category, minRating, sort, page, inStock, maxPrice]);

  const order = (p: Product, qty: number) => nav("/checkout", { state: { items: [{ product: p, qty }] } });

  return (
    <Page>
      <Crumb items={[{ label: t("store.title", "Dairy Inputs and Machinery") }]} status={<StatusChip icon="shield-check">{T("Batch-certified supply")}</StatusChip>} />
      <div className="container">
        <div className="store-head">
          <div>
            <div className="row center gap10 wrap">
              <span className="tag tag-blue caps">{t("store.kicker")}</span>
              <span className="xs muted hi">• {t("store.kicker_hi")}</span>
            </div>
            <h1>{t("store.title")}</h1>
            <p>{t("store.subtitle")}</p>
            <Link to="/vendor/register" className="btn btn-line btn-sm"><Icon name="building" /> {T("Become a vendor — sell your dairy inputs")}</Link>
          </div>
          <div className="card pad row center gap12" style={{ minWidth: 290 }}>
            <span className="ic-sq solid"><Icon name="truck" /></span>
            <div>
              <div className="b">{T("Direct Farm Dispatch")}</div>
              <div className="xs muted">{T("Cash on Delivery or pay the supplier directly • NDRI Extension Hub within 48 hrs")}</div>
            </div>
          </div>
        </div>

        <div className="shop">
          <aside className="filters col">
            <div className="card">
              <div className="hd">
                <h3><Icon name="filter" size={16} />  {T("Filters")}</h3>
                <a onClick={() => { setCategory(""); setMinRating(""); setInStock(true); setMaxPrice(50000); setQ(""); setPage(1); }}>{L("reset")}</a>
              </div>
              <div className="fgroup" style={{ background: "var(--blue-50)" }}>
                <label className="check"><input type="checkbox" checked={inStock} onChange={(e) => setInStock(e.target.checked)} /><b>{T("In Stock & Farm Delivery")}</b></label>
              </div>
              <div className="fgroup">
                <div className="t caps xs">{T("Categories")}</div>
                <label className="check"><input type="radio" name="cat" checked={category === ""} onChange={() => { setCategory(""); setPage(1); }} />{T("All Products")}<span className="cnt">{cats.reduce((s, c) => s + c.count, 0)}</span></label>
                {cats.map((c) => (
                  <label key={c.slug} className="check">
                    <input type="radio" name="cat" checked={category === c.slug} onChange={() => { setCategory(c.slug); setPage(1); }} />
                    {pick(c, "label")}<span className="cnt">{c.count}</span>
                  </label>
                ))}
              </div>
              <div className="fgroup">
                <div className="t caps xs">{T("Price Range")} <small>₹100 – ₹{maxPrice.toLocaleString("en-IN")}</small></div>
                <input type="range" min={100} max={50000} step={100} value={maxPrice} onChange={(e) => setMaxPrice(+e.target.value)} aria-label={T("Maximum price")} />
                <div className="range-lbls"><span>₹100</span><span>₹25,000</span><span>₹50,000+</span></div>
              </div>
              <div className="fgroup">
                <div className="t caps xs">{T("Rating")}</div>
                {[["", "Any rating"], ["4.5", "★ 4.5 & up"], ["4", "★ 4.0 & up"], ["3", "★ 3.0 & up"]].map(([v, l]) => (
                  <label key={v} className="check"><input type="radio" name="rt" checked={minRating === v} onChange={() => { setMinRating(v); setPage(1); }} />{T(l)}</label>
                ))}
              </div>
            </div>
            <div className="quality">
              <b><Icon name="shield-check" size={16} /> {t("store.guarantee_title")}</b>
              <p>{t("store.guarantee_text")}</p>
            </div>
          </aside>

          <section>
            <div className="card results-head" style={{ padding: "12px 16px" }}>
              <div className="inp-ic" style={{ flex: 1, minWidth: 220 }}>
                <Icon name="search" />
                <input className="input" placeholder={T("Search ingredient, bypass fat, SKU, brand…")} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && load()} />
              </div>
              <div className="small">{T("Showing")} <b>{data.length}</b> {T("of")} <b>{total}</b>  {T("Products")}</div>
              <div className="row center gap8 small">{T("Sort by:")}
                <select className="input" style={{ width: 190 }} value={sort} onChange={(e) => setSort(e.target.value)} aria-label={T("Sort")}>
                  <option value="recommended">{T("NDRI Recommended")}</option>
                  <option value="rating">{T("Top Rated")}</option>
                  <option value="price_low">{T("Price (Low → High)")}</option>
                  <option value="price_high">{T("Price (High → Low)")}</option>
                </select>
              </div>
            </div>

            {loading ? <div className="loading">{T("Loading…")}</div> :
              data.length ? <div className="grid g3 mt18">{data.map((p) => <ProductCard key={p.id} p={p} onOrder={order} />)}</div> :
                <div className="empty mt18">{T("No products found.")}</div>}

            <div className="card mt18"><Pager page={page} total={total} limit={LIMIT} onChange={setPage} label="products" /></div>

            <div className="trust3 mt24">
              {[1, 2, 3].map((i) => (
                <div key={i} className="t">
                  <span className="ic-sq"><Icon name={i === 1 ? "badge-check" : i === 2 ? "file-check" : "wallet"} /></span>
                  <div><b>{t(`trust.${i}.title`)}</b><p>{t(`trust.${i}.text`)}</p></div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </Page>
  );
}
