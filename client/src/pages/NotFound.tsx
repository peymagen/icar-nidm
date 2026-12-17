import { Link } from "react-router-dom";
import { T } from "../content";
import { Page } from "../components/Layout";
import Icon from "../components/Icon";

export default function NotFound() {
  return (
    <Page>
      <div className="container sec tac" style={{ maxWidth: 560 }}>
        <span className="ic-sq lg" style={{ width: 72, height: 72, margin: "0 auto 14px" }}><Icon name="cow" size={36} /></span>
        <h1 className="title-xl" style={{ fontSize: 30 }}>{T("404 — Page not found")}</h1>
        <p className="muted">{T("The page you are looking for isn't here. It may have moved or the listing may have expired.")}</p>
        <div className="row gap10 center" style={{ justifyContent: "center" }}><Link to="/" className="btn btn-primary"><Icon name="home" />  {T("Back to Home")}</Link><Link to="/buy-animals" className="btn btn-line">{T("Browse Animals")}</Link><Link to="/sitemap" className="btn btn-ghost">{T("Sitemap")}</Link></div>
      </div>
    </Page>
  );
}
