import { ReactNode, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import Header from "./Header";
import Footer from "./Footer";
import Icon from "./Icon";
import Seo from "./Seo";
import { useContent, T, locale } from "../content";

export function Page({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0 }); }, [pathname]);
  return (
    <>
      <a href="#main" className="skip-link">{T("Skip to main content")}</a>
      <Header />
      <main id="main" tabIndex={-1}>{children}</main>
      <Footer />
    </>
  );
}

export interface CrumbItem { label: ReactNode; to?: string }

/** Light-blue breadcrumb bar with optional status chips on the right (Figma). */
export function Crumb({ items, status, desc, canonicalPath }: { items: CrumbItem[]; status?: ReactNode; desc?: string; canonicalPath?: string }) {
  const { L } = useContent();
  // Browser-tab title follows the last crumb label and the language toggle, via <Seo>:
  // "साइटमैप · धेनुहाट" / "Sitemap · DHENUHAAT". Non-string labels fall back to brand · tagline.
  const last = items.length ? items[items.length - 1].label : "";
  const pageTitle = typeof last === "string" ? last : undefined;
  return (
    <>
    <Seo title={pageTitle} description={desc} canonicalPath={canonicalPath} />
    <div className="crumb">
      <div className="container">
        <div className="path">
          <Link to="/" className="row center gap4" style={{ gap: 4 }}><Icon name="home" size={14} /> {L("nav.home")}</Link>
          {items.map((c, i) => (
            <span key={i} className="row center" style={{ gap: 6 }}>
              <span className="sep"><Icon name="chevron-right" size={12} /></span>
              {i === items.length - 1 || !c.to ? <b>{typeof c.label === "string" ? T(c.label) : c.label}</b> : <Link to={c.to}>{typeof c.label === "string" ? T(c.label) : c.label}</Link>}
            </span>
          ))}
        </div>
        {status && <div className="status">{status}</div>}
      </div>
    </div>
    </>
  );
}

export function StatusChip({ icon = "shield-check", children }: { icon?: string; children: ReactNode }) {
  return <span className="chip-status"><Icon name={icon} size={13} />{children}</span>;
}

export function money(n?: number | string | null) {
  if (n == null || n === "") return "—";
  return "₹" + Number(n).toLocaleString("en-IN");
}

export function fmtDate(d?: string | null, opts: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short", year: "numeric" }, loc?: string) {
  if (!d) return "—";
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return String(d);
  return dt.toLocaleDateString(loc || locale(), opts);
}

export function daysLeft(expires?: string | null) {
  if (!expires) return 0;
  return Math.ceil((new Date(expires).getTime() - Date.now()) / 86400000);
}

export function StatCard({ label, value, unit, foot, icon = "activity", tone = "", children, onClick }:
  { label: ReactNode; value: ReactNode; unit?: ReactNode; foot?: ReactNode; icon?: string; tone?: string; children?: ReactNode; onClick?: () => void }) {
  return (
    <div className={`stat${onClick ? " stat-clickable" : ""}`} onClick={onClick} role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } } : undefined}>
      <div className="lbl">{label}</div>
      <div className="num">{value}{unit && <small>{unit}</small>}</div>
      {foot && <div className="ft">{foot}</div>}
      <span className={`ic-sq ${tone}`}><Icon name={icon} /></span>
      {children}
    </div>
  );
}

export function Pager({ page, total, limit, onChange, label }: { page: number; total: number; limit: number; onChange: (p: number) => void; label?: string }) {
  const pages = Math.max(1, Math.ceil(total / limit));
  const from = total ? (page - 1) * limit + 1 : 0;
  const to = Math.min(total, page * limit);
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n <= 3 || n === pages || Math.abs(n - page) <= 1);
  return (
    <div className="pager">
      <span>{T("Showing")} <b>{from} - {to}</b> {T("of")} <b>{total}</b> {label ? T(label) : T("records")}</span>
      <div className="pg">
        <button disabled={page <= 1} onClick={() => onChange(page - 1)}>{T("Prev")}</button>
        {nums.map((n, i) => (
          <span key={n} className="row center" style={{ gap: 6 }}>
            {i > 0 && nums[i - 1] !== n - 1 && <span className="muted">…</span>}
            <button className={n === page ? "on" : ""} onClick={() => onChange(n)}>{n}</button>
          </span>
        ))}
        <button disabled={page >= pages} onClick={() => onChange(page + 1)}>{T("Next")}</button>
      </div>
    </div>
  );
}

export function Tabs<T extends string>({ value, onChange, items, big }: { value: T; onChange: (v: T) => void; items: { v: T; l: ReactNode; n?: number }[]; big?: boolean }) {
  return (
    <div className={`tabs ${big ? "big" : ""}`}>
      {items.map((it) => (
        <button key={it.v} className={value === it.v ? "on" : ""} onClick={() => onChange(it.v)}>
          {typeof it.l === "string" ? T(it.l) : it.l}{it.n != null && <span className="pill-count">{it.n}</span>}
        </button>
      ))}
    </div>
  );
}

export function SectionHead({ kicker, title, sub, right, blue }: { kicker?: ReactNode; title: ReactNode; sub?: ReactNode; right?: ReactNode; blue?: boolean }) {
  return (
    <div className="sec-h">
      <div>
        {kicker && <div className={`kicker ${blue ? "" : "green"} hi`}>{kicker}</div>}
        <h2 className={blue ? "blue" : ""} style={{ fontSize: 26, color: blue ? "var(--blue)" : undefined }}>{title}</h2>
        {sub && <div className="sec-sub mb0">{sub}</div>}
      </div>
      {right}
    </div>
  );
}

export const animalFallback = (t?: string) => (t === "buffalo" ? "/assets/img/buffalo-murrah.jpg" : "/assets/img/cow-sahiwal.jpg");
