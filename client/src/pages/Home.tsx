import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Page, SectionHead } from "../components/Layout";
import Seo from "../components/Seo";
import AnimalCard from "../components/AnimalCard";
import ProductCard from "../components/ProductCard";
import Icon from "../components/Icon";
import { api } from "../api/client";
import { useContent, T } from "../content";
import { Animal, Product, ResearchCentre, Update, Category } from "../types";

const CAT_ICON: Record<string, string> = { cow: "cow", wheat: "wheat", pill: "pill", machine: "settings", box: "box" };

export default function Home() {
  const nav = useNavigate();
  const { t, L, pick, lang } = useContent();
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [feed, setFeed] = useState<Product[]>([]);
  const [vet, setVet] = useState<Product[]>([]);
  const [equip, setEquip] = useState<Product[]>([]);
  const [updates, setUpdates] = useState<Update[]>([]);
  const [centres, setCentres] = useState<ResearchCentre[]>([]);
  const [cats, setCats] = useState<Category[]>([]);
  const [q, setQ] = useState("");
  const rail = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.get("/animals", { params: { limit: 6, sort: "recent" } }).then((r) => setAnimals(r.data.data));
    api.get("/products", { params: { category: "feed", limit: 4 } }).then((r) => setFeed(r.data.data));
    api.get("/products", { params: { category: "veterinary", limit: 4 } }).then((r) => setVet(r.data.data));
    api.get("/products", { params: { category: "equipment", limit: 4 } }).then((r) => setEquip(r.data.data));
    api.get("/updates").then((r) => setUpdates(r.data));
    api.get("/research-centres").then((r) => setCentres(r.data));
    api.get("/products/categories").then((r) => setCats(r.data));
  }, []);

  const order = (p: Product, qty: number) => nav("/checkout", { state: { items: [{ product: p, qty }] } });
  const scroll = (dir: number) => rail.current?.scrollBy({ left: dir * 380, behavior: "smooth" });
  const catTo = (slug: string) => (slug === "animals" ? "/buy-animals" : `/inputs?category=${slug}`);
  const heroImg = t("hero.image");
  const sellPts = (t("sell.points") || "").split("|").filter(Boolean);

  return (
    <Page>
      <Seo />
      {/* Hero — search bar + copy anchored to the bottom of the banner (R1) */}
      <section className="hero" style={heroImg ? ({ "--hero-img": `url(${heroImg})` } as any) : undefined}>
        <div className="inner">
          <h2>{t("hero.title")}</h2>
          <p>{t("hero.subtitle")}</p>
          <form className="searchbar" onSubmit={(e) => { e.preventDefault(); nav(`/buy-animals?q=${encodeURIComponent(q)}`); }}>
            <Icon name="search" />
            <input placeholder={t("hero.search_placeholder")} value={q} onChange={(e) => setQ(e.target.value)} aria-label={L("search")} />
            <button type="submit">{L("search")}</button>
          </form>
        </div>
      </section>

      {/* Director's message — Latest Updates sits to the RIGHT of the photo (R1) */}
      <section className="container">
        <div className="director">
          <div>
            <h2>{t("director.title", "Director's Message")}</h2>
            <p>{t("director.message")}</p>
            <div className="sign">
              <b>{t("director.name")}</b>
              <div className="muted">{t("director.designation")}</div>
            </div>
            <Link to="/director-message" className="more">{L("read_more")}</Link>
          </div>
          <div className="right">
            <div className={`photo ${t("director.photo") ? "" : "ph-empty"}`} style={t("director.photo") ? { backgroundImage: `url(${t("director.photo")})` } : undefined} aria-label={t("director.name")} role="img" />
            <div className="news" aria-label={L("latest_updates")}>
              <div className="hd"><Icon name="megaphone" size={16} /> {L("latest_updates")}</div>
              <ul>
                {updates.map((u) => (
                  <li key={u.id}>{pick(u, "text")}<div className="d">{new Date(u.posted_on).toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric" })}</div></li>
                ))}
                {!updates.length && <li className="muted">—</li>}
              </ul>
            </div>
          </div>
        </div>

        {/* Research-centre tiles — smaller title, bigger picture (R1) */}
        <div className="rtiles">
          {centres.map((r) => (
            <div key={r.id} className="rtile">
              <div className="pic" style={{ backgroundImage: `url(${r.image_url})` }}>
                {r.trl && <span className="trl">{r.trl}</span>}
                <span className="chk"><Icon name="badge-check" size={16} /></span>
              </div>
              <div className="cap">
                <div className="t">{pick(r, "title")}</div>
                <Link to={r.link || "/about"} className="btn btn-primary btn-sm btn-block">{L("explore")}</Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Inputs & equipment categories — Animals / Feed / Veterinary / Equipment (R1 order) */}
      <section className="container" style={{ paddingBottom: 30 }}>
        <SectionHead blue kicker={t("inputs.kicker")} title={t("inputs.title")} sub={t("inputs.subtitle")}
          right={<Link to="/register?role=seller" className="btn btn-link">{T("Become Supplier")} <Icon name="external" /></Link>} />
        <div className="cat-tiles">
          {cats.filter((c) => c.slug !== "other").slice(0, 4).map((c) => (
            <Link key={c.slug} to={catTo(c.slug)} className="cat-tile">
              <span className="ic-sq"><Icon name={CAT_ICON[c.icon || ""] || "box"} /></span>
              <div className="n">{pick(c, "label")}</div>
              <div className="d">{pick(c, "description")}</div>
              <div className="c">{c.count} {L("items")} →</div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured animals — listed FIRST among catalogue rows (R1), no pedigree */}
      <section className="band sec">
        <div className="container">
          <SectionHead blue kicker={t("animals.kicker")} title={t("animals.title")} sub={t("animals.subtitle")}
            right={<Link to="/buy-animals" className="chip soft">{T("Filter by state:")} <b>{T("All Northern Region")}</b></Link>} />
          <div className="carousel">
            <button className="arr l" onClick={() => scroll(-1)} aria-label={T("Previous")}><Icon name="chevron-left" /></button>
            <div ref={rail} style={{ display: "grid", gridAutoFlow: "column", gridAutoColumns: "minmax(300px, 1fr)", gap: 18, overflowX: "auto", scrollSnapType: "x mandatory", paddingBottom: 6, scrollbarWidth: "none" }}>
              {animals.map((a) => <div key={a.id} style={{ scrollSnapAlign: "start" }}><AnimalCard a={a} variant="home" /></div>)}
              {!animals.length && <div className="empty">{T("No animals listed yet.")}</div>}
            </div>
            <button className="arr r" onClick={() => scroll(1)} aria-label={T("Next")}><Icon name="chevron-right" /></button>
          </div>
        </div>
      </section>

      {/* Then feed → veterinary → equipment (R1 order) */}
      {[
        { key: "feed", list: feed, title: cats.find((c) => c.slug === "feed") },
        { key: "veterinary", list: vet, title: cats.find((c) => c.slug === "veterinary") },
        { key: "equipment", list: equip, title: cats.find((c) => c.slug === "equipment") },
      ].map((row) => row.list.length > 0 && (
        <section key={row.key} className="container sec">
          <SectionHead blue title={row.title ? pick(row.title, "label") : row.key} sub={row.title?.description}
            right={<Link to={`/inputs?category=${row.key}`} className="btn btn-ghost btn-sm">{L("view_all")} <Icon name="arrow-right" /></Link>} />
          <div className="grid g4">{row.list.map((p) => <ProductCard key={p.id} p={p} onOrder={order} />)}</div>
        </section>
      ))}

      {/* Breed-purity certification band */}
      <section className="cert-band">
        <div className="container inner">
          <div className="pic" style={{ backgroundImage: `url(${t("cert.image")})` }}>
            <div className="cap"><small>{T("NDRI Clinical Audit Division")}</small>{T("Breed Inspection & Purity Confirmation")}</div>
          </div>
          <div>
            <div className="kicker hi">{t("cert.kicker")}</div>
            <h2>{t("cert.title")}</h2>
            <p>{t("cert.subtitle")}</p>
            <div className="tiles">
              <div className="tile">
                <span className="ic-sq"><Icon name="file-check" /></span>
                <b>{L("apply_cert")}</b><p>{T("Schedule on-farm physical and breed inspection for your dairy stock.")}</p>
                <Link to="/certification#apply" className="btn">{L("book_slot")} →</Link>
              </div>
              <div className="tile">
                <span className="ic-sq"><Icon name="activity" /></span>
                <b>{L("track_app")}</b><p>{T("Live status of inspection, breed evaluation and officer sign-off.")}</p>
                <Link to="/certification#track" className="btn">{L("track_id")} →</Link>
              </div>
              <div className="tile orange">
                <span className="ic-sq"><Icon name="qr" /></span>
                <b>{L("verify_qr")}</b><p>{T("Instantly authenticate any NDRI certificate issued to buyers or sellers.")}</p>
                <Link to="/certification#verify" className="btn">{L("verify_now")} →</Link>
              </div>
            </div>
            <div className="fine"><Icon name="shield-check" size={14} /> {t("cert.note")}</div>
          </div>
        </div>
      </section>

      {/* Sell band — last */}
      <section className="container sec">
        <div className="sell-band">
          <div>
            <div className="kicker hi">{t("sell.kicker")}</div>
            <h3>{t("sell.title")}</h3>
            <p>{t("sell.subtitle")}</p>
            <div className="pts">{sellPts.map((p) => <div key={p}><Icon name="check-circle" /> {p}</div>)}</div>
          </div>
          <div className="cta">
            <Link to="/register?role=seller" className="btn btn-orange">{L("register_seller")}</Link>
            <Link to="/register?role=seller" className="btn btn-light">{L("register_supplier")}</Link>
          </div>
        </div>
      </section>
    </Page>
  );
}
