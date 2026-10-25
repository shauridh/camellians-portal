import { useEffect } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { ChevronRight, Sparkles } from "lucide-react";
import { usePortal } from "./portal";
import { activeNav, navForRole } from "./nav";
import { Avatar, Badge } from "../components/ui";
import { BrandMark } from "../components/BrandMark";
import { NotificationBell } from "../components/NotificationBell";
import { OfflineNotice } from "../components/OfflineNotice";
import { WriteQueueNotice } from "../components/WriteQueueNotice";
import { canManage } from "../domain/access";
import { formatDateLong, todayISO } from "../domain/format";

const APP_NAME = "Camellians";
const APP_CAPTION = "Portal warga Cluster Camellia";

export function PortalLayout() {
  const { user, mode, settings } = usePortal();
  const location = useLocation();
  const active = activeNav(location.pathname);
  const items = navForRole(canManage(user?.role));

  useEffect(() => {
    document.title = `${APP_NAME} · ${APP_CAPTION}`;
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!settings.iconDataUrl) {
      if (link && link.href.startsWith("data:")) {
        link.type = "image/svg+xml";
        link.href = "/favicon.svg";
      }
      return;
    }
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.append(link);
    }
    link.type = "image/png";
    link.href = settings.iconDataUrl;
  }, [settings.iconDataUrl]);

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        Lewati ke konten
      </a>
      <aside className="sidebar">
        <Link to="/" className="brand" aria-label={`${APP_NAME}, ke beranda`}>
          <BrandMark size={42} iconDataUrl={settings.iconDataUrl} />
          <span className="brand-text">
            <strong>{APP_NAME}</strong>
            <small>{APP_CAPTION}</small>
          </span>
        </Link>

        <nav className="side-nav" aria-label="Navigasi utama">
          <p className="nav-label">Ruang warga</p>
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) => `nav-item ${isActive ? "is-active" : ""}`}
              >
                <Icon size={19} strokeWidth={1.9} />
                <span>{item.label}</span>
                <ChevronRight className="nav-chevron" size={15} />
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-foot">
          <Link to="/profil" className="user-chip">
            <Avatar name={user?.name ?? "Warga"} size={34} />
            <span className="user-chip-text">
              <strong>{user?.name}</strong>
              <small>{user?.role === "admin" ? "Pengurus" : "Warga"}</small>
            </span>
            <ChevronRight size={16} className="user-chip-more" />
          </Link>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="topbar-left">
            <div className="topbar-title">
              <p className="crumb">Cluster Camellia / {active.shortLabel}</p>
              <h1>{active.label}</h1>
            </div>
            <p className="topbar-desc">{active.description}</p>
          </div>
          <div className="topbar-right">
            <NotificationBell />
            {mode === "preview" ? (
              <Badge tone="brand" className="preview-badge">
                <Sparkles size={13} /> Mode Preview
              </Badge>
            ) : null}
            <span className="today">{formatDateLong(todayISO())}</span>
            <Link to="/profil" className="account-trigger" aria-label="Buka profil saya">
              <Avatar name={user?.name ?? "Warga"} size={34} />
              <span>
                <strong>{user?.name}</strong>
                <small>{user?.role === "admin" ? "Pengurus" : "Warga"}</small>
              </span>
            </Link>
          </div>
        </header>

        <header className="mobile-bar">
          <h1 className="sr-only-mobile">
            {active.label} · {APP_NAME}
          </h1>
          <Link to="/" className="mobile-brand">
            <BrandMark size={34} iconDataUrl={settings.iconDataUrl} />
            <span>
              <strong>{APP_NAME}</strong>
              <small>{active.label}</small>
            </span>
          </Link>
          <div className="mobile-bar-actions">
            <NotificationBell />
            {mode === "preview" ? <span className="live-dot">Preview</span> : null}
            <Link to="/profil" className="mobile-avatar" aria-label="Buka profil saya">
              <Avatar name={user?.name ?? "Warga"} size={30} />
            </Link>
          </div>
        </header>

        <main className="content" id="main" tabIndex={-1}>
          <OfflineNotice mode={mode} />
          <WriteQueueNotice />
          <Outlet />
        </main>

        <nav className="bottom-nav" aria-label="Navigasi bawah">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) => `bottom-item ${isActive ? "is-active" : ""}`}
              >
                <Icon size={20} strokeWidth={1.9} />
                <span>{item.shortLabel}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
