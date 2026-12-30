import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Page, Crumb, StatusChip, fmtDate } from "../components/Layout";
import Icon from "../components/Icon";
import { api } from "../api/client";
import { useContent, T } from "../content";
import { KmsResource, StaticPageRow } from "../types";
import { Prose } from "./StaticPage";

const KIND: Record<string, [string, string, string]> = {
  blog: ["file-text", "Blogs & Articles", "लेख"], audio: ["headset", "Audio Advisories", "ऑडियो"], video: ["video", "Video Library", "वीडियो"], guide: ["bookmark", "Research & Guidelines", "दिशानिर्देश"],
};

export default function About({ kms = false }: { kms?: boolean }) {
  const { pick, t } = useContent();
  const [page, setPage] = useState<StaticPageRow | null>(null);
  const [res, setRes] = useState<KmsResource[]>([]);
  const [kind, setKind] = useState("");
  useEffect(() => {
    if (kms) api.get("/kms").then((r) => setRes(r.data));
    else api.get("/pages/about").then((r) => setPage(r.data)).catch(() => null);
  }, [kms]);

  if (kms) {
    const kinds = Object.keys(KIND);
    const shown = res.filter((r) => !kind || r.kind === kind);
    return (
      <Page>
        <Crumb items={[{ label: T("Knowledge Management Section (KMS)") }]} status={<StatusChip icon="bookmark">{res.length} {T("resources")}</StatusChip>} />
        <div className="container sec">
          <div className="row between center wrap gap10 mb14">
            <div><h1 className="title-xl" style={{ fontSize: 28 }}>{T("Knowledge Management Section")} <span className="hi hi-annot" style={{ fontSize: 18, fontWeight: 600 }}>(ज्ञान प्रबंधन)</span></h1><div className="muted">{T("Blogs, audio advisories, videos and ICAR-NDRI guidelines on dairy farming and breed management.")}</div></div>
            <div className="seg"><button className={!kind ? "on" : ""} onClick={() => setKind("")}>{T("All")}</button>{kinds.map((k) => <button key={k} className={kind === k ? "on" : ""} onClick={() => setKind(k)}>{T(KIND[k][1])}</button>)}</div>
          </div>
          <div className="grid g4 mb18">
            {kinds.map((k) => <button key={k} className={`card pad kms-card tac col center ${kind === k ? "tint" : ""}`} style={{ cursor: "pointer", alignItems: "center" }} onClick={() => setKind(kind === k ? "" : k)}><span className="ic-sq solid lg"><Icon name={KIND[k][0]} /></span><div><h4>{T(KIND[k][1])} <span className="hi muted hi-annot" style={{ fontWeight: 500 }}>({KIND[k][2]})</span></h4><p>{res.filter((r) => r.kind === k).length} {T("items")}</p></div></button>)}
          </div>
          <div className="grid g3">
            {shown.map((r) => (
              <div key={r.id} className="card pad kms-card">
                <span className="ic-sq"><Icon name={KIND[r.kind]?.[0] || "file-text"} /></span>
                <div className="flex1"><span className="tag tag-blue caps" style={{ marginBottom: 6 }}>{T(KIND[r.kind]?.[1] || "")}</span><h4>{pick(r, "title")}</h4><p>{pick(r, "description")}</p>
                  <div className="row between center"><span className="xs muted">{r.published_on ? fmtDate(r.published_on) : ""}</span>{r.slug ? <Link className="btn btn-ghost btn-xs" to={`/kms/${r.slug}`}>{T("Read")} <Icon name="arrow-right" size={12} /></Link> : r.url && <a className="btn btn-ghost btn-xs" href={r.url} target="_blank" rel="noreferrer">{r.kind === "video" ? T("Watch") : r.kind === "audio" ? T("Listen") : T("Read")} <Icon name="external" size={12} /></a>}</div></div>
              </div>
            ))}
            {!shown.length && <div className="empty" style={{ gridColumn: "1/-1" }}>{T("No resources published yet.")}</div>}
          </div>
          <div className="note mt18"><Icon name="info" /><div>{T("Looking for a specific topic? See the")} <Link to="/faq">{T("FAQs")}</Link>  {T("or call")} <b>{t("footer.helpline")}</b>.</div></div>
        </div>
      </Page>
    );
  }

  return (
    <Page>
      <Crumb items={[{ label: page ? pick(page, "title") : T("About") }]} />
      <div className="container sec">
        <div className="two" style={{ gridTemplateColumns: "1fr 320px" }}>
          <article className="card pad">
            <div className="row center gap10 mb10"><img src="/assets/img/logo-mark.png" alt="" style={{ width: 64, height: 64 }} /><div><h1 className="title-xl mb0" style={{ fontSize: 28 }}>{page?.title || t("portal.name")}</h1><div className="hi muted">{page?.title_hi || t("portal.tagline")}</div></div></div>
            {page ? <Prose body={pick(page, "body")} /> : <div className="loading">{T("Loading…")}</div>}
          </article>
          <aside className="col">
            <div className="card pad"><h3 className="row center gap8"><Icon name="list" className="blue" />  {T("Information & Policies")}</h3>
              <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                {[["/about-ndri", "About ICAR-NDRI"], ["/kms", "Knowledge Management (KMS)"], ["/faq", "FAQs"], ["/privacy", "Privacy Policy"], ["/terms", "Terms & Conditions"], ["/accessibility", "Accessibility Statement"], ["/hyperlinking", "Hyperlinking Policy"], ["/copyright", "Copyright Policy"], ["/disclaimer", "Disclaimer"], ["/contact", "Contact Us"]].map(([to, l]) => <li key={to} style={{ padding: "7px 0", borderBottom: "1px solid var(--line)" }}><Link to={to} className="row between center">{T(l)}<Icon name="chevron-right" size={14} /></Link></li>)}
              </ul></div>
            <div className="card pad tint"><b>{t("footer.about")}</b><div className="xs muted mt6">{t("footer.address")}</div></div>
          </aside>
        </div>
      </div>
    </Page>
  );
}
