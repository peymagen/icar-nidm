import { useEffect, useState } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import { ADMIN_PATH } from "../api/client";
import { useContent, T } from "../content";
import Icon from "./Icon";

const NAV = [
  { to: "/", key: "nav.home", end: true },
  { to: "/buy-animals", key: "nav.buy" },
  { to: "/sell", key: "nav.sell" },
  { to: "/inputs", key: "nav.inputs" },
  { to: "/certification", key: "nav.cert" },
  { to: "/kms", key: "nav.kms" },
  { to: "/about", key: "nav.about" },
];

export default function Header() {
  const { user, logout } = useAuth();
  const { t, L, lang, setLang } = useContent();
  const nav = useNavigate();
  const [menu, setMenu] = useState(false);
  const [fz, setFz] = useState(() => Number(localStorage.getItem("fz") || 100));
  const [hc, setHc] = useState(() => localStorage.getItem("hc") === "1");
  const [dark, setDark] = useState(() => (localStorage.getItem("theme") || (window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light")) === "dark");

  useEffect(() => { (document.documentElement.style as any).zoom = String(fz / 100); localStorage.setItem("fz", String(fz)); }, [fz]);
  useEffect(() => { document.body.classList.toggle("hc", hc); localStorage.setItem("hc", hc ? "1" : "0"); }, [hc]);
  useEffect(() => { document.documentElement.dataset.theme = dark ? "dark" : "light"; localStorage.setItem("theme", dark ? "dark" : "light"); }, [dark]);

  const dash = user?.role === "admin" ? ADMIN_PATH : user?.role === "buyer" ? "/buyer" : user?.role === "supplier" ? "/vendor" : user?.role ? "/seller" : "/login";

  return (
    <header>
      <div className="topbar">
        <div className="container">
          <Link to="/" className="logo"><img src="/assets/img/logo.jpg" alt={t("portal.name", "DHENUHAAT")} height={84} /></Link>
          <div className="brand">
            <h1 className="sr-only">{t("portal.name", "DHENUHAAT")}</h1>
            <div className="sub">{t("portal.tagline", "Dairy Animal E-Commerce Portal")}</div>
            <div className="pw">{t("portal.powered", "Powered by ICAR-NDRI, Karnal")}</div>
          </div>
          <div className="spacer" />
          <div className="a11y">
            <span className="fz" role="group" aria-label={L("a11y.text")}>
              <button onClick={() => setFz((f) => Math.max(80, f - 10))} aria-label={T("Decrease text size")}>A-</button>
              <button onClick={() => setFz(100)} aria-label={T("Reset text size")}>A</button>
              <button onClick={() => setFz((f) => Math.min(140, f + 10))} aria-label={T("Increase text size")}>A+</button>
            </span>
            <button className="toggle" onClick={() => setHc((v) => !v)} aria-pressed={hc}>
              <Icon name="contrast" size={15} /> {L("a11y.hc")}
            </button>
            <button className="toggle" onClick={() => setDark((v) => !v)} aria-pressed={dark} title={T(dark ? "Switch to light theme" : "Switch to dark theme")}>
              <Icon name={dark ? "sun" : "moon"} size={15} /> {T(dark ? "Light" : "Dark")}
            </button>
            <span className="lang">
              <a className={lang === "en" ? "active" : ""} onClick={() => setLang("en")} role="button">{T("English")}</a>
              {" / "}
              <a className={`hi ${lang === "hi" ? "active" : ""}`} onClick={() => setLang("hi")} role="button">हिन्दी</a>
            </span>
            <span className="sep" />
            <button className="bell" aria-label={T("Notifications")} onClick={() => nav(dash)}>
              <Icon name="bell" size={18} />
              {user && <span className="dot" />}
            </button>
          </div>
        </div>
      </div>
      <div className="tricolor" aria-hidden="true" />
      <nav className={`mainnav ${menu ? "open" : ""}`} aria-label={T("Main")}>
        <div className="container">
          <button className="navtoggle" aria-expanded={menu} aria-controls="mainnav-items"
            onClick={() => setMenu((v) => !v)}>
            <Icon name={menu ? "x" : "menu"} size={22} /> {T("Menu")}
          </button>
          <div className="items" id="mainnav-items">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end as any} onClick={() => setMenu(false)} className={({ isActive }) => `nav ${isActive ? "active" : ""}`}>
                {L(n.key)}
              </NavLink>
            ))}
          </div>
          {user ? (
            <div className="user">
              <Link to={dash} className="signin" onClick={() => setMenu(false)}><Icon name="user" size={16} /> {user.name.split(" ")[0]} · {L("nav.dashboard")}</Link>
              <button onClick={async () => { setMenu(false); await logout(); nav("/"); }}>{L("nav.signout")}</button>
            </div>
          ) : (
            <Link to="/login" className="signin" onClick={() => setMenu(false)}>{L("nav.signin")}</Link>
          )}
        </div>
      </nav>
    </header>
  );
}
