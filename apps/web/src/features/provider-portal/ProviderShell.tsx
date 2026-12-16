import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { CloudPilotLogo } from '../../components/brand/CloudPilotLogo';
import { PortalIcon, PortalArt } from '../../components/workspace/PortalVisuals';
import { useAuth } from '../auth/context/AuthProvider';
import { errorText } from '../auth/api/auth.api';
import { providerApi, providerDate, providerMoney, providerNumber, providerText, uuidShape, type JsonRecord, type ProviderQuery } from './api/provider';
import './provider.css';
import './premium-provider.css';
import { useProviderMotion } from './useProviderMotion';

type NavItem = { label: string; to: string; icon: string; admin?: boolean };
type NavGroup = { label: string; items: NavItem[] };
const navGroups: NavGroup[] = [
  { label: 'Overview', items: [{ label: 'Dashboard', to: '/provider', icon: 'overview' }] },
    { label: 'Commerce', items: [
    { label: 'Customers', to: '/provider/customers', icon: 'profile' },
    { label: 'VM templates', to: '/provider/templates', icon: 'catalog' },
    { label: 'Capacity pools', to: '/provider/capacity', icon: 'server' },
    { label: 'Pricing', to: '/provider/pricing', icon: 'billing', admin: true },
    { label: 'Policies', to: '/provider/policies', icon: 'scale', admin: true },
    { label: 'Deals & review', to: '/provider/deals', icon: 'offers' },
  ] },
  { label: 'Operations', items: [{ label: 'Orders', to: '/provider/orders', icon: 'orders' }, { label: 'Virtual machines', to: '/provider/vms', icon: 'server' }] },
  { label: 'Finance', items: [{ label: 'Billing', to: '/provider/billing', icon: 'billing' }, { label: 'Invoices', to: '/provider/invoices', icon: 'invoice' }] },
  { label: 'Insights', items: [{ label: 'Revenue', to: '/provider/revenue', icon: 'usage' }, { label: 'Usage & capacity', to: '/provider/usage', icon: 'server' }] },
  { label: 'Governance', items: [{ label: 'Support', to: '/provider/support', icon: 'support' }, { label: 'Audit activity', to: '/provider/audit', icon: 'activity' }, { label: 'Settings', to: '/provider/settings', icon: 'settings' }, { label: 'Team', to: '/provider/team', icon: 'profile' }, { label: 'Notifications', to: '/provider/notifications', icon: 'bell' }] },
];

export function providerOrganizationId(account: { profile?: unknown } | null): string {
  const profile = account?.profile;
  if (typeof profile === 'object' && profile !== null && 'organizationId' in profile && typeof profile.organizationId === 'string') return profile.organizationId;
  return '';
}

const ScopeContext = createContext<ProviderQuery | null>(null);
export function useProviderScope(): ProviderQuery | null { return useContext(ScopeContext); }
function savedScope(accountId: string): string { try { return localStorage.getItem(`cloudpilot-provider-organization:${accountId}`) ?? ''; } catch { return ''; } }
function rememberScope(accountId: string, id: string) { try { localStorage.setItem(`cloudpilot-provider-organization:${accountId}`, id); } catch { /* optional */ } }
function ProviderScopeNotice({ value, onChange, submit, busy, error }: { value: string; onChange: (value: string) => void; submit: () => void; busy: boolean; error: string }) {
 return <div className="cp-provider-page"><ProviderHero eyebrow="Secure workspace" title="Your operations, in one place." description="Choose an authorized organization to open its commerce, infrastructure and reporting workspace." art="cloud" />
 <section className="cp-provider-scope cp-provider-panel" data-portal-reveal><div className="cp-provider-scope-icon"><PortalIcon name="security" size={24}/></div><div><h2>Select your provider organization</h2><p>Enter the organization UUID supplied by your administrator. CloudPilot verifies your membership before loading any organization data.</p></div><form onSubmit={event => { event.preventDefault(); submit(); }}><label className="cp-provider-field"><span>Organization UUID</span><input value={value} onChange={event => onChange(event.target.value)} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" autoComplete="off" required /></label><ProviderButton disabled={busy}>{busy ? 'Checking access…' : 'Open workspace'}</ProviderButton></form>{error && <p className="cp-provider-scope-error" role="alert">{error}</p>}<p className="cp-provider-scope-help">Your last authorized organization is remembered on this browser for your account. No organization is selected automatically without a server access check.</p></section></div>;
}
export function ProviderLayout({ children }: { children: ReactNode }) {
  const { account, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(() => { try { return localStorage.getItem('cloudpilot-theme') === 'dark'; } catch { return false; } });
  const [logoutError, setLogoutError] = useState('');
  const ref = useProviderMotion(location.pathname);
  const accountId = account?.id ?? '';
  const [scopeState, setScopeState] = useState<{ accountId: string; organizationId: string } | null>(null);
  const [candidate, setCandidate] = useState('');
  const [scopeBusy, setScopeBusy] = useState(false);
  const [scopeError, setScopeError] = useState('');
  const [scopeRequest, setScopeRequest] = useState<{ accountId: string; id: string } | null>(null);
  const scope = scopeState && scopeState.accountId === accountId ? { organizationId: scopeState.organizationId } : null;
  useEffect(() => {
    setScopeState(null); setScopeError(''); setScopeBusy(false); setScopeRequest(null);
    const initial = new URLSearchParams(location.search).get('organizationId') || providerOrganizationId(account) || savedScope(accountId);
    let previous = ''; try { previous = localStorage.getItem('cloudpilot-provider-organization') ?? ''; } catch { /* optional */ }
    setCandidate(initial || previous);
    if (accountId && initial && uuidShape(initial)) setScopeRequest({ accountId, id: initial });
  }, [accountId]);
  useEffect(() => {
    if (!scopeRequest || scopeRequest.accountId !== accountId) return;
    let live = true; setScopeBusy(true); setScopeError(''); setScopeState(null);
    void providerApi.dashboard({ organizationId: scopeRequest.id }).then(() => {
      if (!live) return; rememberScope(accountId, scopeRequest.id); setScopeState({ accountId, organizationId: scopeRequest.id });
    }).catch(error => { if (live) setScopeError(error instanceof Error ? error.message : 'Unable to verify organization access.'); }).finally(() => { if (live) setScopeBusy(false); });
    return () => { live = false; };
  }, [scopeRequest, accountId]);
  function submitScope() { const id = candidate.trim(); if (!uuidShape(id)) { setScopeError('Enter a valid organization UUID.'); return; } setScopeRequest({ accountId, id }); }
  function changeScope() { try { localStorage.removeItem(`cloudpilot-provider-organization:${accountId}`); } catch { /* optional */ } setScopeRequest(null); setScopeState(null); setScopeBusy(false); setScopeError(''); }
  useEffect(() => { if (!open) return; const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); }; window.addEventListener('keydown', close); return () => window.removeEventListener('keydown', close); }, [open]);
  const [unread, setUnread] = useState(0);
  useEffect(() => { document.title = `CloudPilot · ${pageTitle(location.pathname)}`; }, [location.pathname]);
  useEffect(() => { document.documentElement.dataset.theme = dark ? 'dark' : 'light'; try { localStorage.setItem('cloudpilot-theme', dark ? 'dark' : 'light'); } catch { /* optional */ } }, [dark]);
  useEffect(() => { if (!account) return; let live = true; const load = () => { void providerApi.unreadNotifications(account.id).then(result => { if (live) setUnread(providerNumber(result.unreadCount)); }).catch(() => { if (live) setUnread(0); }); }; load(); window.addEventListener('cloudpilot-provider-notifications-changed',load); return () => { live = false; window.removeEventListener('cloudpilot-provider-notifications-changed',load); }; }, [account?.id]);
  const initials = useMemo(() => (account?.fullName ?? 'Provider').split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase(), [account?.fullName]);
  async function signOut() { setLogoutError(''); try { await logout(); navigate('/sign-in', { replace: true }); } catch (error) { setLogoutError(errorText(error)); } }
  return <div className="cp-provider" data-theme={dark ? 'dark' : 'light'} ref={ref}>
    <aside className={`cp-provider-sidebar${open ? ' is-open' : ''}`} aria-label="Provider portal navigation">
      <button className="cp-provider-drawer-close" type="button" aria-label="Close navigation" onClick={() => setOpen(false)}><PortalIcon name="close" size={19} /></button>
      <Link to="/provider" className="cp-provider-brand" onClick={() => setOpen(false)}><CloudPilotLogo version="full" size={32} title="CloudPilot" /><span>Provider workspace</span></Link>
      <nav className="cp-provider-nav">{navGroups.map((group) => <div className="cp-provider-nav-group" key={group.label}><p>{group.label}</p>{group.items.map((item) => <NavLink key={item.to} to={item.to} end={item.to === '/provider'} className={({ isActive }) => `cp-provider-nav-link${isActive ? ' is-active' : ''}`} onClick={() => setOpen(false)}><PortalIcon name={item.icon} size={16} /><span>{item.label}</span>{item.label === 'Notifications' && unread > 0 ? <b>{unread > 99 ? '99+' : unread}</b> : null}</NavLink>)}</div>)}</nav>
      <div className="cp-provider-sidebar-foot"><span className="cp-provider-status-dot" /> Simulated cloud operations</div>
    </aside>
    {open && <button className="cp-provider-scrim" type="button" aria-label="Close navigation" onClick={() => setOpen(false)} />}
    <div className="cp-provider-workspace">
      <header className="cp-provider-topbar"><button className="cp-provider-icon-button cp-provider-menu" type="button" aria-label="Open navigation" onClick={() => setOpen(true)}><PortalIcon name="menu" size={19} /></button><div className="cp-provider-breadcrumb"><span>Provider portal</span><i>/</i><strong>{pageTitle(location.pathname)}</strong></div><div className="cp-provider-top-actions"><span className="cp-provider-role">{account?.role === 'provider_admin' ? 'Administrator' : 'Staff'}</span><button className="cp-provider-icon-button" type="button" aria-label="Toggle dark mode" onClick={() => setDark((value) => !value)}><PortalIcon name={dark ? 'sun' : 'moon'} size={18} /></button><Link className="cp-provider-icon-button cp-provider-bell" to="/provider/notifications" aria-label={`${unread} unread notifications`}><PortalIcon name="bell" size={18} />{unread > 0 && <span />}</Link><details className="cp-provider-account"><summary aria-label="Account menu"><span className="cp-provider-avatar">{initials}</span></summary><div className="cp-provider-account-popover"><strong>{account?.fullName}</strong><span>{account?.email}</span><Link to="/provider/settings">Profile & settings</Link>{scope && <button type="button" onClick={changeScope}>Switch organization</button>}<button type="button" onClick={() => void signOut()}>Sign out</button>{logoutError && <small role="alert">{logoutError}</small>}</div></details></div></header>
      <main className="cp-provider-main"><ScopeContext.Provider value={scope}>{scope ? <div key={`${scope.organizationId}:${location.pathname}`} className="cp-provider-route">{children}</div> : <ProviderScopeNotice value={candidate} onChange={setCandidate} submit={submitScope} busy={scopeBusy} error={scopeError}/>}</ScopeContext.Provider></main>
    </div>
  </div>;
}

function pageTitle(pathname: string): string { const parts = pathname.split('/').filter(Boolean); const section = parts[1] ?? 'dashboard'; const leaf = parts.at(-1); if (section === 'templates' && leaf === 'new') return 'Create template'; if (section === 'templates' && leaf === 'edit') return 'Edit template'; return ({ dashboard: 'Control center', vms: 'Virtual machines', revenue: 'Revenue analytics', usage: 'Usage analytics', audit: 'Audit activity', templates: 'VM templates' } as Record<string,string>)[section] ?? section.replace(/[-_]/g,' ').replace(/\b\w/g, letter => letter.toUpperCase()); }

export function ProviderPage({ eyebrow = 'Provider portal', title, description, actions, children }: { eyebrow?: string; title: string; description?: string; actions?: ReactNode; children: ReactNode }) { const section = useLocation().pathname.split('/')[2]; const art = ['templates','capacity','pricing','policies'].includes(section) ? 'configuration' : ['deals','support','customers'].includes(section) ? 'negotiation' : ['orders','vms','usage'].includes(section) ? 'operations' : 'cloud'; return <div className="cp-provider-page"><div className={`cp-provider-page-header${section ? ' cp-provider-section-header' : ''}`} data-portal-reveal><div><p className="cp-provider-eyebrow">{eyebrow}</p><h1>{title}</h1>{description && <p className="cp-provider-description">{description}</p>}</div>{actions && <div className="cp-provider-actions">{actions}</div>}{section && <PortalArt kind={art} className="cp-provider-section-art"/>}</div>{children}</div>; }
export function ProviderPanel({ title, icon, children, className = '' }: { title?: string; icon?: string; children: ReactNode; className?: string }) { return <section className={`cp-provider-panel ${className}`} data-portal-reveal>{title && <div className="cp-provider-panel-title"><h2>{title}</h2>{icon && <PortalIcon name={icon} size={18} />}</div>}{children}</section>; }
export function ProviderMetric({ label, value, note, icon = 'overview', to }: { label: string; value: ReactNode; note?: string; icon?: string; to?: string }) { const content = <><div><span>{label}</span><span className="cp-provider-metric-icon"><PortalIcon name={icon} size={18}/></span></div><strong>{value}</strong>{note && <small>{note}</small>}{to && <span className="cp-provider-metric-link">View details <PortalIcon name="arrow" size={13}/></span>}</>; return to ? <Link to={to} className="cp-provider-metric cp-provider-metric-click" data-portal-reveal>{content}</Link> : <article className="cp-provider-metric" data-portal-reveal>{content}</article>; }
export function ProviderButton({ children, kind = 'primary', ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'primary' | 'secondary' | 'danger' }) { return <button {...props} className={`cp-provider-button cp-provider-button-${kind} ${props.className ?? ''}`}>{children}</button>; }
export function ProviderStatus({ value }: { value: unknown }) { const text = providerText(value); const tone = /failed|rejected|overdue|terminated|cancelled|suspended/i.test(text) ? 'danger' : /^(active|running|paid|approved|completed|ready|verified|available|accepted)$/i.test(text) ? 'success' : 'neutral'; return <span className={`cp-provider-status cp-provider-status-${tone}`}>{text.replaceAll('_', ' ')}</span>; }
export function ProviderState({ loading, error, empty, children }: { loading?: boolean; error?: string; empty?: boolean; children?: ReactNode }) { if (loading) return <div className="cp-provider-state" data-portal-reveal><span className="cp-provider-spinner" /><span>Loading authoritative provider data…</span></div>; if (error) return <div className="cp-provider-state cp-provider-state-error" role="alert" data-portal-reveal><PortalIcon name="alert" size={22} /><strong>Provider data unavailable</strong><p>{error}</p></div>; if (empty) return <div className="cp-provider-state" data-portal-reveal><PortalIcon name="cloud" size={26} /><strong>No records in this view</strong><p>The backend returned an empty result for the selected organization and filters.</p></div>; return <>{children}</>; }
export function formatMetric(value: unknown): string { return value === null || value === undefined || value === '' || !Number.isFinite(Number(value)) ? '—' : Number(value).toLocaleString(); }
export { providerDate, providerMoney, providerText, providerNumber };
export function asRecord(value: unknown): JsonRecord { return typeof value === 'object' && value !== null ? value as JsonRecord : {}; }
export function asArray(value: unknown): JsonRecord[] { return Array.isArray(value) ? value.filter((entry): entry is JsonRecord => typeof entry === 'object' && entry !== null) : []; }
export function ScopeRequired({ children }: { children: ReactNode }) { const scope = useProviderScope(); return scope ? <>{children}</> : null; }
export function ProviderHero({ eyebrow, title, description, art = 'cloud', children }: { eyebrow: string; title: string; description: string; art?: 'cloud' | 'configuration' | 'negotiation' | 'operations'; children?: ReactNode }) { return <section className="cp-provider-hero" data-portal-reveal><div className="cp-provider-hero-content"><p className="cp-provider-eyebrow">{eyebrow}</p><h2>{title}</h2><p>{description}</p>{children && <div className="cp-provider-hero-actions">{children}</div>}</div><PortalArt kind={art} className="cp-provider-hero-art" eager /></section>; }
