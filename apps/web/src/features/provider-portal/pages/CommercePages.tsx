import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { PortalIcon, PortalArt } from '../../../components/workspace/PortalVisuals';
import { ProviderButton, ProviderPage, ProviderPanel, ProviderState, ProviderStatus, ScopeRequired, asArray, asRecord, providerDate, providerMoney, providerNumber, providerText, useProviderScope } from '../ProviderShell';
import { formatDecimal2, providerApi, templatePayload, pageNumber, pageCount, type JsonRecord, type Page } from '../api/provider';
import { useAuth } from '../../auth/context/AuthProvider';
import { ProviderPricingRules, ProviderPolicyEditor } from '../ProviderCommerceEditors';

const ALL_DEAL_STATUSES = [
  'draft',
  'presented',
  'countered',
  'pending_provider_review',
  'approved',
  'accepted',
  'declined',
  'expired',
  'rejected',
  'cancelled',
] as const;

function slugify(text: string): string {
  return text.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export function ProviderTemplatesPage() { return <ScopeRequired><TemplatesContent /></ScopeRequired>; }
function TemplatesContent() {
  const scope = useProviderScope()!; const { account } = useAuth(); const [params, setParams] = useSearchParams();
  const page = pageNumber(params.get('page') ?? 1); const [result, setResult] = useState<Page<JsonRecord> | null>(null);
  const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const admin = account?.role === 'provider_admin';
  useEffect(() => {
    let live = true; setLoading(true); setError('');
    void providerApi.templates({ ...scope, page, pageSize: 24 }).then((value) => { if (live) setResult(value); }).catch((reason) => { if (live) setError(reason instanceof Error ? reason.message : 'Unable to load templates.'); }).finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [scope.organizationId, page]);
  const rows = result?.data ?? [];
  return <ProviderPage eyebrow="Commerce / catalog" title="VM templates" description="Manage provider-owned resource templates and inspect the capacity records that support them." actions={admin ? <Link className="cp-provider-button cp-provider-button-primary" to="/provider/templates/new"><PortalIcon name="catalog" size={15} />Create template</Link> : undefined}>
    <ProviderState loading={loading} error={error} empty={!loading && !error && !rows.length}>
      <ProviderPanel title="Catalog" icon="catalog">
        <div className="cp-provider-template-grid">{rows.map((row) => <article className="cp-provider-template-card" key={providerText(row.id)}>
          <PortalArt kind="configuration" className="cp-provider-template-art"/>
          <div className="cp-provider-template-head"><div><h2>{providerText(row.name, 'Unnamed template')}</h2><span>{providerText(row.slug)}</span></div><ProviderStatus value={row.availability ?? (row.active ? 'active' : 'inactive')} /></div>
          <p>{providerText(row.description, 'No description was persisted for this template.')}</p>
          <div className="cp-provider-pills"><span className="cp-provider-pill">{providerText(row.cpuCores)} vCPU</span><span className="cp-provider-pill">{providerText(row.ramGb)} GB RAM</span><span className="cp-provider-pill">{providerText(row.storageGb)} GB storage</span><span className="cp-provider-pill">{providerText(row.region)}</span></div>
          <Link className="cp-provider-inline-link" to={`/provider/templates/${providerText(row.id)}/edit`}>Open template <PortalIcon name="arrow" size={14} /></Link>
        </article>)}</div>
        <div className="cp-provider-pagination"><span>Page {page} · {result?.pagination?.total ?? rows.length} templates</span><div className="cp-provider-pagination-actions"><ProviderButton kind="secondary" disabled={page <= 1} onClick={() => setParams({ page: String(page - 1) })}>Previous</ProviderButton><ProviderButton kind="secondary" disabled={page >= pageCount(result)} onClick={() => setParams({ page: String(page + 1) })}>Next</ProviderButton></div></div>
      </ProviderPanel>
    </ProviderState>
  </ProviderPage>;
}

export function ProviderTemplateEditorPage() { return <ScopeRequired><TemplateEditorContent /></ScopeRequired>; }
function TemplateEditorContent() {
  const { id } = useParams(); const { account } = useAuth(); const scope = useProviderScope()!; const navigate = useNavigate();
  const [form, setForm] = useState<JsonRecord>({ name: '', slug: '', description: '', cpuCores: 2, ramGb: 4, storageGb: 50, storageType: 'ssd', operatingSystem: 'Ubuntu 24.04 LTS', bandwidthMbps: 100, region: 'simulated-1', availability: 'available', pricingVersionId: '', capacityPoolId: '' });
  const [slugTouched, setSlugTouched] = useState(Boolean(id));
  const [pricingVersions, setPricingVersions] = useState<JsonRecord[]>([]);
  const [capacityPools, setCapacityPools] = useState<JsonRecord[]>([]);
  const [loading, setLoading] = useState(Boolean(id)); const [busy, setBusy] = useState(false); const [message, setMessage] = useState(''); const [error, setError] = useState('');
  const admin = account?.role === 'provider_admin';

  useEffect(() => {
    let live = true;
    if (id) {
      setLoading(true);
      void providerApi.template(id, scope).then((value) => { if (live) setForm((current) => ({ ...current, ...value })); }).catch((reason) => { if (live) setError(reason instanceof Error ? reason.message : 'Unable to load this template.'); }).finally(() => { if (live) setLoading(false); });
    }
    if (admin) {
      void providerApi.pricingVersions({ ...scope, page: 1, pageSize: 50 }).then((r) => { if (live) setPricingVersions(r.data ?? []); }).catch(() => undefined);
      void providerApi.capacityPools({ ...scope, page: 1, pageSize: 50 }).then((r) => { if (live) setCapacityPools(r.data ?? []); }).catch(() => undefined);
    }
    return () => { live = false; };
  }, [id, scope.organizationId, admin]);

  const update = (key: string, value: string) => {
    setForm((current) => {
      const next: JsonRecord = { ...current, [key]: ['cpuCores', 'ramGb', 'storageGb', 'bandwidthMbps'].includes(key) ? Number(value) : value };
      if (key === 'name' && !id && !slugTouched) next.slug = slugify(value);
      return next;
    });
    if (key === 'slug') setSlugTouched(true);
  };

  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      const body = templatePayload(form, id ? undefined : scope.organizationId);
      if (id) { const saved = await providerApi.updateTemplate(id, scope, body); setForm((cur) => ({ ...cur, ...saved })); }
      else await providerApi.createTemplate(body);
      setMessage('Template saved.');
      if (!id) navigate('/provider/templates');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to save this template.');
    } finally { setBusy(false); }
  }

  async function changeState(state: 'activate' | 'deactivate' | 'retire') {
    if (!id || busy || !window.confirm(`Confirm ${state} for this template? Existing orders remain historical records.`)) return;
    setBusy(true); setError(''); setMessage('');
    try {
      const updated = await providerApi.templateState(id, scope, state);
      setForm((cur) => ({ ...cur, ...updated }));
      setMessage('Template status updated.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to update template status.');
    } finally { setBusy(false); }
  }

  if (!admin) {
    return <ProviderPage eyebrow="Commerce / catalog" title={id ? providerText(form.name, 'Template detail') : 'Create VM template'} description="Template mutations are limited to provider administrators and authorized organization owner/admin memberships." actions={<Link className="cp-provider-button cp-provider-button-secondary" to="/provider/templates"><PortalIcon name="arrow" size={15} />Back to templates</Link>}>
      <ProviderState loading={loading} error={error}>
        {id && form.id ? <ProviderPanel title="Template specifications (read-only)" icon="catalog">
          <dl className="cp-provider-kv">
            <div><dt>Slug</dt><dd>{providerText(form.slug)}</dd></div>
            <div><dt>Status</dt><dd><ProviderStatus value={form.availability ?? (form.active ? 'active' : 'inactive')} /></dd></div>
            <div><dt>Compute & memory</dt><dd>{providerText(form.cpuCores)} vCPU · {providerText(form.ramGb)} GB RAM</dd></div>
            <div><dt>Storage & network</dt><dd>{providerText(form.storageGb)} GB ({providerText(form.storageType)}) · {providerText(form.bandwidthMbps)} Mbps</dd></div>
            <div><dt>OS & region</dt><dd>{providerText(form.operatingSystem)} · {providerText(form.region)}</dd></div>
            <div><dt>Description</dt><dd>{providerText(form.description)}</dd></div>
          </dl>
        </ProviderPanel> : <ProviderPanel title="Read-only provider staff access" icon="security"><p className="cp-provider-empty-note">Your provider role can inspect templates, but creating or editing templates requires a provider administrator account.</p></ProviderPanel>}
      </ProviderState>
    </ProviderPage>;
  }

  return <ProviderPage eyebrow="Commerce / catalog" title={id ? 'Edit VM template' : 'Create VM template'} description="The API validates resource bounds, supported operating systems, regions and provider ownership before persisting changes." actions={<Link className="cp-provider-button cp-provider-button-secondary" to="/provider/templates"><PortalIcon name="arrow" size={15} />Back to templates</Link>}>
    <ProviderState loading={loading} error={id && !form.id ? error : undefined}>
      <form className="cp-provider-panel" onSubmit={submit}>
        <div className="cp-provider-form-grid">
          {[['name', 'Name'], ['slug', 'Slug'], ['description', 'Description'], ['cpuCores', 'CPU cores'], ['ramGb', 'RAM GB'], ['storageGb', 'Storage GB'], ['storageType', 'Storage type'], ['operatingSystem', 'Operating system'], ['bandwidthMbps', 'Bandwidth Mbps'], ['region', 'Region'], ['availability', 'Availability']].map(([key, label]) => <label className={`cp-provider-field${key === 'description' ? ' cp-provider-span-2' : ''}`} key={key}>
            <span>{label}</span>
            {key === 'storageType' || key === 'operatingSystem' || key === 'availability'
              ? <select value={providerText(form[key], '')} onChange={event => update(key, event.target.value)}>{(key === 'storageType' ? ['hdd', 'ssd', 'nvme'] : key === 'operatingSystem' ? ['Ubuntu 24.04 LTS', 'Debian 12', 'Rocky Linux 9', 'Windows Server 2022'] : ['available', 'limited', 'unavailable', 'retired']).map(value => <option key={value}>{value}</option>)}</select>
              : key === 'description'
                ? <textarea value={providerText(form[key], '')} onChange={(event) => update(key, event.target.value)} />
                : <input readOnly={Boolean(id) && key === 'slug'} pattern={key === 'slug' ? '[a-z0-9]+(?:-[a-z0-9]+)*' : key === 'region' ? '[a-z0-9][a-z0-9-]{0,62}' : undefined} title={key === 'slug' ? 'Lowercase letters, numbers, and hyphens only (e.g. starter-vm)' : undefined} min={['cpuCores', 'ramGb', 'storageGb', 'bandwidthMbps'].includes(key) ? 1 : undefined} max={(({ cpuCores: 64, ramGb: 512, storageGb: 10240, bandwidthMbps: 100000 }) as Record<string, number>)[key]} step={['cpuCores', 'ramGb', 'storageGb', 'bandwidthMbps'].includes(key) ? 1 : undefined} required={['name', 'slug', 'cpuCores', 'ramGb', 'storageGb', 'storageType', 'operatingSystem', 'bandwidthMbps', 'region'].includes(key)} type={['cpuCores', 'ramGb', 'storageGb', 'bandwidthMbps'].includes(key) ? 'number' : 'text'} value={providerText(form[key], '')} onChange={(event) => update(key, event.target.value)} />}
          </label>)}
          <label className="cp-provider-field"><span>Pricing version (optional)</span><select value={providerText(form.pricingVersionId, '')} onChange={event => update('pricingVersionId', event.target.value)}><option value="">Default / none linked</option>{pricingVersions.map(v => <option key={providerText(v.id)} value={providerText(v.id)}>{providerText(v.versionName)} ({providerText(v.status)})</option>)}</select></label>
          <label className="cp-provider-field"><span>Capacity pool (optional)</span><select value={providerText(form.capacityPoolId, '')} onChange={event => update('capacityPoolId', event.target.value)}><option value="">Region default / none linked</option>{capacityPools.map(p => <option key={providerText(p.id)} value={providerText(p.id)}>{providerText(p.name)} ({providerText(p.region)})</option>)}</select></label>
        </div>
        {message && <p className="cp-provider-success" role="status">{message}</p>}
        {error && <p className="cp-provider-form-error" role="alert">{error}</p>}
        <div className="cp-provider-form-actions"><ProviderButton kind="secondary" type="button" onClick={() => navigate('/provider/templates')}>Cancel</ProviderButton><ProviderButton disabled={busy}>{busy ? 'Saving...' : 'Save template'}</ProviderButton></div>
        {id && <div className="cp-provider-form-actions"><ProviderStatus value={form.active ? 'active' : 'inactive'}/>{form.availability !== 'retired' && <><ProviderButton type="button" kind="secondary" disabled={busy} onClick={() => void changeState(form.active ? 'deactivate' : 'activate')}>{form.active ? 'Deactivate template' : 'Activate template'}</ProviderButton><ProviderButton type="button" kind="danger" disabled={busy} onClick={() => void changeState('retire')}>Retire template</ProviderButton></>}</div>}
      </form>
    </ProviderState>
  </ProviderPage>;
}

export function ProviderPricingPage() { return <ScopeRequired><PricingContent /></ScopeRequired>; }
function PricingContent() {
  const scope = useProviderScope()!; const { account } = useAuth(); const admin = account?.role === 'provider_admin';
  const [result, setResult] = useState<Page<JsonRecord> | null>(null); const [selected, setSelected] = useState<JsonRecord | null>(null);
  const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [newVersion, setNewVersion] = useState(false); const [creating, setCreating] = useState(false);
  const newVersionRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (newVersion) newVersionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, [newVersion]);
  const [form, setForm] = useState({ versionName: '', currency: 'USD', effectiveFrom: new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) });
  const load = () => { setLoading(true); setError(''); void providerApi.pricingHistory({ ...scope, page: 1, pageSize: 50 }).then(setResult).catch((reason) => setError(reason instanceof Error ? reason.message : 'Unable to load pricing history.')).finally(() => setLoading(false)); };
  useEffect(load, [scope.organizationId]);
  async function create(event: FormEvent) { event.preventDefault(); if (creating) return; setCreating(true); setError(''); try { await providerApi.createPricingVersion({ ...form, organizationId: scope.organizationId, effectiveFrom: new Date(form.effectiveFrom).toISOString() }); setNewVersion(false); load(); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to create pricing version.'); } finally { setCreating(false); } }
  return <ProviderPage eyebrow="Commerce / pricing" title="Pricing history" description="Immutable historical versions and pricing rules are shown in their original currency and effective period." actions={admin ? <ProviderButton onClick={() => setNewVersion((value) => !value)}><PortalIcon name="billing" size={15} />New draft version</ProviderButton> : undefined}>
    <ProviderState loading={loading} error={!result ? error : undefined}>
      {result && error && <p className="cp-provider-form-error" role="alert">{error}</p>}
      <div className="cp-provider-grid cp-provider-grid-2">
        <ProviderPanel title="Versions" icon="billing"><div className="cp-provider-table-wrap"><table className="cp-provider-table"><thead><tr><th>Version</th><th>Currency</th><th>Status</th><th>Effective</th><th>Usage</th></tr></thead><tbody>{(result?.data ?? []).map((row) => <tr key={providerText(row.id)}><td><button className="cp-provider-link-button" onClick={() => void providerApi.pricingVersion(providerText(row.id), scope).then(setSelected).catch((reason) => setError(reason instanceof Error ? reason.message : 'Unable to load pricing version.'))}>{providerText(row.versionName)}</button></td><td>{providerText(row.currency)}</td><td><ProviderStatus value={row.status} /></td><td>{providerDate(row.effectiveFrom)}</td><td>{providerNumber(row.offerCount)} offers / {providerNumber(row.orderCount)} orders</td></tr>)}</tbody></table></div></ProviderPanel>
        <ProviderPanel title={selected ? providerText(selected.versionName, 'Pricing version') : 'Select a version'} icon="scale">{selected ? <><dl className="cp-provider-kv"><div><dt>Currency</dt><dd>{providerText(selected.currency)}</dd></div><div><dt>Status</dt><dd><ProviderStatus value={selected.status} /></dd></div><div><dt>Effective range</dt><dd>{providerDate(selected.effectiveFrom)} → {providerDate(selected.effectiveTo)}</dd></div></dl><h3 className="cp-provider-subtitle">Rules</h3>{asArray(selected.rules).length ? asArray(selected.rules).map((rule) => <div className="cp-provider-rule-row" key={providerText(rule.id)}><strong>{providerText(rule.ruleType)}</strong><span>{providerMoney(rule.hourlyRate ?? rule.dailyRate ?? rule.monthlyRate ?? rule.unitPrice, providerText(selected.currency))}</span><small>Minimum {formatDecimal2(rule.minimumPrice)} · Max discount {formatDecimal2(rule.maximumDiscountPercent)}%</small></div>) : <p className="cp-provider-empty-note">This version has no persisted pricing rules.</p>}<ProviderPricingRules key={providerText(selected.id)} version={selected} onRefresh={async () => { const fresh = await providerApi.pricingVersion(providerText(selected.id), scope); setSelected(fresh); setResult(await providerApi.pricingHistory({ ...scope, page: 1, pageSize: 50 })); }}/></> : <p className="cp-provider-empty-note">Choose a version to inspect its immutable rules and references.</p>}</ProviderPanel>
      </div>
      {newVersion && admin && <div ref={newVersionRef}><ProviderPanel title="Create draft pricing version" icon="catalog"><form className="cp-provider-filter" onSubmit={create}><label className="cp-provider-field"><span>Name</span><input required value={form.versionName} onChange={(event) => setForm({ ...form, versionName: event.target.value })} /></label><label className="cp-provider-field"><span>Currency</span><select value={form.currency} onChange={(event) => setForm({ ...form, currency: event.target.value })}>{['USD', 'EUR', 'GBP', 'PKR'].map((value) => <option key={value}>{value}</option>)}</select></label><label className="cp-provider-field"><span>Effective from</span><input required type="datetime-local" value={form.effectiveFrom} onChange={(event) => setForm({ ...form, effectiveFrom: event.target.value })} /></label><ProviderButton disabled={creating}>{creating ? 'Creating…' : 'Create draft'}</ProviderButton></form></ProviderPanel></div>}
    </ProviderState>
  </ProviderPage>;
}

export function ProviderPoliciesPage() { return <ScopeRequired><PoliciesContent /></ScopeRequired>; }
function PoliciesContent() {
  const scope = useProviderScope()!; const { account } = useAuth(); const [result, setResult] = useState<Page<JsonRecord> | null>(null);
  const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [evaluation, setEvaluation] = useState<JsonRecord | null>(null);
  const [createOpen, setCreateOpen] = useState(false); const [evaluating, setEvaluating] = useState(false);
  const [form, setForm] = useState({ basePrice: '100.0000', proposedPrice: '90.0000', discountPercent: '10.0000', currency: 'USD' });
  useEffect(() => { let live = true; void providerApi.negotiationPolicies({ ...scope, page: 1, pageSize: 50 }).then((value) => { if (live) setResult(value); }).catch((reason) => { if (live) setError(reason instanceof Error ? reason.message : 'Unable to load negotiation policies.'); }).finally(() => { if (live) setLoading(false); }); return () => { live = false; }; }, [scope.organizationId]);
  async function evaluate(event: FormEvent) { event.preventDefault(); if (evaluating) return; setEvaluating(true); setError(''); setEvaluation(null); try { setEvaluation(await providerApi.evaluatePolicy({ ...form, organizationId: scope.organizationId })); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to evaluate policy.'); } finally { setEvaluating(false); } }
  return <ProviderPage eyebrow="Commerce / policy" title="Negotiation policies" description="Review the constraints that govern negotiated offers. Policy evaluation is advisory evidence; offer transitions remain backend-owned." actions={account?.role === 'provider_admin' ? <ProviderButton onClick={() => setCreateOpen(open => !open)}>{createOpen ? 'Close create form' : 'Create policy'}</ProviderButton> : undefined}>
    <ProviderState loading={loading} error={!result ? error : undefined}>
      {result && error && <p className="cp-provider-form-error" role="alert">{error}</p>}
      <div className="cp-provider-grid cp-provider-grid-2">
        <ProviderPanel title="Effective policies" icon="scale"><div className="cp-provider-table-wrap"><table className="cp-provider-table"><thead><tr><th>Name</th><th>Max discount</th><th>Minimum price</th><th>Status</th></tr></thead><tbody>{(result?.data ?? []).map((row) => <tr key={providerText(row.id)}><td><strong>{providerText(row.name)}</strong><span>{providerDate(row.effectiveFrom)}</span></td><td>{formatDecimal2(row.maximumDiscountPercent)}%</td><td>{providerMoney(row.minimumPrice, providerText(row.currency))}</td><td><ProviderStatus value={row.status ?? (row.active ? 'active' : 'inactive')} /></td></tr>)}</tbody></table></div></ProviderPanel>
        <ProviderPanel title="Evaluate a proposed price" icon="check"><form className="cp-provider-filter" onSubmit={evaluate}>{Object.entries(form).map(([key, value]) => key === 'currency' ? <label className="cp-provider-field" key={key}><span>Currency</span><select value={value} onChange={(event) => setForm({ ...form, [key]: event.target.value })}>{['USD', 'EUR', 'GBP', 'PKR'].map((item) => <option key={item}>{item}</option>)}</select></label> : <label className="cp-provider-field" key={key}><span>{key.replace(/([A-Z])/g, ' $1')}</span><input required value={value} onChange={(event) => setForm({ ...form, [key]: event.target.value })} /></label>)}<ProviderButton disabled={evaluating}>{evaluating ? 'Evaluating…' : 'Evaluate'}</ProviderButton></form>{evaluation && <div className="cp-provider-evaluation" data-portal-reveal><ProviderStatus value={evaluation.allowed ? 'allowed' : 'rejected'}/><dl className="cp-provider-kv"><div><dt>Policy</dt><dd>{providerText(evaluation.policyName)}</dd></div><div><dt>Maximum discount</dt><dd>{formatDecimal2(evaluation.maximumDiscountPercent)}%</dd></div><div><dt>Minimum price</dt><dd>{providerMoney(evaluation.minimumPrice, providerText(evaluation.currency, ''))}</dd></div><div><dt>Approval required</dt><dd>{evaluation.requiresApproval ? 'Yes' : 'No'}</dd></div><div><dt>Price floor satisfied</dt><dd>{evaluation.priceFloorSatisfied ? 'Yes' : 'No'}</dd></div></dl></div>}</ProviderPanel>
      </div>
      <ProviderPolicyEditor rows={result?.data ?? []} createOpen={createOpen} onClose={() => setCreateOpen(false)} onRefresh={async () => setResult(await providerApi.negotiationPolicies({ ...scope, page: 1, pageSize: 50 }))}/>
    </ProviderState>
  </ProviderPage>;
}

export function ProviderDealsPage() { return <ScopeRequired><DealsContent /></ScopeRequired>; }
function DealsContent() {
  const scope = useProviderScope()!; const [params, setParams] = useSearchParams();
  const status = params.get('status') || undefined; const customerId = params.get('customerId') || undefined;
  const [result, setResult] = useState<Page<JsonRecord> | null>(null); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  useEffect(() => {
    let live = true; setLoading(true); setError('');
    void providerApi.deals({ ...scope, status, customerId, page: pageNumber(params.get('page') ?? 1), pageSize: 50 }).then((value) => { if (live) setResult(value); }).catch((reason) => { if (live) setError(reason instanceof Error ? reason.message : 'Unable to load deals.'); }).finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [scope.organizationId, status, customerId, params.get('page')]);
  const rows = result?.data ?? [];
  return <ProviderPage eyebrow="Commerce / deals" title="Deals and review" description="Inspect offer state, customer context and authoritative commercial snapshots. Provider decisions never create an order by themselves." actions={<Link className="cp-provider-button cp-provider-button-secondary" to="/provider/deals?status=pending_provider_review"><PortalIcon name="offers" size={15} />Pending review</Link>}>
    <ProviderState loading={loading} error={error}>
      <ProviderPanel title="Offer ledger" icon="offers">
        <div className="cp-provider-filter"><label className="cp-provider-field"><span>Status</span><select value={status ?? ''} onChange={(event) => setParams(old => { const next = new URLSearchParams(old); if (event.target.value) next.set('status', event.target.value); else next.delete('status'); next.delete('page'); return next; })}><option value="">All states</option>{ALL_DEAL_STATUSES.map((item) => <option key={item} value={item}>{item.replaceAll('_', ' ')}</option>)}</select></label></div>
        <div className="cp-provider-table-wrap"><table className="cp-provider-table"><thead><tr><th>Customer</th><th>Offer</th><th>Commercial terms</th><th>Review</th><th>Expiration</th></tr></thead><tbody>{rows.map((row) => <tr key={providerText(row.id)}><td><strong>{providerText(asRecord(row.customer).fullName, providerText(row.customerName))}</strong><span>{providerText(asRecord(row.customer).email)}</span></td><td><Link to={`/provider/deals/${providerText(row.id)}`}>{providerText(row.pricingVersionName, providerText(row.id))}</Link></td><td>{providerMoney(asRecord(row.pricing).finalPrice ?? row.finalPrice, providerText(asRecord(row.pricing).currency, providerText(row.currency)))}</td><td><ProviderStatus value={row.status} /></td><td>{providerDate(row.expiresAt)}</td></tr>)}</tbody></table></div>
        {!rows.length && <p className="cp-provider-empty-note">No offers match these filters.</p>}
        <div className="cp-provider-pagination"><span>Page {pageNumber(params.get('page') ?? 1)} of {pageCount(result)}</span><div className="cp-provider-pagination-actions">{customerId && <ProviderButton kind="secondary" onClick={() => setParams({})}>Clear customer filter</ProviderButton>}<ProviderButton kind="secondary" disabled={pageNumber(params.get('page') ?? 1) <= 1} onClick={() => setParams(old => { const next = new URLSearchParams(old); next.set('page', String(pageNumber(old.get('page') ?? 1) - 1)); return next; })}>Previous</ProviderButton><ProviderButton kind="secondary" disabled={pageNumber(params.get('page') ?? 1) >= pageCount(result)} onClick={() => setParams(old => { const next = new URLSearchParams(old); next.set('page', String(pageNumber(old.get('page') ?? 1) + 1)); return next; })}>Next</ProviderButton></div></div>
      </ProviderPanel>
    </ProviderState>
  </ProviderPage>;
}

export function ProviderDealDetailPage() { return <ScopeRequired><DealDetailContent /></ScopeRequired>; }
function DealDetailContent() {
  const { id = '' } = useParams(); const scope = useProviderScope()!; const { account } = useAuth();
  const [data, setData] = useState<JsonRecord | null>(null); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const [reason, setReason] = useState(''); const [discount, setDiscount] = useState(''); const [busy, setBusy] = useState(false);
  const deal = asRecord(data?.deal ?? data); const evidence = asRecord(data?.evidence);
  const eligible = deal.status === 'pending_provider_review' && (!deal.expiresAt || new Date(String(deal.expiresAt)).getTime() > Date.now());
  useEffect(() => { let live = true; void providerApi.deal(id, scope).then((value) => { if (live) setData(value); }).catch((value) => { if (live) setError(value instanceof Error ? value.message : 'Unable to load deal evidence.'); }).finally(() => { if (live) setLoading(false); }); return () => { live = false; }; }, [id, scope.organizationId]);
  async function decision(type: 'approve' | 'reject' | 'override') {
    if (!eligible || busy) return;
    if (!reason.trim()) { setError('A non-empty reason is required for provider decisions.'); return; }
    if (type === 'override' && !/^(?:0|[1-9]\d?|100)(?:\.\d{1,2})?$/.test(discount.trim())) { setError('Enter a valid discount percentage (0 to 100, up to 2 decimal places).'); return; }
    if (!window.confirm(`Confirm ${type} for this offer? This does not create a customer order.`)) return;
    setBusy(true); setError('');
    try {
      if (type === 'override') await providerApi.overrideDeal(id, scope, { discountPercent: discount.trim(), reason: reason.trim() });
      else if (type === 'approve') await providerApi.approveOffer(id, scope, reason.trim());
      else await providerApi.rejectOffer(id, scope, reason.trim());
      setReason(''); setDiscount('');
      setData(await providerApi.deal(id, scope));
    } catch (value) { setError(value instanceof Error ? value.message : 'The provider decision could not be applied.'); } finally { setBusy(false); }
  }
  return <ProviderPage eyebrow="Commerce / deal review" title={providerText(asRecord(deal.customer).fullName, 'Deal detail')} description="The full provider review packet is linked to one organization-owned offer. Transcript content is limited to persisted customer and assistant messages." actions={<Link className="cp-provider-button cp-provider-button-secondary" to="/provider/deals"><PortalIcon name="arrow" size={15} />Back to deals</Link>}>
    <ProviderState loading={loading} error={!data ? error : undefined}>
      {data && error && <p role="alert" className="cp-provider-form-error">{error}</p>}
      <div className="cp-provider-grid cp-provider-grid-4"><div className="cp-provider-metric"><span>Offer status</span><strong><ProviderStatus value={deal.status} /></strong><small>{providerText(deal.id)}</small></div><div className="cp-provider-metric"><span>Final price</span><strong>{providerMoney(asRecord(deal.pricing).finalPrice ?? deal.finalPrice, providerText(asRecord(deal.pricing).currency, providerText(deal.currency)))}</strong><small>{providerText(deal.billingCycle)}</small></div><div className="cp-provider-metric"><span>Discount</span><strong>{formatDecimal2(asRecord(deal.pricing).discountPercent ?? deal.discountPercent, '0.00')}%</strong><small>Persisted offer snapshot</small></div><div className="cp-provider-metric"><span>Expires</span><strong>{providerDate(deal.expiresAt)}</strong><small>Server-enforced eligibility</small></div></div>
      <div className="cp-provider-grid cp-provider-grid-2"><ProviderPanel title="Deal evidence" icon="offers"><dl className="cp-provider-kv"><div><dt>Customer</dt><dd>{providerText(asRecord(deal.customer).fullName)}<br />{providerText(asRecord(deal.customer).email)}</dd></div><div><dt>Pricing version</dt><dd>{providerText(deal.pricingVersionName)}</dd></div><div><dt>Policy</dt><dd>{providerText(deal.negotiationPolicyId)}</dd></div><div><dt>Created</dt><dd>{providerDate(deal.createdAt)}</dd></div><div><dt>Accepted</dt><dd>{providerDate(deal.acceptedAt)}</dd></div></dl></ProviderPanel><ProviderPanel title="Review decision" icon="security">{account?.role === 'provider_admin' && eligible && <><label className="cp-provider-field"><span>Reason (required)</span><textarea value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Explain the provider decision..." /></label><div className="cp-provider-actions cp-provider-decision-actions"><ProviderButton disabled={busy} onClick={() => void decision('approve')}>Approve</ProviderButton><ProviderButton kind="danger" disabled={busy} onClick={() => void decision('reject')}>Reject</ProviderButton></div><label className="cp-provider-field"><span>Override discount percent</span><input value={discount} onChange={(event) => setDiscount(event.target.value)} placeholder="e.g. 8.50" /></label><ProviderButton kind="secondary" disabled={busy || !discount} onClick={() => void decision('override')}>Issue revised offer</ProviderButton><p className="cp-provider-empty-note">Overrides create immutable revised offers and still require customer acceptance. Existing orders and invoices are not edited.</p></>}{!eligible && <p className="cp-provider-empty-note">This offer is no longer eligible for a provider decision. Only an unexpired pending review can be changed.</p>}{account?.role !== 'provider_admin' && <p className="cp-provider-empty-note">Provider staff can review evidence, but only provider administrators may apply decisions in this workflow.</p>}</ProviderPanel></div>
      <ProviderPanel title="Negotiation transcript" icon="message">{asArray(evidence.transcript).length ? asArray(evidence.transcript).map((message, index) => <div className="cp-provider-transcript" key={providerText(message.id, String(index))}><span>{providerText(message.role)}</span><p>{providerText(message.content)}</p><time>{providerDate(message.createdAt)}</time></div>) : <p className="cp-provider-empty-note">No customer/assistant transcript messages were persisted for this offer.</p>}</ProviderPanel>
      <ProviderPanel title="Approval history and events" icon="activity"><ul className="cp-provider-timeline">{asArray(evidence.events).map((event, index) => <li key={providerText(event.id, String(index))}><span><PortalIcon name="activity" size={14}/></span><div><strong>{providerText(event.eventType).replaceAll('_', ' ')}</strong><p>{providerText(event.fromStatus)} → {providerText(event.toStatus)}</p><p>{providerText(event.reason, 'No reason recorded')} · {providerDate(event.createdAt)}</p></div></li>)}</ul>{!asArray(evidence.events).length && <p className="cp-provider-empty-note">No recorded transition events.</p>}<h3 className="cp-provider-subtitle">Provider decisions</h3><ul className="cp-provider-list">{asArray(evidence.approvals).map((event, index) => <li key={providerText(event.id, String(index))}><div><strong>{providerText(event.decision)}</strong><span>{providerText(event.reviewerName)} · {providerText(event.reason)}</span></div><time>{providerDate(event.decidedAt ?? event.createdAt)}</time></li>)}</ul></ProviderPanel>
    </ProviderState>
  </ProviderPage>;
}

export function ProviderCapacityPage() { return <ScopeRequired><CapacityContent /></ScopeRequired>; }
function CapacityContent() {
  const scope = useProviderScope()!; const { account } = useAuth(); const admin = account?.role === 'provider_admin';
  const [result, setResult] = useState<Page<JsonRecord> | null>(null); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const [revision, reload] = useState(0); const [selected, setSelected] = useState<JsonRecord | null>(null); const [editor, setEditor] = useState<'new' | 'edit' | null>(null);
  const [busy, setBusy] = useState(false); const [page, setPage] = useState(1); const [message, setMessage] = useState('');
  const [form, setForm] = useState({ name: '', region: 'simulated-1', totalCpuCores: 128, totalRamGb: 512, totalStorageGb: 10000, available: true });
  const detailRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (editor) { editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); editorRef.current?.querySelector('input')?.focus(); } }, [editor]);
  useEffect(() => { if (selected && !editor) detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, [selected, editor]);
  useEffect(() => { let live = true; setLoading(true); setError(''); void providerApi.capacityPools({ ...scope, page, pageSize: 25 }).then(value => { if (live) setResult(value); }).catch(reason => { if (live) setError(reason instanceof Error ? reason.message : 'Unable to load capacity pools.'); }).finally(() => { if (live) setLoading(false); }); return () => { live = false; }; }, [scope.organizationId, page, revision]);
  function begin(row?: JsonRecord) { setError(''); setMessage(''); setEditor(row ? 'edit' : 'new'); setForm(row ? { name: providerText(row.name, ''), region: providerText(row.region, ''), totalCpuCores: providerNumber(row.totalCpuCores), totalRamGb: providerNumber(row.totalRamGb), totalStorageGb: providerNumber(row.totalStorageGb), available: row.available === true } : { name: '', region: 'simulated-1', totalCpuCores: 128, totalRamGb: 512, totalStorageGb: 10000, available: true }); if (!row) setSelected(null); }
  async function open(row: JsonRecord) { if (busy) return; setBusy(true); setError(''); setEditor(null); try { setSelected(await providerApi.capacityPool(providerText(row.id), scope)); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to open pool.'); } finally { setBusy(false); } }
  async function save(event: FormEvent) { event.preventDefault(); if (busy || !admin) return; setBusy(true); setError(''); setMessage(''); try { const saved = editor === 'edit' && selected ? await providerApi.updateCapacityPool(providerText(selected.id), scope, form) : await providerApi.createCapacityPool({ ...form, organizationId: scope.organizationId }); setSelected(saved); setEditor(null); setMessage('Capacity pool saved.'); reload(n => n + 1); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to save capacity pool.'); } finally { setBusy(false); } }
  return <ProviderPage eyebrow="Commerce / catalog" title="Capacity pools" description="Manage simulated infrastructure capacity and inspect persisted reservations." actions={<><ProviderButton kind="secondary" onClick={() => reload(n => n + 1)}>Refresh</ProviderButton>{admin && <ProviderButton disabled={busy} onClick={() => begin()}>Create capacity pool</ProviderButton>}</>}>
    <ProviderState loading={loading} error={!result ? error : undefined}><ProviderPanel title="Capacity inventory" icon="server"><div className="cp-provider-grid cp-provider-grid-3">{(result?.data ?? []).map(row => <article className="cp-provider-financial-card" key={providerText(row.id)}><h3>{providerText(row.name)}</h3><dl className="cp-provider-kv"><div><dt>Region</dt><dd>{providerText(row.region)}</dd></div><div><dt>CPU cores</dt><dd>{providerText(row.totalCpuCores)}</dd></div><div><dt>RAM GB</dt><dd>{providerText(row.totalRamGb)}</dd></div><div><dt>Storage GB</dt><dd>{providerText(row.totalStorageGb)}</dd></div><div><dt>Availability</dt><dd><ProviderStatus value={row.available ? 'available' : 'unavailable'}/></dd></div></dl><ProviderButton kind="secondary" disabled={busy} onClick={() => void open(row)}>Inspect capacity</ProviderButton></article>)}</div>{!result?.data.length && <p className="cp-provider-empty-note">No capacity pools found.</p>}<div className="cp-provider-pagination"><span>Page {page} of {pageCount(result)}</span><div className="cp-provider-pagination-actions"><ProviderButton kind="secondary" disabled={page <= 1 || loading} onClick={() => setPage(n => n - 1)}>Previous</ProviderButton><ProviderButton kind="secondary" disabled={page >= pageCount(result) || loading} onClick={() => setPage(n => n + 1)}>Next</ProviderButton></div></div></ProviderPanel></ProviderState>
    {selected && <div ref={detailRef}><ProviderPanel title={providerText(selected.name, 'Capacity detail')} icon="server"><div className="cp-provider-grid cp-provider-grid-2"><div className="cp-provider-state-bars">{[['CPU', 'cpuUsed', 'totalCpuCores'], ['Memory', 'ramUsedGb', 'totalRamGb'], ['Storage', 'storageUsedGb', 'totalStorageGb']].map(([label, key, totalKey]) => { const used = asRecord(selected.utilization)[key], total = providerNumber(selected[totalKey]); return <div key={key}><div className="cp-provider-state-bar"><span>{label}</span><i>{used != null && total > 0 && <b style={{ width: `${Math.min(100, providerNumber(used) / total * 100)}%` }}/>}</i><strong>{providerText(used)}</strong></div><p className="cp-provider-empty-note">{providerText(used)} / {providerText(selected[totalKey])} allocated</p></div>; })}</div><PortalArt kind="operations" className="cp-provider-template-art"/></div>{admin && <ProviderButton kind="secondary" disabled={busy} onClick={() => begin(selected)}>Edit capacity</ProviderButton>}</ProviderPanel></div>}
    {editor && <div ref={editorRef}><ProviderPanel title={editor === 'new' ? 'Create pool' : 'Edit pool'} icon="settings"><form onSubmit={save}><div className="cp-provider-form-grid"><label className="cp-provider-field"><span>Pool name</span><input required maxLength={120} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}/></label><label className="cp-provider-field"><span>Region</span><input required pattern="[a-z0-9][a-z0-9-]{0,62}" value={form.region} onChange={e => setForm({ ...form, region: e.target.value })}/></label>{(['totalCpuCores', 'totalRamGb', 'totalStorageGb'] as const).map(key => <label className="cp-provider-field" key={key}><span>{{ totalCpuCores: 'CPU cores', totalRamGb: 'RAM (GB)', totalStorageGb: 'Storage (GB)' }[key]}</span><input type="number" min={1} max={2147483647} step={1} required value={form[key]} onChange={e => setForm({ ...form, [key]: Number(e.target.value) })}/></label>)}<label className="cp-provider-check"><input type="checkbox" checked={form.available} onChange={e => setForm({ ...form, available: e.target.checked })}/>Available for allocation</label></div><div className="cp-provider-form-actions"><ProviderButton type="button" kind="secondary" onClick={() => setEditor(null)}>Cancel</ProviderButton><ProviderButton disabled={busy}>{busy ? 'Saving…' : 'Save capacity pool'}</ProviderButton></div></form></ProviderPanel></div>}
    {error && <p className="cp-provider-form-error" role="alert">{error}</p>}
    {message && <p className="cp-provider-success" role="status">{message}</p>}
  </ProviderPage>;
}
