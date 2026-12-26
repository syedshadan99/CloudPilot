import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { PortalIcon, PortalOrbit, metricIcon } from "./PortalVisuals";
import { usePortalMotion } from "./usePortalMotion";
import { CloudPilotLogo } from "../brand/CloudPilotLogo";
import { useAuth } from "../../features/auth/context/AuthProvider";
import { portalApi } from "../../lib/api/portal";
import { portalErrorText } from "../../lib/api/client";
import "../../features/customer-portal/portal.css";
import "../../features/customer-portal/premium.css";

type NavItem = { label: string; path: string; glyph: string };
type NavGroup = { label: string; items: NavItem[] };

const navGroups: NavGroup[] = [
  { label: "Overview", items: [{ label: "Overview", path: "/app", glyph: "overview" }] },
  { label: "Acquire", items: [
    { label: "AI Negotiation", path: "/app/negotiation", glyph: "ai" },
    { label: "VM Catalog", path: "/app/catalog", glyph: "catalog" },
    { label: "Offers", path: "/app/offers", glyph: "offers" },
    { label: "Orders", path: "/app/orders", glyph: "orders" },
  ] },
  { label: "Operate", items: [
    { label: "My Virtual Machines", path: "/app/vms", glyph: "server" },
    { label: "Usage Analytics", path: "/app/usage", glyph: "usage" },
  ] },
  { label: "Finance", items: [
    { label: "Billing", path: "/app/billing", glyph: "billing" },
    { label: "Invoices", path: "/app/invoices", glyph: "invoice" },
  ] },
  { label: "Help", items: [{ label: "Support", path: "/app/support", glyph: "support" }] },
  { label: "Account", items: [
    { label: "Notifications", path: "/app/notifications", glyph: "bell" },
    { label: "Profile", path: "/app/profile", glyph: "profile" },
    { label: "Security", path: "/app/security", glyph: "security" },
    { label: "Activity", path: "/app/activity", glyph: "activity" },
  ] },
];

export function CustomerShell({ children, title }: { children: React.ReactNode; title?: string }) {
  const { account, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    const saved = localStorage.getItem("cloudpilot-theme");
    return saved === "dark" ? "dark" : "light";
  });
  const [unread, setUnread] = useState<number | null>(null);
  const initials = useMemo(() => (account?.fullName ?? "CP").split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase(), [account?.fullName]);
  const rootRef = usePortalMotion(location.pathname);

  useEffect(() => { localStorage.setItem("cloudpilot-theme", theme); }, [theme]);
  useEffect(() => {
    if (!account) return;
    let cancelled = false;
    const loadUnread = () => { void portalApi.unreadCount().then((result) => { if (!cancelled) setUnread(result.unreadCount ?? result.count ?? 0); }).catch(() => { if (!cancelled) setUnread(null); }); };
    loadUnread();
    window.addEventListener("cloudpilot-customer-notifications-changed", loadUnread);
    return () => { cancelled = true; window.removeEventListener("cloudpilot-customer-notifications-changed", loadUnread); };
  }, [account?.id]);
  useEffect(() => { setDrawerOpen(false); document.title = title ? `${title} · CloudPilot` : "CloudPilot Workspace"; }, [location.pathname, title]);

  function closeDrawer() {
    setDrawerOpen(false);
    menuButton.current?.focus();
  }
  useEffect(() => {
    if (!drawerOpen) return;
    const frame = requestAnimationFrame(() => closeButton.current?.focus());
    const onEscape = (event: KeyboardEvent) => { if (event.key === "Escape") { event.preventDefault(); setDrawerOpen(false); menuButton.current?.focus(); } };
    window.addEventListener("keydown", onEscape);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("keydown", onEscape); };
  }, [drawerOpen]);

  async function signOut() {
    await logout();
    navigate("/", { replace: true });
  }

  const breadcrumb = location.pathname === "/app" ? "Overview" : (title ?? "Workspace");
  return <div className="cp-portal" data-theme={theme} ref={rootRef}>
    <aside id="cp-customer-navigation" className={`cp-sidebar ${drawerOpen ? "is-open" : ""}`} aria-label="Customer workspace navigation">
      <button ref={closeButton} className="cp-icon-button cp-drawer-close" type="button" aria-label="Close navigation" onClick={closeDrawer}><PortalIcon name="close" size={19} /></button>
      <div className="cp-sidebar-brand"><CloudPilotLogo version="full" size={32} title="CloudPilot" /><span className="cp-eyebrow">Customer workspace</span></div>
      <nav className="cp-nav" aria-label="Customer sections">
        {navGroups.map((group) => <div className="cp-nav-group" key={group.label}>
          <p className="cp-nav-label">{group.label}</p>
          {group.items.map((item) => {
            const active = item.path === "/app" ? location.pathname === "/app" : location.pathname.startsWith(item.path);
            return <Link className={`cp-nav-link ${active ? "is-active" : ""}`} aria-current={active ? "page" : undefined} to={item.path} key={item.path} onClick={() => setDrawerOpen(false)}>
              <span aria-hidden="true" className="cp-nav-glyph"><PortalIcon name={item.glyph} size={17} /></span><span>{item.label}</span>{item.label === "Notifications" && unread !== null && unread > 0 ? <span className="cp-nav-badge">{unread > 99 ? "99+" : unread}</span> : null}
            </Link>;
          })}
        </div>)}
      </nav>
      <p className="cp-sidebar-foot">Negotiate. Provision. Scale.</p>
    </aside>
    {drawerOpen && <button className="cp-drawer-scrim" aria-label="Close navigation" type="button" onClick={closeDrawer} />}
    <div className="cp-workspace">
      <header className="cp-topbar">
        <button ref={menuButton} className="cp-icon-button cp-menu-button" type="button" aria-label="Open navigation" onClick={() => setDrawerOpen(true)} aria-expanded={drawerOpen} aria-controls="cp-customer-navigation"><PortalIcon name="menu" /></button>
        <div className="cp-breadcrumb"><span>Workspace</span><span aria-hidden="true">/</span><strong>{breadcrumb}</strong></div>
        <div className="cp-topbar-actions">
          <span className="cp-reference-label">Customer workspace</span>
          <Link className="cp-icon-button cp-bell" to="/app/notifications" aria-label={unread ? `${unread} unread notifications` : "Notifications"}><PortalIcon name="bell" />{unread ? <span className="cp-bell-dot" aria-hidden="true" /> : null}</Link>
          <button className="cp-icon-button" type="button" aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`} onClick={() => setTheme(theme === "light" ? "dark" : "light")}><PortalIcon name={theme === "light" ? "moon" : "sun"} /></button>
          <details className="cp-account-menu"><summary aria-label="Account menu"><span className="cp-avatar">{initials}</span></summary><div className="cp-account-popover"><strong>{account?.fullName}</strong><span>{account?.email}</span><Link to="/app/profile">Profile</Link><button type="button" onClick={() => void signOut()}>Sign out</button></div></details>
        </div>
      </header>
      <main className="cp-main" id="main-content">{children}</main>
    </div>
  </div>;
}

export function PortalPage({ code, title, description, actions, children }: { code: string; title: string; description?: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return <div className="cp-page" data-screen={code}><div className="cp-page-header" data-portal-reveal><div><p className="cp-eyebrow">Customer workspace <span aria-hidden="true">/</span> {code}</p><h1>{title}</h1>{description ? <p className="cp-page-description">{description}</p> : null}</div>{actions ? <div className="cp-page-actions">{actions}</div> : null}</div>{children}</div>;
}

export function Panel({ title, eyebrow, children, className = "" }: { title?: string; eyebrow?: string; children: React.ReactNode; className?: string }) {
  return <section className={`cp-panel ${className}`} data-portal-reveal>{eyebrow ? <p className="cp-eyebrow">{eyebrow}</p> : null}{title ? <h2 className="cp-panel-title">{title}{/resource|usage|configuration|invoice|billing|security|timeline|activity|setup|conversation|inbox|support|session|payment|account overview/i.test(title) ? <PortalIcon name={/security|session/i.test(title) ? "security" : /conversation|support/i.test(title) ? "message" : /inbox/i.test(title) ? "bell" : /timeline|activity/i.test(title) ? "activity" : /setup|account/i.test(title) ? "profile" : /configuration|resource/i.test(title) ? "server" : metricIcon(title)} size={17}/> : null}</h2> : null}{children}</section>;
}

export function Button({ children, variant = "primary", disabled, onClick, type = "button" }: { children: React.ReactNode; variant?: "primary" | "secondary" | "danger"; disabled?: boolean; onClick?: () => void; type?: "button" | "submit" }) {
  return <button className={`cp-button cp-button-${variant}`} disabled={disabled} onClick={onClick} type={type}>{children}</button>;
}

export function StatusBadge({ value }: { value: unknown }) {
  const text = String(value ?? "Unavailable").replaceAll("_", " ");
  const normalized = text.trim().toLowerCase();
  const tone = /failed|expired|declined|rejected|terminated|overdue|error|suspended|deactivated/.test(normalized) ? "danger" : /^(running|ready|active|paid|approved|complete|completed|available|verified|accepted)$/.test(normalized) ? "success" : "neutral";
  return <span className={`cp-status cp-status-${tone}`}><span aria-hidden="true">●</span>{text}</span>;
}

export function MetricCard({ label, value, caption, href }: { label: string; value: string; caption?: string; href?: string }) {
  const inner = <><span className="cp-metric-label">{label}<span className="cp-metric-symbol"><PortalIcon name={metricIcon(label)} size={18} /></span></span><strong>{value}</strong>{caption ? <small>{caption}</small> : null}{href ? <span className="cp-metric-arrow" aria-hidden="true"><PortalIcon name="arrow" size={14} /></span> : null}</>;
  return href ? <Link className="cp-metric" to={href} data-portal-reveal>{inner}</Link> : <div className="cp-metric" data-portal-reveal>{inner}</div>;
}

export function LoadingState({ label = "Loading CloudPilot data…" }: { label?: string }) { return <div className="cp-state cp-loading" role="status"><div className="cp-loading-skeleton" aria-hidden="true"><i/><i/><i/></div><span className="cp-loading-caption"><span className="cp-spinner" aria-hidden="true" />{label}</span></div>; }
export function EmptyState({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) { return <div className="cp-state cp-empty"><PortalOrbit icon={/invoice|bill|charge|payment/i.test(title) ? "invoice" : /offer|negotiat|conversation|requirement/i.test(title) ? "message" : /usage|activity|event/i.test(title) ? "usage" : /support|ticket/i.test(title) ? "support" : /account|session/i.test(title) ? "profile" : "server"} /><h3>{title}</h3><p>{description}</p>{action}</div>; }
export function ErrorState({ error, retry }: { error: unknown; retry?: () => void }) { return <div className="cp-state cp-error" role="alert"><PortalOrbit icon="alert"/><strong>We could not load this view.</strong><p>{portalErrorText(error)}</p>{retry ? <Button variant="secondary" onClick={retry}>Try again</Button> : null}</div>; }
export function SimulationNote({ children = "CloudPilot simulation · values and states come from the backend" }: { children?: React.ReactNode }) { return <p className="cp-note"><span aria-hidden="true">●</span>{children}</p>; }
export function formatDate(value: unknown): string { if (!value) return "—"; const date = new Date(String(value)); return Number.isNaN(date.valueOf()) ? "—" : date.toLocaleString([], { dateStyle: "medium", timeStyle: "short" }); }
export function money(value: unknown, currency?: unknown): string { if (value === null || value === undefined || value === "") return "—"; const n = Number(value); const formatted = Number.isFinite(n) ? n.toFixed(2) : String(value); return `${currency ? String(currency) + " " : ""}${formatted}`; }
export function recordValue(record: Record<string, unknown>, ...keys: string[]): unknown { for (const key of keys) if (record[key] !== undefined && record[key] !== null) return record[key]; return undefined; }
