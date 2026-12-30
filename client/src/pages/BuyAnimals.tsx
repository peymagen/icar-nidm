import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Page, Crumb, StatusChip, Pager } from "../components/Layout";
import AnimalCard from "../components/AnimalCard";
import Icon from "../components/Icon";
import { api } from "../api/client";
import { useContent, T } from "../content";
import { Animal, Breed, Facets, Region } from "../types";

const STAGES = [{ v: "0-3", l: "0–3 months" }, { v: "4-7", l: "4–7 months" }, { v: "7+", l: "7 months onwards" }];
const YIELDS = [{ v: "10-15", l: "10L - 15L / day", min: 0, max: 15.99 }, { v: "16-20", l: "16L - 20L / day", min: 16, max: 20 }, { v: "20+", l: "20L+ / day (Elite High-Yield)", min: 20.01, max: 999 }];
const LIMIT = 8;

export default function BuyAnimals() {
  const [sp, setSp] = useSearchParams();
  const { t, L, pick } = useContent();
  const [data, setData] = useState<Animal[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [breedsList, setBreedsList] = useState<Breed[]>([]);
  const [regions, setRegions] = useState<Region[]>([]);
  const [facets, setFacets] = useState<Facets | null>(null);
  const [view, setView] = useState<"grid" | "list">("grid");

  const [type, setType] = useState(sp.get("type") || "");
  const [breeds, setBreeds] = useState<string[]>(sp.get("breed") ? sp.get("breed")!.split(",") : []);
  const [ageMin, setAgeMin] = useState(1);
  const [ageMax, setAgeMax] = useState(16);
  const [calvings, setCalvings] = useState("");
  const [stage, setStage] = useState("");
  const [minPeak, setMinPeak] = useState("");
  const [yieldBand, setYieldBand] = useState("");
  const [pureBreed, setPureBreed] = useState(false);
  const [state, setState] = useState("");
  const [maxPrice, setMaxPrice] = useState<number | "">("");
  const [sort, setSort] = useState("yield");
  const [page, setPage] = useState(1);
  const q = sp.get("q") || "";

  useEffect(() => {
    api.get("/breeds").then((r) => setBreedsList(r.data));
    api.get("/regions").then((r) => setRegions(r.data));
    api.get("/animals/facets").then((r) => setFacets(r.data));
  }, []);

  const params = useMemo(() => {
    const yb = YIELDS.find((y) => y.v === yieldBand);
    return {
      type: type || undefined,
      breed: breeds.length ? breeds.join(",") : undefined,
      ageMin, ageMax,
      calvings: calvings || undefined,
      stage: stage || undefined,
      minPeak: minPeak || undefined,
      minYield: yb ? yb.min : undefined,
      maxYield: yb ? yb.max : undefined,
      pureBreed: pureBreed ? 1 : undefined,
      state: state || undefined,
      maxPrice: maxPrice || undefined,
      q: q || undefined,
      sort, page, limit: LIMIT,
    };
  }, [type, breeds, ageMin, ageMax, calvings, stage, minPeak, yieldBand, pureBreed, state, maxPrice, q, sort, page]);

  function load() {
    setLoading(true);
    api.get("/animals", { params }).then((r) => { setData(r.data.data); setTotal(r.data.total); }).finally(() => setLoading(false));
  }
  // Checkbox / select / quick-toggle changes apply instantly; range sliders apply on release.
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [sort, page, q, type, pureBreed, yieldBand, stage, breeds, calvings, state]);
  // Commit range-slider / numeric changes on release: reset to page 1 (lets the effect reload) or reload in place.
  function applyNow() { if (page !== 1) setPage(1); else load(); }

  const toggleBreed = (b: string) => { setBreeds((x) => (x.includes(b) ? x.filter((v) => v !== b) : [...x, b])); setPage(1); };
  function reset() {
    setType(""); setBreeds([]); setAgeMin(1); setAgeMax(16); setCalvings(""); setStage(""); setMinPeak("");
    setYieldBand(""); setPureBreed(false); setState(""); setMaxPrice(""); setPage(1); setSp({});
  }
  const states = Array.from(new Set(regions.map((r) => r.state)));
  const priceMax = facets?.maxPrice || 250000;

  const applied: { l: string; clear: () => void }[] = [];
  if (type) applied.push({ l: `Type: ${type}`, clear: () => setType("") });
  if (breeds.length) applied.push({ l: `Breed: ${breeds.join(", ")}`, clear: () => setBreeds([]) });
  if (yieldBand) applied.push({ l: `${T("Yield:")} ${T(YIELDS.find((y) => y.v === yieldBand)?.l || "")}`, clear: () => setYieldBand("") });
  if (stage) applied.push({ l: `${T("Stage:")} ${T(STAGES.find((s) => s.v === stage)?.l || "")}`, clear: () => setStage("") });
  if (pureBreed) applied.push({ l: L("pure_breed"), clear: () => setPureBreed(false) });
  if (state) applied.push({ l: state, clear: () => setState("") });
  if (q) applied.push({ l: `“${q}”`, clear: () => setSp({}) });

  return (
    <Page>
      <Crumb items={[{ label: L("nav.buy") }]} status={<StatusChip>{T("ICAR-NDRI Live Service")}</StatusChip>} />
      <div className="container sec">
        <div className="shop">
          {/* ---------------- Filters ---------------- */}
          <aside className="card filters">
            <div className="hd">
              <h3><Icon name="filter" size={16} />  {T("Filter Registry")}</h3>
              <a onClick={reset}>{L("reset")}</a>
            </div>

            <div className="fgroup">
              <div className="t">{T("Animal Type")} <span className="hi hi-annot">(पशु वर्ग)</span></div>
              <div className="seg">
                {[["", "All Livestock"], ["cow", "Cows (गाय)"], ["buffalo", "Buffaloes (भैंस)"], ["heifer", "Heifers (बाछी)"]].map(([v, l]) => (
                  <span key={v} className={`chip ${type === v ? "active" : ""}`} onClick={() => { setType(v); setPage(1); }}>{T(l)}</span>
                ))}
              </div>
            </div>

            <div className="fgroup">
              <div className="t">{T("Registered Breed")} <span className="hi hi-annot">(नस्ल)</span></div>
              <div style={{ maxHeight: 190, overflow: "auto" }}>
                {breedsList.map((b) => (
                  <label key={b.id} className="check">
                    <input type="checkbox" checked={breeds.includes(b.name)} onChange={() => toggleBreed(b.name)} />
                    {pick(b, "name")} <span className="hi hi-annot muted xs">({b.name_hi})</span>
                    <span className="cnt">{b.count}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="fgroup">
              <div className="t">{T("Age Range")} <small>{ageMin} - {ageMax}  {T("Yrs")}</small></div>
              <input type="range" min={1} max={16} value={ageMin} onChange={(e) => setAgeMin(Math.min(+e.target.value, ageMax))} onMouseUp={applyNow} onTouchEnd={applyNow} onKeyUp={applyNow} aria-label={T("Minimum age")} />
              <input type="range" min={1} max={16} value={ageMax} onChange={(e) => setAgeMax(Math.max(+e.target.value, ageMin))} onMouseUp={applyNow} onTouchEnd={applyNow} onKeyUp={applyNow} aria-label={T("Maximum age")} />
              <div className="range-lbls"><span>{T("1 Yr")}</span><span>{T("8 Yrs")}</span><span>{T("16 Yrs")}</span></div>
            </div>

            <div className="fgroup">
              <div className="t">{L("calvings")} <span className="hi hi-annot">(ब्यांत)</span></div>
              <select className="input" value={calvings} onChange={(e) => { setCalvings(e.target.value); setPage(1); }}>
                <option value="">{T("Any (1 – 12)")}</option>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>

            <div className="fgroup">
              <div className="t">{T("Daily Milk Yield")} <span className="hi hi-annot">(दूध क्षमता/दिन)</span></div>
              {YIELDS.map((y) => (
                <label key={y.v} className="check">
                  <input type="radio" name="yield" checked={yieldBand === y.v} onChange={() => { setYieldBand(y.v); setPage(1); }} />
                  {T(y.l)}<span className="cnt">{facets?.yields?.[y.v] ?? 0}</span>
                </label>
              ))}
              {yieldBand && <a className="xs" style={{ cursor: "pointer" }} onClick={() => setYieldBand("")}>{T("Clear")}</a>}
            </div>

            <div className="fgroup">
              <div className="t">{L("peak_yield")} <small>{T("min L/day")}</small></div>
              <input className="input" type="number" min={0} value={minPeak} onChange={(e) => setMinPeak(e.target.value)} onBlur={applyNow} onKeyDown={(e) => { if (e.key === "Enter") applyNow(); }} placeholder="e.g. 18" />
            </div>

            <div className="fgroup">
              <div className="t">{L("lactation_stage")} <span className="hi hi-annot">(ब्यात)</span></div>
              <div className="seg three">
                {STAGES.map((s) => (
                  <span key={s.v} className={`chip ${stage === s.v ? "active" : ""}`} onClick={() => { setStage(stage === s.v ? "" : s.v); setPage(1); }}>{T(s.l)}</span>
                ))}
              </div>
            </div>

            <div className="fgroup" style={{ background: "var(--blue-50)" }}>
              <label className="check" style={{ alignItems: "flex-start" }}>
                <input type="checkbox" checked={pureBreed} onChange={(e) => { setPureBreed(e.target.checked); setPage(1); }} style={{ marginTop: 3 }} />
                <span><b><Icon name="shield-check" className="blue" /> {L("pure_breed")}</b>
                  <div className="xs muted">{T("Issued by ICAR-NDRI Karnal after physical breed evaluation")}</div></span>
                <span className="cnt">{facets?.pure ?? 0}</span>
              </label>
            </div>

            <div className="fgroup">
              <div className="t">{T("State / District")}</div>
              <select className="input" value={state} onChange={(e) => { setState(e.target.value); setPage(1); }}>
                <option value="">{T("All Northern Dairy Hubs")}</option>
                {states.map((s) => <option key={s} value={s}>{s} {facets?.states?.[s] ? `(${facets.states[s]})` : ""}</option>)}
              </select>
            </div>

            <div className="fgroup">
              <div className="t">{T("Budget Range")} <small>₹{(facets?.minPrice || 30000).toLocaleString("en-IN")} – ₹{Number(maxPrice || priceMax).toLocaleString("en-IN")}</small></div>
              <input type="range" min={facets?.minPrice || 30000} max={priceMax} step={1000} value={maxPrice || priceMax} onChange={(e) => setMaxPrice(+e.target.value)} onMouseUp={applyNow} onTouchEnd={applyNow} onKeyUp={applyNow} aria-label={T("Maximum price")} />
              <div className="range-lbls"><span>₹{(facets?.minPrice || 30000).toLocaleString("en-IN")}</span><span>₹{Math.round(((facets?.minPrice || 30000) + priceMax) / 2).toLocaleString("en-IN")}</span><span>₹{priceMax.toLocaleString("en-IN")}+</span></div>
            </div>
          </aside>

          {/* ---------------- Results ---------------- */}
          <section>
            <div className="card results-head">
              <div>
                <h2>{t("buy.title")} <span className="pill-count">{total} {L("available")}</span></h2>
                <div className="sub">{t("buy.subtitle")}</div>
              </div>
              <div className="row center gap10">
                <select className="input" style={{ width: 230 }} value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} aria-label={T("Sort")}>
                  <option value="yield">{T("Sort: Milk Yield (Highest First)")}</option>
                  <option value="recent">{T("Sort: Recently Listed")}</option>
                  <option value="price_low">{T("Sort: Price (Low → High)")}</option>
                  <option value="price_high">{T("Sort: Price (High → Low)")}</option>
                </select>
                <span className="view-tg">
                  <button className={view === "grid" ? "on" : ""} onClick={() => setView("grid")} aria-label={T("Grid view")}><Icon name="grid" size={15} /></button>
                  <button className={view === "list" ? "on" : ""} onClick={() => setView("list")} aria-label={T("List view")}><Icon name="list" size={15} /></button>
                </span>
              </div>
            </div>

            {applied.length > 0 && (
              <div className="applied">
                <span className="lbl">{T("Applied Filters:")}</span>
                {applied.map((a, i) => <span key={i} className="chip soft" onClick={a.clear}>{a.l} <Icon name="x" size={12} className="x" /></span>)}
                <a className="clear" onClick={reset}>{L("clear_all")}</a>
              </div>
            )}

            {loading ? <div className="loading">{T("Loading animals…")}</div> :
              data.length ? (
                <div className={view === "grid" ? "grid g2" : "col"} style={{ marginTop: applied.length ? 0 : 16 }}>
                  {data.map((a) => <AnimalCard key={a.id} a={a} list={view === "list"} />)}
                </div>
              ) : <div className="empty">{T("No animals match these filters.")}</div>}

            <div className="card mt18">
              <Pager page={page} total={total} limit={LIMIT} onChange={setPage} label={T("Registered Animals")} />
            </div>
          </section>
        </div>
      </div>
    </Page>
  );
}
