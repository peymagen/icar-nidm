import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Page, Crumb, StatusChip, fmtDate } from "../components/Layout";
import Icon from "../components/Icon";
import { api } from "../api/client";
import { useContent, T } from "../content";
import { KmsResource } from "../types";
import { Prose } from "./StaticPage";

const KIND_LABEL: Record<string, string> = { blog: "Blog", audio: "Audio Advisory", video: "Video", guide: "Research & Guidelines" };

/**
 * A single KMS article page (/kms/:slug). Content — title, hero image and body —
 * is served from the `kms_resources` table (GET /api/kms/:slug); the homepage
 * research-centre tiles link here. Falls back to a "not found" card for an
 * unknown slug and to the external `url` for resources without an on-site body.
 */
export default function KmsArticle() {
  const { slug = "" } = useParams();
  const { pick, t, lang } = useContent();
  const [row, setRow] = useState<KmsResource | null | "none">(null);
  const [more, setMore] = useState<KmsResource[]>([]);

  useEffect(() => {
    setRow(null);
    api.get(`/kms/${slug}`).then((r) => setRow(r.data)).catch(() => setRow("none"));
    api.get("/kms").then((r) => setMore(r.data)).catch(() => {});
  }, [slug]);

  if (row === "none")
    return (
      <Page>
        <Crumb items={[{ label: "Knowledge Management Section (KMS)", to: "/kms" }, { label: T("Article") }]} />
        <div className="container sec"><div className="empty">{T("This article is not available.")} <Link to="/kms">{T("Browse all resources")}</Link></div></div>
      </Page>
    );
  if (!row) return <Page><div className="loading">{T("Loading…")}</div></Page>;

  const title = pick(row, "title");
  const body = pick(row, "body");
  const related = more.filter((r) => r.slug && r.slug !== row.slug).slice(0, 5);

  return (
    <Page>
      <Crumb
        items={[{ label: "Knowledge Management Section (KMS)", to: "/kms" }, { label: title }]}
        canonicalPath={`/kms/${slug}`}
        desc={pick(row, "description")}
        status={row.published_on ? <StatusChip icon="calendar">{fmtDate(row.published_on)}</StatusChip> : undefined}
      />
      <div className="container sec">
        <div className="two" style={{ gridTemplateColumns: "1fr 300px" }}>
          <article className="card pad">
            <span className="tag tag-blue caps" style={{ marginBottom: 10 }}>{T(KIND_LABEL[row.kind] || "Blog")}</span>
            <h1 className="title-xl" style={{ fontSize: 28 }}>
              {title}
              {lang === "en" && row.title_hi && <span className="hi hi-annot" style={{ fontSize: 18, fontWeight: 600, marginLeft: 8 }}>({row.title_hi})</span>}
            </h1>
            {row.published_on && <div className="muted mb10"><Icon name="calendar" size={14} /> {fmtDate(row.published_on)}</div>}
            {row.image_url && (
              <img src={row.image_url} alt={title} className="kms-hero" loading="lazy"
                style={{ width: "100%", height: "auto", borderRadius: 12, margin: "4px 0 18px", objectFit: "cover", aspectRatio: "16 / 9" }} />
            )}
            {body ? <Prose body={body} /> : (
              <p className="muted">
                {pick(row, "description")}{" "}
                {row.url && row.url !== "#" && <a href={row.url} target="_blank" rel="noreferrer">{T("Open resource")} <Icon name="external" size={12} /></a>}
              </p>
            )}
            <div className="row gap10 mt18 wrap">
              <Link to="/kms" className="btn btn-ghost btn-sm"><Icon name="arrow-left" size={14} /> {T("Back to KMS")}</Link>
              {row.url && row.url !== "#" && <a className="btn btn-ghost btn-sm" href={row.url} target="_blank" rel="noreferrer">{T("Open resource")} <Icon name="external" size={12} /></a>}
            </div>
          </article>

          <aside className="col">
            {related.length > 0 && (
              <div className="card pad">
                <h3 className="row center gap8"><Icon name="bookmark" className="blue" /> {T("More from KMS")}</h3>
                <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                  {related.map((r) => (
                    <li key={r.id} style={{ padding: "7px 0", borderBottom: "1px solid var(--line)" }}>
                      <Link to={`/kms/${r.slug}`} className="row between center">{pick(r, "title")}<Icon name="chevron-right" size={14} /></Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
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
