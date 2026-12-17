import { Link } from "react-router-dom";
import { Animal } from "../types";
import { money, animalFallback } from "./Layout";
import Icon from "./Icon";
import { useContent, T } from "../content";

const STAGE: Record<string, string> = { "0-3": "0–3 months", "4-7": "4–7 months", "7+": "7+ months" };
const ord = (n: number) => (n === 1 ? "1st" : n === 2 ? "2nd" : n === 3 ? "3rd" : `${n}th`);

/**
 * Animal card in the Figma style.
 * variant "home": compact card with orange price badge on the photo (homepage carousel).
 * variant "grid": large listing card with farmer / location / clearance lines (Buy Animals).
 * Per Round-1: NO pedigree info. Stats = Milk Yield/day, Lactation Yield, Age.
 */
export default function AnimalCard({ a, variant = "grid", list = false }: { a: Animal; variant?: "home" | "grid"; list?: boolean }) {
  const { L, pick, M } = useContent();
  const img = a.photo_url || animalFallback(a.animal_type);
  const typeHi = a.animal_type === "buffalo" ? "भैंस" : a.animal_type === "heifer" ? "बाछी" : "गाय";
  const age = `${a.age_years}${a.age_months ? "." + Math.round((a.age_months / 12) * 10) : ""} ${T("Yrs")}`;

  if (variant === "home") {
    return (
      <div className="acard">
        <div className="ph">
          <img src={img} alt={a.title} loading="lazy" />
          <div className="tl">
            <span className="tag tag-solid"><Icon name="badge-check" /> {L("verified_seller")}</span>
            {a.ear_tag && <span className="tag tag-dark">{T("Tag: #")}{a.ear_tag}</span>}
          </div>
          <div className="br"><span className="tag tag-orange" style={{ fontSize: 13, padding: "5px 10px" }}>{money(a.price)}</span></div>
        </div>
        <div className="body">
          <div className="hrow">
            <span className="hi">{a.title_hi || `${a.breed} ${typeHi}`}</span>
            <span className="par">{T("Parity")} {ord(a.calvings)}</span>
          </div>
          <h3 className="nm">{pick(a, "title")}</h3>
          {a.description && <div className="desc">{pick(a, "description").slice(0, 90)}{pick(a, "description").length > 90 ? "…" : ""}</div>}
          <div className="specs">
            <div><div className="k">{L("milk_yield")}</div><div className="v">{Number(a.milk_yield_day)} <small>{T("L/day")}</small></div></div>
            <div><div className="k">{L("lactation_yield")}</div><div className="v">{Number(a.lactation_yield).toLocaleString("en-IN")} <small>kg</small></div></div>
            <div><div className="k">{L("age")}</div><div className="v">{age}</div></div>
          </div>
          <div className="checks">
            {a.ndri_pure_breed ? <div><Icon name="check-circle" /> {L("pure_breed")}</div> : null}
            {a.vaccination && <div><Icon name="check-circle" /> {M(a.vaccination)}</div>}
            {a.health_status && !a.vaccination && <div><Icon name="check-circle" /> {M(a.health_status)}</div>}
          </div>
          <div className="actions">
            <Link to={`/animals/${a.id}`} className="btn btn-primary">{L("view_enquire")}</Link>
            <Link to={`/animals/${a.id}`} className="btn btn-ghost btn-icon" aria-label={T("Compare")}><Icon name="sliders" /></Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`acard ${list ? "list" : ""}`}>
      <div className="ph">
        <img src={img} alt={a.title} loading="lazy" />
        <div className="tl">
          {a.ndri_pure_breed ? <span className="tag tag-solid"><Icon name="shield-check" /> {L("pure_breed")}</span>
            : a.in_deal ? <span className="tag tag-orange"><Icon name="sparkle" /> {L("express_deal")}</span>
            : <span className="tag tag-solid"><Icon name="badge-check" /> {L("verified_seller")}</span>}
          {a.ear_tag && <span className="tag tag-white">{T("Tag:")} {a.ear_tag}</span>}
        </div>
        <div className="tr"><label className="tag tag-white" style={{ cursor: "pointer" }}><input type="checkbox" style={{ margin: 0, marginRight: 4 }} />  {T("Compare")}</label></div>
        <div className="bl"><span className="tag tag-dark">{L("lactation_stage")}: {T(STAGE[a.lactation_stage] || a.lactation_stage)} · {ord(a.calvings)}  {T("Calver")}</span></div>
      </div>
      <div className="body">
        <div className="row between start">
          <div>
            <h3 className="nm">{pick(a, "title")}</h3>
            <div className="xs muted"><span className="hi">{a.title_hi || `${a.breed} ${typeHi}`}</span> · {T(a.breed)}{a.sire_id_ref ? ` · ${T("Sire:")} ${a.sire_id_ref}` : ""}</div>
          </div>
          <div className="tar">
            <div className="price">{money(a.price)}</div>
            <div className="xxs muted">{a.in_deal ? T("Express Deal Price") : T("Direct Seller Price")}</div>
          </div>
        </div>
        <div className="specs blue">
          <div><div className="k">{L("milk_yield")}</div><div className="v">{Number(a.milk_yield_day)} <small>{T("L/day")}</small></div></div>
          <div><div className="k">{L("lactation_yield")}</div><div className="v">{Number(a.lactation_yield).toLocaleString("en-IN")} <small>kg</small></div></div>
          <div><div className="k">{L("age")}</div><div className="v">{age}</div></div>
        </div>
        <div className="seller">
          <div><Icon name="user" /><b>{a.farm_name || a.seller_name}</b>{a.breed_purity_certified ? <span className="tag tag-blue">{T("Certified Breeder")}</span> : <span className="tag tag-grey">{T("Direct Breeder")}</span>}</div>
          <div><Icon name="map-pin" />{T(a.district)}, {T(a.state)}</div>
          {(a.health_status || a.vaccination) && <div className="ok"><Icon name="shield-check" className="ok" />{M(a.health_status || a.vaccination)}</div>}
        </div>
        <div className="actions">
          <Link to={`/animals/${a.id}`} className="btn btn-primary">{L("view")}</Link>
          <Link to={`/animals/${a.id}#enquire`} className="btn btn-outline">{L("send_enquiry")}</Link>
        </div>
      </div>
    </div>
  );
}
