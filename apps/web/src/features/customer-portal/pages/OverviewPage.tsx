import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, CustomerShell, EmptyState, ErrorState, LoadingState, MetricCard, Panel, PortalPage, SimulationNote, StatusBadge, formatDate, money, recordValue } from "../../../components/workspace/CustomerShell";
import { PortalArt, PortalIcon } from "../../../components/workspace/PortalVisuals";
import { ResourceStateChart } from "../../../components/workspace/PortalCharts";
import { useAuth } from "../../auth/context/AuthProvider";
import { portalApi, type AccountProfile, type Invoice, type Offer, type Onboarding, type Order, type Vm } from "../../../lib/api/portal";

type DashboardData = { account?: AccountProfile; onboarding?: Onboarding; vms?: Vm[]; offers?: Offer[]; orders?: Order[]; invoices?: Invoice[]; billing?: Record<string, unknown>; notifications?: Record<string, unknown>[] };

function readArray<T>(value: unknown): T[] { return Array.isArray(value) ? value as T[] : []; }
function displayName(account: AccountProfile | undefined, fallback: string): string { return account?.fullName?.split(" ")[0] || fallback; }

export function OverviewPage() {
  const { account } = useAuth();
  const navigate = useNavigate();
  const promptInput = useRef<HTMLInputElement>(null);
  const [data, setData] = useState<DashboardData>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    const [accountResult, onboardingResult, vmResult, offerResult, orderResult, invoiceResult, billingResult, notificationResult] = await Promise.allSettled([
      portalApi.account(), portalApi.onboarding(), portalApi.vms(account?.id), portalApi.offers(), portalApi.orders(), portalApi.invoices(), portalApi.billingSummary(), account ? portalApi.notifications(account.id, true) : Promise.resolve([]),
    ]);
    const next: DashboardData = {};
    if (accountResult.status === "fulfilled") next.account = accountResult.value;
    if (onboardingResult.status === "fulfilled") next.onboarding = onboardingResult.value;
    if (vmResult.status === "fulfilled") next.vms = vmResult.value;
    if (offerResult.status === "fulfilled") next.offers = offerResult.value.data;
    if (orderResult.status === "fulfilled") next.orders = orderResult.value.data;
    if (invoiceResult.status === "fulfilled") next.invoices = invoiceResult.value.data;
    if (billingResult.status === "fulfilled") next.billing = billingResult.value;
    if (notificationResult.status === "fulfilled") next.notifications = notificationResult.value;
    setData(next);
    if (Object.keys(next).length === 0) setError(new Error("No dashboard data could be loaded."));
    setLoading(false);
  }, [account?.id]);

  useEffect(() => { void load(); }, [load]);
  async function startNegotiation(prompt?: string) {
    const session = await portalApi.createSession(account?.id ?? "", "Customer workspace negotiation");
    navigate(`/app/negotiation/${session.id}`, { state: prompt ? { draft: prompt } : undefined });
  }

  if (loading && !Object.keys(data).length) return <CustomerShell title="Overview"><PortalPage code="C01" title="Your cloud workspace"><LoadingState /></PortalPage></CustomerShell>;
  if (error && !Object.keys(data).length) return <CustomerShell title="Overview"><PortalPage code="C01" title="Your cloud workspace"><ErrorState error={error} retry={() => void load()} /></PortalPage></CustomerShell>;

  const activeVms = (data.vms ?? []).filter((vm) => String(vm.state ?? "").toUpperCase() === "RUNNING");
  const pendingOffers = (data.offers ?? []).filter((offer) => /presented|countered|pending_provider_review|approved/i.test(String(offer.status ?? "")));
  const billing = data.billing ?? {};
  const billingTotals = Array.isArray(billing.totals) ? billing.totals.filter((value): value is Record<string, unknown> => Boolean(value && typeof value === "object")) : [];
  const billValue = billingTotals.length === 1 ? recordValue(billingTotals[0], "outstanding", "balance", "amountDue") : undefined;
  const billCurrency = billingTotals.length === 1 ? recordValue(billingTotals[0], "currency") : undefined;
  const setupIncomplete = data.onboarding && data.onboarding.status !== "completed" && data.onboarding.status !== "skipped";

  return <CustomerShell title="Overview"><PortalPage code="C01" title={`Your cloud workspace, ${displayName(data.account, account?.fullName?.split(" ")[0] ?? "there")}`} description="A clear view of your infrastructure, offers and costs." actions={<><Button variant="secondary" onClick={() => navigate("/app/catalog")}>Browse catalog</Button><Button onClick={() => void startNegotiation()}>Start negotiation</Button></>}>
    <div className="cp-grid cp-grid-4">
      <MetricCard label="Active VMs" value={data.vms ? String(activeVms.length) : "—"} caption="Running owned infrastructure" href="/app/vms" />
      <MetricCard label="Pending offers" value={data.offers ? String(pendingOffers.length) : "—"} caption="Review and negotiation" href="/app/offers" />
      <MetricCard label="Orders" value={data.orders ? String(data.orders.length) : "—"} caption="Confirmed commitments" href="/app/orders" />
      <MetricCard label="Balance" value={billValue === undefined ? "—" : money(billValue, billCurrency)} caption={billValue === undefined ? "Reported by billing" : "Authoritative billing summary"} href="/app/billing" />
    </div>
    <section className="cp-hero" data-portal-reveal><PortalArt kind="cloud" className="cp-hero-art" eager /><div className="cp-hero-content"><p className="cp-eyebrow">Cloud intelligence</p><h2>What would you like to deploy?</h2><p>Describe your workload. CloudPilot will help you configure resources and negotiate a validated offer.</p><form className="cp-hero-form" onSubmit={(event) => { event.preventDefault(); const value = new FormData(event.currentTarget).get("prompt"); void startNegotiation(typeof value === "string" ? value : undefined); }}><input ref={promptInput} name="prompt" aria-label="Describe your workload" placeholder="I need a Linux server for my application…" /><Button type="submit"><PortalIcon name="arrow" size={15} /> Send</Button></form><div className="cp-hero-suggestions" aria-label="Suggested workload prompts">{[{label:"Host a website",prompt:"I need a Linux server to host my website."},{label:"Compare configurations",prompt:"Help me compare CPU, memory and storage configurations."},{label:"Explore billing options",prompt:"Explain the available cloud billing cycles."}].map(item => <button type="button" key={item.label} onClick={() => { if (promptInput.current) { promptInput.current.value = item.prompt; promptInput.current.focus(); } }}>{item.label}</button>)}</div></div></section>
    {setupIncomplete ? <section className="cp-setup-banner" data-portal-reveal><div><strong>Personalize your cloud experience</strong><span>Resume guided setup whenever you are ready.</span></div><Link className="cp-button cp-button-secondary" to="/app/setup">Continue setup</Link></section> : null}
    <div className="cp-dashboard-grid">
      <Panel title="Resource overview"><ResourceStateChart vms={data.vms} /></Panel>
      <Panel title="Your virtual machines"><VmSummary vms={data.vms} /></Panel>
    </div>
    <div className="cp-grid cp-grid-2"><Panel title="Recent invoices"><InvoiceSummary invoices={data.invoices} /></Panel><Panel title="Recent activity"><ActivitySummary notifications={data.notifications} orders={data.orders} /></Panel></div>
    <Panel title="Pending offers"><OfferSummary offers={pendingOffers} /></Panel>
    <SimulationNote />
  </PortalPage></CustomerShell>;
}

function VmSummary({ vms }: { vms?: Vm[] }) {
  if (!vms?.length) return <EmptyState title="No virtual machines yet" description="Start with a catalog configuration or a guided negotiation." action={<Link className="cp-inline-link" to="/app/catalog">Browse catalog</Link>} />;
  return <ul className="cp-list">{vms.slice(0, 4).map((vm) => <li className="cp-list-item" key={vm.id}><div><strong>{String(recordValue(vm, "hostname", "name", "simulated_vm_id") ?? "Virtual machine")}</strong><span>{String(recordValue(vm, "state") ?? "State unavailable")} · {String(recordValue(vm, "cpu_cores", "cpuCores") ?? "—")} vCPU</span></div><StatusBadge value={recordValue(vm, "state")} /></li>)}</ul>;
}
function InvoiceSummary({ invoices }: { invoices?: Invoice[] }) {
  if (!invoices?.length) return <EmptyState title="No invoices yet" description="Issued invoices will appear here after a confirmed order or billing event." action={<Link className="cp-inline-link" to="/app/invoices">View invoices</Link>} />;
  return <ul className="cp-list">{invoices.slice(0, 4).map((invoice) => <li className="cp-list-item" key={invoice.id}><div><strong>{String(recordValue(invoice, "invoiceNumber", "id") ?? "Invoice")}</strong><span>{formatDate(recordValue(invoice, "issuedAt", "issued_at"))} · {money(recordValue(invoice, "total"), invoice.currency)}</span></div><Link className="cp-inline-link" to={`/app/invoices/${invoice.id}`}>Open</Link></li>)}</ul>;
}
function OfferSummary({ offers }: { offers: Offer[] }) {
  if (!offers.length) return <EmptyState title="No pending offers" description="Validated offers will appear here when CloudPilot has a proposal ready for review." action={<Link className="cp-inline-link" to="/app/negotiation">Start negotiation</Link>} />;
  return <ul className="cp-list">{offers.slice(0, 4).map((offer) => <li className="cp-list-item" key={offer.id}><div><strong>Offer {offer.id.slice(0, 8)}</strong><span>{money(recordValue(offer, "finalPrice", "final_price"), offer.currency)} · expires {formatDate(offer.expiresAt ?? recordValue(offer, "expires_at"))}</span></div><Link className="cp-inline-link" to={`/app/offers/${offer.id}`}>Review</Link></li>)}</ul>;
}
function ActivitySummary({ notifications, orders }: { notifications?: Record<string, unknown>[]; orders?: Order[] }) {
  const items = [...(notifications ?? []).slice(0, 2).map((item) => ({ id: String(item.id), label: String(item.title ?? "Notification"), date: recordValue(item, "createdAt", "created_at") })), ...(orders ?? []).slice(0, 2).map((order) => ({ id: order.id, label: `Order ${String(recordValue(order, "orderNumber") ?? order.id.slice(0, 8))}`, date: recordValue(order, "acceptedAt", "accepted_at", "createdAt", "created_at") }))];
  if (!items.length) return <EmptyState title="No recent activity" description="Owned offers, orders and notifications will be shown here when available." action={<Link className="cp-inline-link" to="/app/activity">View activity coverage</Link>} />;
  return <ul className="cp-list">{items.map((item) => <li className="cp-list-item" key={`${item.id}-${String(item.date)}`}><div><strong>{item.label}</strong><span>{formatDate(item.date)}</span></div><Link className="cp-inline-link" to="/app/activity">View</Link></li>)}</ul>;
}
