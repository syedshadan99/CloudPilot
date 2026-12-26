import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { PortalIcon, PortalArt } from '../../../components/workspace/PortalVisuals';
import { ProviderButton, ProviderPage, ProviderPanel, ProviderState, ProviderStatus, ScopeRequired, asArray, asRecord, providerDate, providerMoney, providerNumber, providerText, useProviderScope } from '../ProviderShell';
import { providerApi, paymentLabel, pageNumber, pageCount, type JsonRecord, type Page } from '../api/provider';
import { useAuth } from '../../auth/context/AuthProvider';

const ALL_VM_STATES = [
  'CREATING',
  'PROVISIONING',
  'BOOTING',
  'RUNNING',
  'STOPPING',
  'STOPPED',
  'RESTARTING',
  'RESIZING',
  'SUSPENDED',
  'TERMINATING',
  'TERMINATED',
  'FAILED',
] as const;

function usePageData(loader: () => Promise<Page<JsonRecord>>, key: string) {
  const [result, setResult] = useState<Page<JsonRecord> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true; setLoading(true); setError('');
    void loader().then((value) => { if (live) setResult(value); }).catch((reason) => { if (live) setError(reason instanceof Error ? reason.message : `Unable to load ${key}.`); }).finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [key]);
  return { result, loading, error };
}

export function ProviderOrdersPage() { return <ScopeRequired><OrdersContent /></ScopeRequired>; }
function OrdersContent() {
  const scope = useProviderScope()!; const [params, setParams] = useSearchParams();
  const [revision, reload] = useState(0);
  const [provDetail, setProvDetail] = useState<JsonRecord | null>(null);
  const [provError, setProvError] = useState('');
  const [provBusy, setProvBusy] = useState(false);
  const [provMessage, setProvMessage] = useState('');
  const status = params.get('status') || undefined;
  const query = { ...scope, orderStatus: status, page: pageNumber(params.get('page') ?? 1), pageSize: 50 };
  const state = usePageData(() => providerApi.orders(query), `${scope.organizationId}:${status}:${query.page}:${revision}`);
  const rows = state.result?.data ?? [];
  const selected = rows.find(row => row.id === params.get('orderId'));

  useEffect(() => {
    setProvDetail(null); setProvError(''); setProvMessage('');
  }, [selected?.id]);

  async function inspectProvisioning(orderId: string) {
    setProvBusy(true); setProvError(''); setProvMessage('');
    try {
      setProvDetail(await providerApi.provisioningByOrder(orderId));
    } catch (reason) {
      setProvError(reason instanceof Error ? reason.message : 'Unable to load provisioning status.');
    } finally { setProvBusy(false); }
  }

  async function retryProvisioning(orderId: string) {
    if (!window.confirm('Queue a provisioning job for this verified order?')) return;
    setProvBusy(true); setProvError(''); setProvMessage('');
    try {
      const job = await providerApi.retryProvisioning(orderId);
      setProvDetail(job);
      setProvMessage('Provisioning job queued.');
      reload(n => n + 1);
    } catch (reason) {
      setProvError(reason instanceof Error ? reason.message : 'Unable to queue provisioning job.');
    } finally { setProvBusy(false); }
  }

  return <ProviderPage eyebrow="Operations / commerce" title="Orders" description="Accepted order commitments and their payment/provisioning evidence, scoped to the provider organization." actions={<ProviderButton kind="secondary" disabled={state.loading} onClick={() => reload(n => n + 1)}><PortalIcon name="activity" size={15} />Refresh</ProviderButton>}>
    <ProviderState loading={state.loading} error={state.error}>
      <ProviderPanel title="Order commitments" icon="orders">
        <div className="cp-provider-filter"><label className="cp-provider-field"><span>Status</span><select value={status ?? ''} onChange={(event) => setParams(event.target.value ? { status: event.target.value } : {})}><option value="">All states</option>{['pending_payment', 'payment_verified', 'provisioning', 'provisioning_failed', 'active', 'suspended', 'cancelled', 'completed'].map((item) => <option key={item}>{item}</option>)}</select></label></div>
        {!rows.length && <p className="cp-provider-empty-note">No records match the current filters.</p>}
        <div className="cp-provider-table-wrap"><table className="cp-provider-table"><thead><tr><th>Order</th><th>Customer</th><th>Accepted terms</th><th>Payment</th><th>Provisioning</th><th>Status</th></tr></thead><tbody>{rows.map((row) => <tr key={providerText(row.id)}><td><button type="button" className="cp-provider-link-button" onClick={() => setParams(old => { const copy = new URLSearchParams(old); copy.set('orderId', providerText(row.id)); return copy; })}>{providerText(row.orderNumber, providerText(row.id))}</button><span>{providerDate(row.acceptedAt)}</span></td><td>{providerText(row.customerName)}</td><td>{providerMoney(row.finalPrice, providerText(row.currency))}<span>{providerText(row.billingCycle)}</span></td><td><ProviderStatus value={paymentLabel(row)} /></td><td><ProviderStatus value={row.provisioningStatus ?? 'not started'} /></td><td><ProviderStatus value={row.status} /></td></tr>)}</tbody></table></div>
        {selected && <section className="cp-provider-detail" data-portal-reveal>
          <h3>Order evidence · {providerText(selected.orderNumber)}</h3>
          <div className="cp-provider-order-timeline">{[['Agreement', selected.acceptedAt], ['Invoice', selected.invoiceStatus], ['Payment', paymentLabel(selected)], ['Provisioning', selected.provisioningStatus], ['VM', selected.vmState]].map(([label, value]) => <div key={String(label)}><strong>{String(label)}</strong><span>{label === 'Agreement' ? providerDate(value) : providerText(value, 'Not recorded')}</span></div>)}</div>
          <dl className="cp-provider-kv"><div><dt>Accepted price</dt><dd>{providerMoney(selected.finalPrice, providerText(selected.currency))}</dd></div><div><dt>Invoice</dt><dd>{providerText(selected.invoiceId)}</dd></div></dl>
          <div className="cp-provider-form-actions">
            {Boolean(selected.vmId) && <Link className="cp-provider-inline-link" to={`/provider/vms/${providerText(selected.vmId)}`}>Open linked VM</Link>}
            <ProviderButton kind="secondary" type="button" disabled={provBusy} onClick={() => void inspectProvisioning(providerText(selected.id))}>Inspect provisioning</ProviderButton>
            {(selected.status === 'payment_verified' || selected.status === 'provisioning_failed' || selected.provisioningStatus === 'FAILED') && <ProviderButton type="button" disabled={provBusy} onClick={() => void retryProvisioning(providerText(selected.id))}>Queue provisioning</ProviderButton>}
          </div>
          {provMessage && <p className="cp-provider-success" role="status">{provMessage}</p>}
          {provError && <p className="cp-provider-form-error" role="alert">{provError}</p>}
          {provDetail && <dl className="cp-provider-kv"><div><dt>Job ID</dt><dd>{providerText(asRecord(provDetail.job ?? provDetail).id)}</dd></div><div><dt>Job status</dt><dd><ProviderStatus value={asRecord(provDetail.job ?? provDetail).status} /></dd></div><div><dt>Attempts</dt><dd>{providerText(asRecord(provDetail.job ?? provDetail).attemptCount)} / {providerText(asRecord(provDetail.job ?? provDetail).maxAttempts)}</dd></div><div><dt>Last error</dt><dd>{providerText(asRecord(provDetail.job ?? provDetail).lastError, 'None')}</dd></div></dl>}
        </section>}
        {params.get('orderId') && !selected && !state.loading && <p className="cp-provider-empty-note">The requested order is not on this page. Browse the other pages to locate it.</p>}
        <ProviderPagination page={query.page} result={state.result} onPage={next => setParams(old => { const copy = new URLSearchParams(old); copy.set('page', String(next)); return copy; })}/>
      </ProviderPanel>
    </ProviderState>
  </ProviderPage>;
}

export function ProviderVmsPage() { return <ScopeRequired><VmsContent /></ScopeRequired>; }
function VmsContent() {
  const scope = useProviderScope()!; const [params, setParams] = useSearchParams();
  const [revision, reload] = useState(0);
  const stateFilter = params.get('state') || undefined;
  const query = { ...scope, vmState: stateFilter, page: pageNumber(params.get('page') ?? 1), pageSize: 50 };
  const state = usePageData(() => providerApi.vms(query), `${scope.organizationId}:${stateFilter}:${query.page}:${revision}`);
  const rows = state.result?.data ?? [];
  return <ProviderPage eyebrow="Operations / resources" title="Virtual machines" description="Provider-linked VM lifecycle state and configuration evidence. Console credentials are never returned by this reporting surface." actions={<ProviderButton kind="secondary" disabled={state.loading} onClick={() => reload(n => n + 1)}><PortalIcon name="activity" size={15} />Refresh</ProviderButton>}>
    <ProviderState loading={state.loading} error={state.error}>
      <ProviderPanel title="Resource fleet" icon="server">
        <div className="cp-provider-filter"><label className="cp-provider-field"><span>Lifecycle state</span><select value={stateFilter ?? ''} onChange={(event) => setParams(event.target.value ? { state: event.target.value } : {})}><option value="">All states</option>{ALL_VM_STATES.map((item) => <option key={item}>{item}</option>)}</select></label></div>
        <div className="cp-provider-vm-grid">{rows.map((row) => <article className="cp-provider-vm-card" key={providerText(row.id)}><PortalArt kind="operations" className="cp-provider-vm-art"/><div className="cp-provider-vm-head"><div><h2>{providerText(row.hostname, providerText(row.simulatedVmId, providerText(row.id)))}</h2><span>{providerText(row.customerName)} · {providerText(row.region)}</span></div><ProviderStatus value={row.state} /></div><div className="cp-provider-pills"><span className="cp-provider-pill">{providerText(row.cpuCores)} vCPU</span><span className="cp-provider-pill">{providerText(row.ramGb)} GB RAM</span><span className="cp-provider-pill">{providerText(row.storageGb)} GB</span></div><dl className="cp-provider-kv"><div><dt>Provisioning</dt><dd>{providerText(row.provisioningStatus)}</dd></div><div><dt>Created</dt><dd>{providerDate(row.createdAt)}</dd></div></dl><Link className="cp-provider-inline-link" to={`/provider/vms/${providerText(row.id)}`}>Open resource <PortalIcon name="arrow" size={14} /></Link></article>)}</div>
        {!rows.length && <p className="cp-provider-empty-note">No virtual machines match these filters.</p>}
        <ProviderPagination page={query.page} result={state.result} onPage={next => setParams(old => { const copy = new URLSearchParams(old); copy.set('page', String(next)); return copy; })}/>
      </ProviderPanel>
    </ProviderState>
  </ProviderPage>;
}

export function ProviderVmDetailPage() { return <ScopeRequired><VmDetailContent /></ScopeRequired>; }
function VmDetailContent() {
  const { id = '' } = useParams(); const scope = useProviderScope()!; const { account } = useAuth();
  const [data, setData] = useState<JsonRecord | null>(null); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const [actionError, setActionError] = useState(''); const [busy, setBusy] = useState(false); const [revision, reload] = useState(0);

  useEffect(() => {
    let live = true; setLoading(true); setError('');
    void providerApi.vm(id, scope).then((value) => { if (live) setData(value); }).catch((reason) => { if (live) setError(reason instanceof Error ? reason.message : 'Unable to load VM detail.'); }).finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [id, scope.organizationId, revision]);

  const row = asRecord(data?.vm);
  const events = asArray(data?.stateEvents);
  const history = asArray(data?.configurationHistory);
  const upgrades = asArray(data?.upgradeRequests);

  async function decideUpgrade(requestId: string, decision: 'approve' | 'reject') {
    if (!account || busy) return;
    const reason = decision === 'reject' ? (window.prompt('Rejection reason:') ?? '').trim() : '';
    if (decision === 'reject' && !reason) return;
    if (decision === 'approve' && !window.confirm('Approve and apply this VM configuration resize?')) return;
    setBusy(true); setActionError('');
    try {
      if (decision === 'approve') await providerApi.approveUpgrade(requestId, account.id);
      else await providerApi.rejectUpgrade(requestId, account.id, reason);
      reload(n => n + 1);
    } catch (reasonErr) {
      setActionError(reasonErr instanceof Error ? reasonErr.message : 'Unable to update upgrade request.');
    } finally { setBusy(false); }
  }

  return <ProviderPage eyebrow="Operations / resources" title={providerText(row.hostname, 'VM detail')} description="Organization-scoped VM lifecycle, configuration history, and upgrade requests." actions={<Link className="cp-provider-button cp-provider-button-secondary" to="/provider/vms"><PortalIcon name="arrow" size={15} />Back to VMs</Link>}>
    <ProviderState loading={loading} error={error} empty={!loading && !error && !row.id}>
      <ProviderPanel title="Resource state" icon="server">
        <div className="cp-provider-grid cp-provider-grid-3"><ProviderMetricLocal label="Lifecycle" value={<ProviderStatus value={row.state} />} /><ProviderMetricLocal label="Provisioning" value={providerText(row.provisioningStatus)} /><ProviderMetricLocal label="Simulated identifier" value={providerText(row.simulatedVmId)} /></div>
        <dl className="cp-provider-kv"><div><dt>Customer</dt><dd>{providerText(row.customerName)} ({providerText(row.customerEmail)})</dd></div><div><dt>Order</dt><dd>{providerText(row.orderNumber, providerText(row.orderId))}</dd></div><div><dt>Configuration</dt><dd>{providerText(row.operatingSystem)} · {providerText(row.cpuCores)} vCPU · {providerText(row.ramGb)} GB RAM · {providerText(row.storageGb)} GB storage</dd></div><div><dt>Created</dt><dd>{providerDate(row.createdAt)}</dd></div><div><dt>Provisioning error</dt><dd>{providerText(row.provisioningError, 'None recorded')}</dd></div></dl>
      </ProviderPanel>
      <div className="cp-provider-grid cp-provider-grid-2">
        <ProviderPanel title="Lifecycle events" icon="activity">
          {events.length ? <ul className="cp-provider-list">{events.map((ev, i) => <li key={providerText(ev.id, String(i))}><div><strong>{providerText(ev.action)} · {providerText(ev.fromState)} → {providerText(ev.toState)}</strong><span>{providerText(ev.note, 'No note')} {ev.actorName ? `· ${providerText(ev.actorName)}` : ''}</span></div><time>{providerDate(ev.createdAt)}</time></li>)}</ul> : <p className="cp-provider-empty-note">No VM state events recorded.</p>}
        </ProviderPanel>
        <ProviderPanel title="Configuration history" icon="settings">
          {history.length ? <ul className="cp-provider-list">{history.map((h, i) => { const cfg = asRecord(h.configuration); return <li key={providerText(h.id, String(i))}><div><strong>Version {providerText(h.versionNumber)}</strong><span>{providerText(cfg.cpuCores)} vCPU · {providerText(cfg.ramGb)} GB RAM · {providerText(cfg.storageGb)} GB</span></div><time>{providerDate(h.effectiveFrom)}</time></li>; })}</ul> : <p className="cp-provider-empty-note">No configuration history recorded.</p>}
        </ProviderPanel>
      </div>
      <ProviderPanel title="Upgrade / resize requests" icon="scale">
        {actionError && <p className="cp-provider-form-error" role="alert">{actionError}</p>}
        {upgrades.length ? <div className="cp-provider-table-wrap"><table className="cp-provider-table"><thead><tr><th>Requested specs</th><th>Monthly diff</th><th>Status</th><th>Requested</th><th>Actions</th></tr></thead><tbody>{upgrades.map((u) => { const reqCfg = asRecord(u.requestedConfiguration); const pending = u.status === 'requested' || u.status === 'PENDING_APPROVAL'; return <tr key={providerText(u.id)}><td>{providerText(reqCfg.cpuCores)} vCPU · {providerText(reqCfg.ramGb)} GB RAM · {providerText(reqCfg.storageGb)} GB</td><td>{providerMoney(u.priceDifference, providerText(u.currency))}</td><td><ProviderStatus value={u.status} /></td><td>{providerDate(u.requestedAt)}</td><td>{pending ? <div className="cp-provider-actions"><ProviderButton disabled={busy} onClick={() => void decideUpgrade(providerText(u.id), 'approve')}>Approve</ProviderButton><ProviderButton kind="danger" disabled={busy} onClick={() => void decideUpgrade(providerText(u.id), 'reject')}>Reject</ProviderButton></div> : <span>{providerText(u.rejectionReason, 'Processed')}</span>}</td></tr>; })}</tbody></table></div> : <p className="cp-provider-empty-note">No resize or upgrade requests for this VM.</p>}
      </ProviderPanel>
    </ProviderState>
  </ProviderPage>;
}
function ProviderMetricLocal({ label, value }: { label: string; value: React.ReactNode }) { return <div className="cp-provider-metric"><span>{label}</span><strong>{value}</strong></div>; }

export function ProviderBillingPage() { return <ScopeRequired><BillingContent /></ScopeRequired>; }
function BillingContent() {
  const scope = useProviderScope()!; const [data, setData] = useState<JsonRecord | null>(null); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  useEffect(() => { let live = true; void providerApi.analyticsBilling({ ...scope, page: 1, pageSize: 25 }).then((value) => { if (live) setData(value); }).catch((reason) => { if (live) setError(reason instanceof Error ? reason.message : 'Unable to load billing analytics.'); }).finally(() => { if (live) setLoading(false); }); return () => { live = false; }; }, [scope.organizationId]);
  const statuses = asRecord(data?.invoiceStatusCounts); const byCurrency = asArray(data?.byCurrency);
  return <ProviderPage eyebrow="Finance / billing" title="Billing overview" description="Invoice status counts are aggregated independently from the invoice page; financial amounts remain separated by currency and source fact." actions={<Link className="cp-provider-button cp-provider-button-secondary" to="/provider/invoices"><PortalIcon name="invoice" size={15} />Open invoices</Link>}>
    <ProviderState loading={loading} error={error}>
      <div className="cp-provider-grid cp-provider-grid-4">{Object.entries(statuses).map(([status, value]) => <ProviderMetricLocal key={status} label={status.replaceAll('_', ' ')} value={providerNumber(value).toLocaleString()} />)}</div>
      <ProviderPanel title="Financial facts by currency" icon="billing"><div className="cp-provider-grid cp-provider-grid-2">{byCurrency.map((row) => <div className="cp-provider-financial-card" key={providerText(row.currency)}><h3>{providerText(row.currency)}</h3><dl className="cp-provider-kv"><div><dt>Invoiced</dt><dd>{providerMoney(row.invoicedAmount)}</dd></div><div><dt>Verified simulated payments</dt><dd>{providerMoney(row.verifiedSimulatedPayments)}</dd></div><div><dt>Outstanding</dt><dd>{providerMoney(row.outstandingAmount)}</dd></div><div><dt>Overdue</dt><dd>{providerMoney(row.overdueAmount)}</dd></div></dl></div>)}</div></ProviderPanel>
      <p className="cp-provider-alert">These values are provider-attributable invoice facts. They are not recognized revenue, bank settlement or profit margin.</p>
    </ProviderState>
  </ProviderPage>;
}

export function ProviderInvoicesPage() { return <ScopeRequired><InvoicesContent /></ScopeRequired>; }
function InvoicesContent() {
  const scope = useProviderScope()!; const [params, setParams] = useSearchParams();
  const [revision, reload] = useState(0);
  const [detail, setDetail] = useState<JsonRecord | null>(null);
  const [detailError, setDetailError] = useState('');
  const status = params.get('status') || undefined;
  const selectedId = params.get('invoiceId');
  const query = { ...scope, invoiceStatus: status, page: pageNumber(params.get('page') ?? 1), pageSize: 50 };
  const state = usePageData(() => providerApi.invoices(query), `${scope.organizationId}:${status}:${query.page}:${revision}`);
  const rows = state.result?.data ?? [];
  const selected = rows.find(row => row.id === selectedId);

  useEffect(() => {
    if (!selectedId) { setDetail(null); setDetailError(''); return; }
    let live = true; setDetailError('');
    void providerApi.invoice(selectedId, scope).then((value) => { if (live) setDetail(value); }).catch((reason) => { if (live) setDetailError(reason instanceof Error ? reason.message : 'Unable to load invoice line items.'); });
    return () => { live = false; };
  }, [selectedId, scope.organizationId, revision]);

  return <ProviderPage eyebrow="Finance / invoice ledger" title="Invoices" description="Provider-attributable invoice allocations, including recurring invoices with no order header. Shared invoices are not duplicated as whole totals." actions={<ProviderButton kind="secondary" disabled={state.loading} onClick={() => reload(n => n + 1)}><PortalIcon name="activity" size={15} />Refresh</ProviderButton>}>
    <ProviderState loading={state.loading} error={state.error}>
      <ProviderPanel title="Attributed invoice records" icon="invoice">
        <div className="cp-provider-filter"><label className="cp-provider-field"><span>Status</span><select value={status ?? ''} onChange={(event) => setParams(event.target.value ? { status: event.target.value } : {})}><option value="">All statuses</option>{['issued', 'partially_paid', 'paid', 'overdue', 'void', 'uncollectible'].map((item) => <option key={item}>{item}</option>)}</select></label></div>
        {!rows.length && <p className="cp-provider-empty-note">No records match the current filters.</p>}
        <div className="cp-provider-table-wrap"><table className="cp-provider-table"><thead><tr><th>Invoice</th><th>Type</th><th>Currency</th><th>Status</th><th>Provider allocation</th><th>Outstanding</th><th>Issued</th></tr></thead><tbody>{rows.map((row) => <tr key={providerText(row.id)}><td><button type="button" className="cp-provider-link-button" onClick={() => setParams(old => { const copy = new URLSearchParams(old); copy.set('invoiceId', providerText(row.id)); return copy; })}>{providerText(row.invoiceNumber, providerText(row.id))}</button><span>{providerText(row.customerId)}</span></td><td>{providerText(row.invoiceType)}</td><td>{providerText(row.currency)}</td><td><ProviderStatus value={row.status} /></td><td>{providerMoney(row.providerAmount, providerText(row.currency))}</td><td>{providerMoney(row.providerOutstanding, providerText(row.currency))}</td><td>{providerDate(row.issuedAt)}</td></tr>)}</tbody></table></div>
        {selected && <section className="cp-provider-detail" data-portal-reveal>
          <h3>Invoice allocation · {providerText(selected.invoiceNumber)}</h3>
          <dl className="cp-provider-kv"><div><dt>Provider amount</dt><dd>{providerMoney(selected.providerAmount, providerText(selected.currency))}</dd></div><div><dt>Outstanding</dt><dd>{providerMoney(selected.providerOutstanding, providerText(selected.currency))}</dd></div><div><dt>Verified simulated payments</dt><dd>{providerMoney(selected.providerVerifiedPayments, providerText(selected.currency))}</dd></div><div><dt>Attribution</dt><dd>{providerText(selected.attributionScope)}</dd></div><div><dt>Due</dt><dd>{providerDate(selected.dueAt)}</dd></div></dl>
          {detailError && <p className="cp-provider-form-error" role="alert">{detailError}</p>}
          {asArray(detail?.items).length > 0 && <><h4>Attributed line items</h4><ul className="cp-provider-list">{asArray(detail?.items).map((item, idx) => <li key={providerText(item.id, String(idx))}><div><strong>{providerText(item.description)}</strong><span>{providerText(item.itemType)} · qty {providerText(item.quantity)}</span></div><span>{providerMoney(item.amount, providerText(selected.currency))}</span></li>)}</ul></>}
          {asArray(detail?.payments).length > 0 && <><h4>Verified simulated payments</h4><ul className="cp-provider-list">{asArray(detail?.payments).map((pay, idx) => <li key={providerText(pay.id, String(idx))}><div><strong>{providerText(pay.paymentReference)}</strong><span><ProviderStatus value={pay.status} /></span></div><span>{providerMoney(pay.amount, providerText(pay.currency))}</span></li>)}</ul></>}
        </section>}
        <ProviderPagination page={query.page} result={state.result} onPage={next => setParams(old => { const copy = new URLSearchParams(old); copy.set('page', String(next)); return copy; })}/>
      </ProviderPanel>
    </ProviderState>
  </ProviderPage>;
}

function ProviderPagination({ page, result, onPage }: { page: number; result: Page<JsonRecord> | null; onPage: (page: number) => void }) { return <div className="cp-provider-pagination"><span>Page {page} of {pageCount(result)} · {result?.pagination?.total ?? result?.data.length ?? 0} records</span><div className="cp-provider-pagination-actions"><ProviderButton kind="secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</ProviderButton><ProviderButton kind="secondary" disabled={page >= pageCount(result)} onClick={() => onPage(page + 1)}>Next</ProviderButton></div></div>; }
