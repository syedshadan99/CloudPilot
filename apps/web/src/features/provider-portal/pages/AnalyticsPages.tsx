import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PortalIcon } from '../../../components/workspace/PortalVisuals';
import { ProviderPage, ProviderPanel, ProviderState, ProviderMetric, ScopeRequired, asArray, asRecord, formatMetric, providerMoney, providerNumber, providerText, useProviderScope } from '../ProviderShell';
import { providerApi, type JsonRecord } from '../api/provider';
import { ProviderTrend, ProviderDistribution } from '../ProviderCharts';

export function ProviderRevenuePage() { return <ScopeRequired><RevenueContent /></ScopeRequired>; }
function RevenueContent() {
  const scope = useProviderScope()!; const [data, setData] = useState<JsonRecord | null>(null); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  useEffect(() => { let live = true; void Promise.all([providerApi.analyticsRevenue(scope), providerApi.analyticsDiscounts(scope), providerApi.analyticsDeals(scope)]).then(([revenue, discounts, deals]) => { if (live) setData({ revenue, discounts, deals }); }).catch((reason) => { if (live) setError(reason instanceof Error ? reason.message : 'Unable to load revenue analytics.'); }).finally(() => { if (live) setLoading(false); }); return () => { live = false; }; }, [scope.organizationId]);
  const revenue = asRecord(data?.revenue); const discounts = asRecord(data?.discounts); const deals = asRecord(data?.deals);
  const currencies = asArray(revenue.currencyGroups); const stages = asArray(asRecord(deals.conversion).stages); const accepted = asArray(discounts.accepted); const trend = asArray(revenue.trend);
  return <ProviderPage eyebrow="Insights / revenue" title="Revenue intelligence" description="Financial facts stay separated by currency and accounting source. This page does not label invoicing as recognized revenue." actions={<Link className="cp-provider-button cp-provider-button-secondary" to="/provider/billing"><PortalIcon name="billing" size={15} />Billing reconciliation</Link>}>
    <ProviderState loading={loading} error={error}>
      <div className="cp-provider-grid cp-provider-grid-4"><ProviderMetric label="Accepted offer records" value={accepted.length ? accepted.reduce((total, row) => total + providerNumber(row.acceptedOfferCount), 0) : '—'} note="Accepted offers across currency groups" icon="check" /><ProviderMetric label="Discount groups" value={accepted.length} note="Accepted discounts by currency" icon="scale" /><ProviderMetric label="Invoiced currencies" value={currencies.length} note="Currency groups returned" icon="invoice" /><ProviderMetric label="Trend points" value={trend.length} note="Source-grounded periods" icon="usage" /></div>
      <ProviderPanel title="Currency-separated financial facts" icon="billing"><div className="cp-provider-grid cp-provider-grid-2">{currencies.map((row) => <div className="cp-provider-financial-card" key={providerText(row.currency)}><h3>{providerText(row.currency)}</h3><dl className="cp-provider-kv"><div><dt>Invoiced amount</dt><dd>{providerMoney(row.invoicedAmount)}</dd></div><div><dt>Verified simulated payments</dt><dd>{providerMoney(row.verifiedSimulatedPayments)}</dd></div><div><dt>Overdue amount</dt><dd>{providerMoney(row.overdueAmount)}</dd></div><div><dt>Outstanding</dt><dd>{providerMoney(row.outstandingAmount)}</dd></div></dl></div>)}</div></ProviderPanel>
      <div className="cp-provider-grid cp-provider-grid-2"><ProviderPanel title="Issued amount trend" icon="usage"><ProviderTrend rows={trend} valueKey="invoicedAmount" labelKey="period" /></ProviderPanel><ProviderPanel title="Conversion evidence" icon="offers"><dl className="cp-provider-kv">{stages.map((row, index) => <div key={index}><dt>{providerText(row.stage ?? row.name ?? row.label).replaceAll('_', ' ')}</dt><dd>{providerText(row.count ?? row.value)}</dd></div>)}</dl><p className="cp-provider-empty-note">Stages count distinct customers, not cumulative revenue.</p></ProviderPanel></div>
      <ProviderPanel title="Accepted discounts by currency" icon="scale">{accepted.length ? <div className="cp-provider-grid cp-provider-grid-3">{accepted.map(row => <ProviderMetric key={providerText(row.currency)} label={providerText(row.currency)} value={`${providerText(row.averageAcceptedDiscountPercent)}%`} note={`${providerText(row.acceptedOfferCount)} accepted offers`} icon="scale"/>)}</div> : <p className="cp-provider-empty-note">No accepted discounts were returned.</p>}</ProviderPanel>
      <p className="cp-provider-alert">{providerText(revenue.semantics, 'Invoiced amounts and verified simulated payments are reported as separate persisted facts.')}</p>
    </ProviderState>
  </ProviderPage>;
}

export function ProviderUsagePage() { return <ScopeRequired><UsageContent /></ScopeRequired>; }
function UsageContent() {
  const scope = useProviderScope()!; const [data, setData] = useState<JsonRecord | null>(null); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  useEffect(() => { let live = true; void Promise.all([providerApi.analyticsVms(scope), providerApi.analyticsOverview(scope)]).then(([vms, overview]) => { if (live) setData({ vms, overview }); }).catch((reason) => { if (live) setError(reason instanceof Error ? reason.message : 'Unable to load usage analytics.'); }).finally(() => { if (live) setLoading(false); }); return () => { live = false; }; }, [scope.organizationId]);
  const vms = asRecord(data?.vms); const overview = asRecord(data?.overview);
  const states = asArray(vms.stateDistribution);
  const usageTrend = asArray(vms.usageTrend ?? vms.trend);
  return <ProviderPage eyebrow="Insights / resources" title="Usage and capacity" description="Current VM lifecycle evidence and persisted simulated resource utilization." actions={<Link className="cp-provider-button cp-provider-button-secondary" to="/provider/vms"><PortalIcon name="server" size={15} />Open VM fleet</Link>}>
    <ProviderState loading={loading} error={error}>
      <div className="cp-provider-grid cp-provider-grid-4"><ProviderMetric label="Running VMs" value={formatMetric(asRecord(overview.metrics).activeVirtualMachines ?? states.find((row) => row.state === 'RUNNING')?.count)} note="Current RUNNING state" icon="server" /><ProviderMetric label="Provisioning failures" value={formatMetric(vms.provisioningFailures)} note="Persisted failed jobs" icon="alert" /><ProviderMetric label="State groups" value={states.length} note="Returned lifecycle states" icon="activity" /><ProviderMetric label="Usage days" value={usageTrend.length || '—'} note="Persisted daily usage aggregates" icon="usage" /></div>
      <div className="cp-provider-grid cp-provider-grid-2"><ProviderPanel title="VM state distribution" icon="server"><div className="cp-provider-state-bars"><ProviderDistribution rows={states}/>{states.length ? states.map((row) => <div className="cp-provider-state-bar" key={providerText(row.state)}><span>{providerText(row.state)}</span><i><b style={{ width: `${Math.min(100, providerNumber(row.count) / Math.max(1, ...states.map((item) => providerNumber(item.count))) * 100)}%` }} /></i><strong>{providerNumber(row.count)}</strong></div>) : <p className="cp-provider-empty-note">No VM states were returned.</p>}</div></ProviderPanel><ProviderPanel title="Average CPU utilization (%)" icon="usage"><ProviderTrend rows={usageTrend} valueKey="avgCpuPercent" labelKey="period" empty="No usage telemetry has been persisted for this organization yet." /></ProviderPanel></div>
      <ProviderPanel title="Capacity interpretation" icon="cloud"><p className="cp-provider-empty-note">Active VM counts use the backend's RUNNING definition. Usage trend points reflect persisted simulated CPU utilization averaged by UTC day.</p></ProviderPanel>
    </ProviderState>
  </ProviderPage>;
}
