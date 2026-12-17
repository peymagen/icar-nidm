import { NavLink } from "react-router-dom";
import { User } from "../types";
import Icon from "./Icon";
import { useContent, T } from "../content";

export interface NavItem { to: string; label: string; hi?: string; icon: string; pill?: string | number; pillTone?: string; end?: boolean; check?: boolean }

/** Dashboard sidebar: profile card, nav list, NDRI Extension Desk card (Figma). */
export default function Sidebar({ user, items, subtitle, badge }: { user: User | null; items: NavItem[]; subtitle?: string; badge?: React.ReactNode }) {
  const { t, L, lang } = useContent();
  return (
    <aside className="side">
      <div className="card">
        <div className="me">
          <span className="ic-sq"><Icon name={user?.role === "seller" ? "building" : "user"} /></span>
          <div className="flex1">
            <div className="nm">{user?.farm_name || user?.name || T("Guest")} <Icon name="badge-check" /></div>
            <div className="rg">{subtitle || (user?.reg_id ? `${T("Reg. ID:")} ${user.reg_id}` : user?.email)}</div>
            {badge && <div className="ti">{badge}</div>}
          </div>
        </div>
      </div>
      <div className="card">
        <ul className="sidenav">
          {items.map((n) => (
            <li key={n.to}>
              <NavLink to={n.to} end={n.end as any} className={({ isActive }) => (isActive ? "active" : "")}>
                <span className="l"><Icon name={n.icon} /><span>{T(n.label)}{n.hi && <span className="hi">{lang === "hi" ? n.label : n.hi}</span>}</span></span>
                {n.pill != null && <span className={`pill-count ${n.pillTone || ""}`}>{n.pill}</span>}
                {n.check && <Icon name="check-circle" size={16} className="ok" />}
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
      <div className="ext-desk">
        <div className="t"><Icon name="headset" size={16} /> {t("extension.title", "NDRI Extension Desk")}</div>
        <p>{t("extension.text")}</p>
        <div className="ph">
          <div>
            <div className="l">{L("helpline")}</div>
            <div className="n">{t("footer.helpline", "1800-180-NDRI")}</div>
          </div>
          <span className="ic-sq"><Icon name="phone" /></span>
        </div>
        <div className="hrs"><Icon name="clock" size={12} /> {t("footer.hours")}</div>
      </div>
    </aside>
  );
}
