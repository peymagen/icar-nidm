import { useState } from "react";
import { Link } from "react-router-dom";
import { Product } from "../types";
import { money } from "./Layout";
import Icon from "./Icon";
import { useContent, T } from "../content";

export function Stars({ r, n }: { r: number; n?: number }) {
  const full = Math.round(Number(r));
  return (
    <span className="small" title={`${r} / 5`}>
      <span className="rating">{"★".repeat(full)}<span style={{ color: "#d6dde3" }}>{"★".repeat(5 - full)}</span></span>
      {" "}<b>{Number(r).toFixed(1)}</b>{n != null && <span className="muted xs"> ({n})</span>}
    </span>
  );
}

/**
 * Input / machinery product card (Figma). Per Round-1 there is NO cart:
 * quantity stepper + "Order Now" goes straight to checkout with this product.
 */
export default function ProductCard({ p, onOrder }: { p: Product; onOrder: (p: Product, qty: number) => void }) {
  const { L, pick } = useContent();
  const [qty, setQty] = useState(1);
  const img = p.image_url || "/assets/img/p-bypass-fat.svg";
  const off = p.mrp && p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
  const ribbon = p.category === "feed" ? "High Milk Fat Enhancer" : p.category === "veterinary" ? "Lab Certified" : p.category === "equipment" ? "Durable Build" : "Farm Essential";
  return (
    <div className="pcard">
      <div className="ph">
        <Link to={`/inputs/${p.id}`} aria-label={pick(p, "name")}><img src={img} alt={p.name} loading="lazy" /></Link>
        <span className="tl tag tag-solid">{T(ribbon)}</span>
        {off > 0 && <span className="tr tag tag-orange">{off}{T("% OFF")}</span>}
      </div>
      <div className="body">
        <div className="brand"><span>{T("Brand:")} <b>{p.brand}</b></span><Stars r={p.rating} n={p.rating_count} /></div>
        <h3 className="nm"><Link to={`/inputs/${p.id}`} className="pcard-link">{pick(p, "name")}</Link></h3>
        {p.description && <div className="desc">{pick(p, "description")}</div>}
        <div className="batch"><span>{T("Batch:")} <b>{p.batch}</b></span><span>{p.stock > 0 ? `${p.stock} ${T("in stock")}` : T("Out of stock")}</span></div>
        <div className="pr">
          <span className="price">{money(p.price)}</span>
          {off > 0 ? <><span className="strike">{money(p.mrp)}</span><span className="save">{T("Save")} {money((p.mrp || 0) - p.price)}</span></> : null}
          <span className="xs muted" style={{ marginLeft: "auto" }}>/ {pick(p, "unit")}</span>
        </div>
        <div className="buy">
          <span className="qty">
            <button onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label={T("Decrease")}>−</button>
            <span>{qty}</span>
            <button onClick={() => setQty((q) => Math.min(p.stock || 99, q + 1))} aria-label={T("Increase")}>+</button>
          </span>
          <button className="btn btn-primary flex1" disabled={p.stock <= 0} onClick={() => onOrder(p, qty)}>
            <Icon name="shopping-bag" /> {L("order_now")}
          </button>
        </div>
      </div>
    </div>
  );
}
