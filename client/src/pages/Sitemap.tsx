import { Link } from "react-router-dom";
import { Page, Crumb } from "../components/Layout";
import Icon from "../components/Icon";
import { useContent, T } from "../content";

export default function Sitemap() {
  const { L } = useContent();
  const GROUPS: [string, string, [string, string][]][] = [
    ["Marketplace", "grid", [["/", L("nav.home")], ["/buy-animals", L("nav.buy")], ["/inputs", L("nav.inputs")], ["/certification", L("bp_cert")], ["/kms", "Knowledge Management (KMS)"]]],
    ["Account", "user", [["/login", "Sign In"], ["/register", "Register as Buyer"], ["/register?role=seller", "Register as Seller"], ["/buyer", "Buyer Dashboard"], ["/seller", "Seller Workspace"], ["/seller/listings", "My Animal Listings"], ["/subscription", L("subscription")]]],
    ["Information", "info", [["/about", "About the Portal"], ["/about-ndri", "About ICAR-NDRI"], ["/director-message", "Director's Message"], ["/contact", "Contact Us"], ["/faq", "FAQs"], ["/help", "Help & Support"], ["/feedback", "Feedback"]]],
    ["Policies", "shield", [["/privacy", "Privacy Policy"], ["/terms", "Terms & Conditions"], ["/copyright", "Copyright Policy"], ["/hyperlinking", "Hyperlinking Policy"], ["/accessibility", "Accessibility Statement"], ["/disclaimer", "Disclaimer"]]],
  ];
  return (
    <Page>
      <Crumb items={[{ label: "Sitemap" }]} />
      <div className="container sec">
        <h1 className="title-xl" style={{ fontSize: 28 }}>{T("Sitemap")} <span className="hi hi-annot" style={{ fontSize: 18, fontWeight: 600 }}>(साइट मैप)</span></h1>
        <div className="grid g4">
          {GROUPS.map(([g, ic, links]) => (
            <div key={g} className="card pad">
              <h3 className="row center gap8"><span className="ic-sq" style={{ width: 30, height: 30 }}><Icon name={ic} size={16} /></span>{T(g)}</h3>
              <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>{links.map(([to, l]) => <li key={to} style={{ padding: "6px 0", borderBottom: "1px solid var(--line)" }}><Link to={to} className="row between center">{T(l)}<Icon name="chevron-right" size={14} /></Link></li>)}</ul>
            </div>
          ))}
        </div>
      </div>
    </Page>
  );
}
