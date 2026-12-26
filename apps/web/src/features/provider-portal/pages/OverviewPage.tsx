import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PortalIcon } from '../../../components/workspace/PortalVisuals';
import { asArray, asRecord, formatMetric, ProviderHero, ProviderMetric, ProviderPage, ProviderPanel, ProviderState, ScopeRequired, providerDate, providerMoney, providerText, useProviderScope } from '../ProviderShell';
import { formatDecimal2, providerApi, type JsonRecord } from '../api/provider';
import { ProviderTrend, ProviderDistribution } from '../ProviderCharts';
import { useAuth } from '../../auth/context/AuthProvider';

export function ProviderOverviewPage() {
  return <ScopeRequired><ProviderOverviewContent /></ScopeRequired>;
}

function ProviderOverviewContent() {
  const scope = useProviderScope()!; const { account } = useAuth();
  const [data, setData] = useState<JsonRecord | null>(null);
  const [revenue, setRevenue] = useState<JsonRecord | null>(null);
  const [deals, setDeals] = useState<JsonRecord | null>(null);
  const [vms, setVms] = useState<JsonRecord | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true); const [chartErrors, setChartErrors] = useState<string[]>([]); const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let live = true; setLoading(true); setError(''); setChartErrors([]); setData(null); setRevenue(null); setDeals(null); setVms(null);
    void providerApi.dashboard(scope).then(value => { if (live) setData(value); }).catch(reason => { if (live) setError(reason instanceof Error ? reason.message : 'Unable to load dashboard.'); }).finally(() => { if (live) setLoading(false); });
    const sources = [['Revenue', providerApi.analyticsRevenue(scope), setRevenue], ['Deals', providerApi.analyticsDeals(scope), setDeals], ['VMs', providerApi.analyticsVms(scope), setVms]] as const;
    for (const [label, request, setter] of sources) void request.then(value => { if (live) setter(value); }).catch(reason => { if (live) setChartErrors(old => [...old, `${label}: ${reason instanceof Error ? reason.message : 'Unavailable'}`]); });
    return () => { live = false; };
  }, [scope.organizationId, refresh]);
  const metrics = asRecord(data?.metrics);
  const financials = asArray(data?.financialsByCurrency);
  const activity = asArray(data?.recentActivity);
  const trend = asArray(revenue?.trend);
  const byStatus = asArray(deals?.byStatus);
  const vmStates = asArray(vms?.stateDistribution);
  return <ProviderPage eyebrow="Provider overview" title="Provider Control Center" description="Platform health, commerce and operations in one workspace." actions={<><button className="cp-provider-button cp-provider-button-secondary" type="button" onClick={() => setRefresh(n => n + 1)} disabled={loading}><PortalIcon name="activity" size={16}/>Refresh</button><Link className="cp-provider-button cp-provider-button-secondary" to="/provider/revenue"><PortalIcon name="usage" size={16} />Open analytics</Link></>}>
    <ProviderState loading={loading} error={error}>
      <ProviderHero eyebrow="Provider intelligence" title="Your platform, in focus." description="Monitor resources, customer relationships and commercial exceptions." art="cloud">{account?.role === 'provider_admin' && <Link to="/provider/templates/new">Create template <PortalIcon name="arrow" size={15}/></Link>}<Link to="/provider/deals?status=pending_provider_review">Review pending deals <PortalIcon name="arrow" size={15}/></Link></ProviderHero>
      <div className="cp-provider-grid cp-provider-grid-4">{[
        ['Customers', metrics.totalCustomers, 'Distinct provider relationships', 'profile', '/provider/customers'],
        ['Active VMs', metrics.activeVirtualMachines, 'Running resources', 'server', '/provider/vms?state=RUNNING'],
        ['Pending review', metrics.pendingDealReviews, 'Offers requiring action', 'offers', '/provider/deals?status=pending_provider_review'],
        ['Accepted offers', metrics.acceptedOffers, 'Accepted in selected window', 'check', '/provider/deals?status=accepted'],
        ['Completed orders', metrics.completedOrders, 'Orders marked completed', 'orders', '/provider/orders?status=completed'],
        ['Failed provisioning', metrics.failedProvisioningJobs, 'Failed jobs in the window', 'alert', '/provider/orders?status=provisioning_failed'],
        ['Initial invoices', metrics.issuedInitialInvoices, 'Issued initial invoices', 'invoice', '/provider/invoices'],
        ['Overdue invoices', metrics.overdueInvoiceCount, 'Provider-attributable count', 'billing', '/provider/invoices?status=overdue'],
      ].map(([label, value, note, icon, to]) => <ProviderMetric key={String(label)} label={String(label)} value={formatMetric(value)} note={String(note)} icon={String(icon)} to={String(to)} />)}</div>
      {chartErrors.length > 0 && <div className="cp-provider-alert" role="alert">{chartErrors.join(' · ')}</div>}
      <div className="cp-provider-dashboard-grid">
        <ProviderPanel title="Revenue trend by currency" icon="usage"><ProviderTrend rows={trend} valueKey="invoicedAmount" labelKey="period" empty="No time-series points returned."/></ProviderPanel>
        <ProviderPanel title="Infrastructure & VM fleet" icon="server"><ProviderDistribution rows={vmStates}/><Link className="cp-provider-inline-link" to="/provider/vms">Open virtual machines <PortalIcon name="arrow" size={14}/></Link></ProviderPanel>
      </div>
      <div className="cp-provider-dashboard-grid">
        <ProviderPanel title="Issued amounts and verified simulated payments" icon="billing"><div className="cp-provider-grid cp-provider-grid-2">{financials.length ? financials.map((row) => <FinancialCard key={providerText(row.currency)} row={row} />) : <p className="cp-provider-empty-note">No issued invoice allocations are present for this scope and window.</p>}</div></ProviderPanel>
        <ProviderPanel title="Review signal" icon="offers"><div className="cp-provider-highlight"><strong>{metrics.averageAcceptedDiscountPercent == null ? '—' : `${formatDecimal2(metrics.averageAcceptedDiscountPercent)}%`}</strong><span>Average accepted discount</span><small>Calculated from accepted offer records; it is not a margin estimate.</small></div><Link className="cp-provider-inline-link" to="/provider/deals">Review current deals <PortalIcon name="arrow" size={14} /></Link></ProviderPanel>
      </div>
      <div className="cp-provider-grid cp-provider-grid-2">
        <ProviderPanel title="Deal funnel evidence" icon="offers"><div className="cp-provider-pills">{byStatus.length ? byStatus.map((row) => <span className="cp-provider-pill" key={providerText(row.status)}>{providerText(row.status)} · {formatMetric(row.count)}</span>) : <span className="cp-provider-pill">No deal events in this window</span>}</div><ProviderDistribution rows={byStatus} labelKey="status"/></ProviderPanel>
        <ProviderPanel title="Recent provider activity" icon="activity">{activity.length ? <ul className="cp-provider-list">{activity.slice(0, 8).map((item, index) => <li key={providerText(item.id, String(index))}><div><strong>{providerText(item.eventType, providerText(item.action, 'Provider event'))}</strong><span>{providerText(item.entityType)} · {providerText(item.entityId)}{item.actorName ? ` · ${providerText(item.actorName)}` : ''}</span></div><time>{providerDate(item.createdAt ?? item.occurredAt)}</time></li>)}</ul> : <p className="cp-provider-empty-note">No recent activity is available for this organization.</p>}<Link className="cp-provider-inline-link" to="/provider/audit">View audit activity <PortalIcon name="arrow" size={14} /></Link></ProviderPanel>
      </div>
    </ProviderState>
  </ProviderPage>;
}

function FinancialCard({ row }: { row: JsonRecord }) { return <div className="cp-provider-financial-card"><div><span>{providerText(row.currency)}</span><ProviderMetric label="Invoiced" value={providerMoney(row.invoicedAmount, '')} note="Issued invoice allocations" icon="invoice" /></div><dl className="cp-provider-kv"><div><dt>Verified simulated payments</dt><dd>{providerMoney(row.verifiedSimulatedPayments)}</dd></div><div><dt>Outstanding</dt><dd>{providerMoney(row.outstandingAmount)}</dd></div><div><dt>Overdue</dt><dd>{providerMoney(row.overdueAmount)}</dd></div></dl></div>; }
