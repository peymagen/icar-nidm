import { Link } from "react-router-dom";
import Icon from "./Icon";
import { useContent, T } from "../content";

export default function Footer() {
  const { t, L } = useContent();
  const social = [
    ["instagram", t("social.instagram")], ["facebook", t("social.facebook")],
    ["xsocial", t("social.x")], ["youtube", t("social.youtube")],
  ].filter(([, u]) => u);
  return (
    <footer className="footer">
      <div className="cols">
        <div>
          <div className="flogo-portal"><img src="/assets/img/logo.jpg" alt="DhenuHaat" /></div>
          <div className="flogo">
            <img src="/assets/img/emblem.svg" alt="ICAR-NDRI emblem" />
            <div>
              <div className="hin hi">भा.कृ.अनु.प. - एन.डी.आर.आई.</div>
              <div className="en">ICAR - NDRI</div>
            </div>
          </div>
          <div className="about">{t("footer.about")}</div>
          <div className="contact">
            <div><Icon name="map-pin" /><span>{t("footer.address")}</span></div>
            <div><Icon name="phone" /><b>{L("helpline")}: {t("footer.helpline")}</b></div>
            <div><Icon name="mail" /><span>{t("footer.email")}</span></div>
          </div>
          <span className="certified"><Icon name="shield-check" size={14} />  {T("Government of India · ICAR-NDRI Portal")}</span>
        </div>
        <div>
          <h4>{L("quick_links")}</h4>
          <ul>
            <li><Link to="/">{L("nav.home")}</Link></li>
            <li><Link to="/buy-animals">{T("Dairy Animals")}</Link></li>
            <li><Link to="/inputs">{T("Animal Products")}</Link></li>
            <li><Link to="/certification">{L("bp_cert")}</Link></li>
            <li><Link to="/register?role=seller">{T("Become a Seller")}</Link></li>
            <li><Link to="/register?role=seller">{T("Become a Supplier")}</Link></li>
          </ul>
        </div>
        <div>
          <h4>{L("information")}</h4>
          <ul>
            <li><Link to="/about-ndri">{T("About NDRI")}</Link></li>
            <li><Link to="/director-message">{T("Director's Message")}</Link></li>
            <li><Link to="/contact">{T("Contact Us")}</Link></li>
            <li><Link to="/faq">{T("FAQs")}</Link></li>
            <li><Link to="/help">{T("Help & Support")}</Link></li>
            <li><Link to="/feedback">{T("Feedback")}</Link></li>
            <li><Link to="/sitemap">{T("Sitemap")}</Link></li>
          </ul>
        </div>
        <div>
          <h4>{L("policies")}</h4>
          <ul>
            <li><Link to="/privacy">{T("Privacy Policy")}</Link></li>
            <li><Link to="/terms">{T("Terms & Conditions")}</Link></li>
            <li><Link to="/copyright">{T("Copyright Policy")}</Link></li>
            <li><Link to="/hyperlinking">{T("Hyperlinking Policy")}</Link></li>
            <li><Link to="/accessibility">{T("Accessibility Statement")}</Link></li>
            <li><Link to="/disclaimer">{T("Disclaimer")}</Link></li>
          </ul>
        </div>
      </div>
      <div className="footer-bottom">
        <div className="container">
          <span>{t("footer.copyright")}</span>
          <span>{T("Last Updated:")} {t("footer.last_updated")}</span>
          <span className="social">
            {social.map(([n, u]) => (
              <a key={n} href={u} target="_blank" rel="noopener noreferrer" aria-label={n}><Icon name={n} /></a>
            ))}
          </span>
        </div>
      </div>
    </footer>
  );
}
