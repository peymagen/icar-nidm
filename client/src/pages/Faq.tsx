import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Page, Crumb, StatusChip } from "../components/Layout";
import Icon from "../components/Icon";
import { api } from "../api/client";
import { useContent, T } from "../content";
import { Faq as FaqRow } from "../types";

export default function Faq() {
  const { pick, t } = useContent();
  const [rows, setRows] = useState<FaqRow[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [q, setQ] = useState("");
  useEffect(() => { api.get("/faqs").then((r) => { setRows(r.data); setOpen(r.data[0]?.id ?? null); }); }, []);
  const shown = rows.filter((f) => !q || `${f.question} ${f.answer} ${f.question_hi || ""}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <Page>
      <Crumb items={[{ label: "FAQs" }]} status={<StatusChip icon="info">{rows.length} questions</StatusChip>} />
      <div className="container sec" style={{ maxWidth: 900 }}>
        <div className="row between center wrap gap10 mb14">
          <div><h1 className="title-xl" style={{ fontSize: 28 }}>{T("Frequently Asked Questions")} <span className="hi hi-annot" style={{ fontSize: 18, fontWeight: 600 }}>(प्रश्नोत्तर)</span></h1><div className="muted">{T("Common questions from farmers, sellers and input suppliers.")}</div></div>
          <div className="inp-ic" style={{ width: 280 }}><Icon name="search" /><input className="input" placeholder={T("Search questions…")} value={q} onChange={(e) => setQ(e.target.value)} /></div>
        </div>
        {shown.map((f) => (
          <div key={f.id} className="faq-item">
            <button onClick={() => setOpen(open === f.id ? null : f.id)} aria-expanded={open === f.id}><span>{pick(f, "question")}</span><Icon name={open === f.id ? "minus" : "plus"} className="blue" /></button>
            {open === f.id && <div className="a">{pick(f, "answer")}</div>}
          </div>
        ))}
        {!shown.length && <div className="empty">{T("No matching questions.")}</div>}
        <div className="note mt18"><Icon name="headset" /><div>{T("Still need help? Call the toll-free helpline")} <b>{t("footer.helpline")}</b> ({t("footer.hours")}{T(") or")} <Link to="/contact">{T("write to us")}</Link>.</div></div>
      </div>
    </Page>
  );
}
