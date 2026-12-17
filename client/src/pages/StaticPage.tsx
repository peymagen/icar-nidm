import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Page, Crumb, StatusChip, fmtDate } from "../components/Layout";
import Icon from "../components/Icon";
import { api } from "../api/client";
import { useContent, T } from "../content";
import { StaticPageRow } from "../types";

const RELATED: [string, string][] = [["/privacy", "Privacy Policy"], ["/terms", "Terms & Conditions"], ["/copyright", "Copyright Policy"], ["/hyperlinking", "Hyperlinking Policy"], ["/accessibility", "Accessibility Statement"], ["/disclaimer", "Disclaimer"], ["/help", "Help & Support"], ["/about-ndri", "About ICAR-NDRI"]];

/** Renders a CMS page from /api/pages/:slug. Body paragraphs are separated by blank lines; a line starting with "## " is a sub-heading, "- " a bullet. */
export function Prose({ body }: { body: string }) {
  const blocks = (body || "").split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  return (
    <div className="prose">
      {blocks.map((b, i) => {
        if (b.startsWith("## ")) return <h3 key={i}>{b.slice(3)}</h3>;
        if (b.split("\n").every((l) => l.startsWith("- "))) return <ul key={i}>{b.split("\n").map((l, j) => <li key={j}>{l.slice(2)}</li>)}</ul>;
        return <p key={i}>{b}</p>;
      })}
    </div>
  );
}

export default function StaticPage({ slug }: { slug: string }) {
  const { pick, t, lang } = useContent();
  const [row, setRow] = useState<StaticPageRow | null | "none">(null);
  useEffect(() => { setRow(null); api.get(`/pages/${slug}`).then((r) => setRow(r.data)).catch(() => setRow("none")); }, [slug]);

  if (row === "none") return <Page><Crumb items={[{ label: slug }]} /><div className="container sec"><div className="empty">{T("Page not found.")}</div></div></Page>;
  if (!row) return <Page><div className="loading">{T("Loading…")}</div></Page>;
  const title = pick(row, "title");
  return (
    <Page>
      <Crumb items={[{ label: title }]} status={row.updated_at ? <StatusChip icon="clock">{T("Last reviewed:")} {fmtDate(row.updated_at)}</StatusChip> : undefined} />
      <div className="container sec">
        <div className="two" style={{ gridTemplateColumns: "1fr 300px" }}>
          <article className="card pad">
            <h1 className="title-xl" style={{ fontSize: 28 }}>{title}{lang === "en" && row.title_hi && <span className="hi hi-annot" style={{ fontSize: 18, fontWeight: 600, marginLeft: 8 }}>({row.title_hi})</span>}</h1>
            <Prose body={pick(row, "body")} />
          </article>
          <aside className="col">
            <div className="card pad"><h3 className="row center gap8"><Icon name="list" className="blue" />  {T("Related Pages")}</h3>
              <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>{RELATED.filter(([to]) => to !== `/${slug}`).map(([to, l]) => <li key={to} style={{ padding: "7px 0", borderBottom: "1px solid var(--line)" }}><Link to={to} className="row between center">{T(l)}<Icon name="chevron-right" size={14} /></Link></li>)}</ul></div>
            <div className="ext-desk">
              <div className="t"><Icon name="headset" size={16} /> {t("extension.title", "NDRI Extension Desk")}</div>
              <p>{t("extension.text")}</p>
              <div className="ph"><div><div className="l">{T("Helpline")}</div><div className="n">{t("footer.helpline")}</div></div><span className="ic-sq"><Icon name="phone" /></span></div>
              <div className="hrs"><Icon name="clock" size={12} /> {t("footer.hours")}</div>
            </div>
          </aside>
        </div>
      </div>
    </Page>
  );
}
