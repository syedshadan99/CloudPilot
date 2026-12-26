import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button, CustomerShell, EmptyState, ErrorState, LoadingState, Panel, PortalPage, SimulationNote, StatusBadge, money, recordValue } from "../../../components/workspace/CustomerShell";
import { PortalArt } from "../../../components/workspace/PortalVisuals";
import { useAuth } from "../../auth/context/AuthProvider";
import { portalApi, type Quote, type Template } from "../../../lib/api/portal";
import { PortalApiError, portalErrorText } from "../../../lib/api/client";
import { buildQuoteRequest, filterCatalogTemplates, isTemplateId, loadCompleteCatalog } from "./catalog-contract";

const supportedOperatingSystems = ["Ubuntu 24.04 LTS", "Debian 12", "Rocky Linux 9", "Windows Server 2022"];

export function CatalogPage() {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [search, setSearch] = useState("");
  const [availability, setAvailability] = useState("");
  const [os, setOs] = useState("");
  const requestSequence = useRef(0);
  const load = () => {
    const sequence = ++requestSequence.current;
    setLoading(true); setError(null);
    void loadCompleteCatalog((page, pageSize) => portalApi.templates(page, pageSize, { availability: availability || undefined }))
      .then((result) => { if (sequence === requestSequence.current) setTemplates(result); })
      .catch((caught) => { if (sequence === requestSequence.current) setError(caught); })
      .finally(() => { if (sequence === requestSequence.current) setLoading(false); });
  };
  useEffect(() => { load(); return () => { requestSequence.current += 1; }; }, [availability]);
  const filtered = filterCatalogTemplates(templates, { operatingSystem: os, search });
  return <CustomerShell title="VM catalog"><PortalPage code="C03" title="Find your next cloud resource" description="Explore supported templates and tailor resources to your workload." actions={<Button onClick={() => navigate("/app/catalog/custom")}>+ Custom configuration</Button>}>
    <div className="cp-filter-bar"><div className="cp-field"><label htmlFor="catalog-search">Search templates</label><input id="catalog-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by name or workload" /></div><div className="cp-field"><label htmlFor="catalog-os">Operating system</label><select id="catalog-os" value={os} onChange={(event) => setOs(event.target.value)}><option value="">All operating systems</option><option value="linux">Linux</option><option value="windows">Windows</option></select></div><div className="cp-field"><label htmlFor="catalog-availability">Availability</label><select id="catalog-availability" value={availability} onChange={(event) => setAvailability(event.target.value)}><option value="">All availability</option><option value="available">Available</option><option value="limited">Limited</option></select></div><Button variant="secondary" onClick={load}>Refresh</Button></div>
    {loading ? <LoadingState /> : error ? <ErrorState error={error} retry={load} /> : filtered.length === 0 ? <EmptyState title="No supported templates match" description="Adjust the filters or start a custom configuration through a guided negotiation." action={<Button onClick={() => navigate("/app/negotiation")}>Start negotiation</Button>} /> : <div className="cp-catalog-grid">{filtered.map((template) => <TemplateCard key={template.id} template={template} onOpen={() => navigate(`/app/catalog/${template.id}`)} />)}</div>}
    <SimulationNote>Catalog entries, availability and rates are server-provided. Selection never creates an order.</SimulationNote>
  </PortalPage></CustomerShell>;
}

function TemplateCard({ template, onOpen }: { template: Template; onOpen: () => void }) {
  const rate = template.pricing?.monthlyRate ?? template.pricing?.dailyRate ?? template.pricing?.hourlyRate;
  return <article className="cp-template-card" data-portal-reveal><PortalArt kind="configuration" className="cp-template-art" /><div className="cp-template-heading"><div><h2>{template.name}</h2><p>{template.description ?? "Cloud VM configuration"}</p></div><StatusBadge value={template.availability} /></div><div className="cp-spec-grid"><span><strong>{template.cpuCores}</strong>vCPU</span><span><strong>{template.ramGb} GB</strong>Memory</span><span><strong>{template.storageGb} GB</strong>Storage</span></div><dl className="cp-template-meta"><div><dt>OS</dt><dd>{template.operatingSystem}</dd></div><div><dt>Region</dt><dd>{template.region ?? "—"}</dd></div></dl><div className="cp-template-footer"><span>{rate ? money(rate, template.pricing?.currency) : "Rate from server"}</span><Button onClick={onOpen}>View configuration</Button></div></article>;
}

export function TemplateDetailPage({ custom = false }: { custom?: boolean }) {
  const { templateId } = useParams();
  const { account } = useAuth();
  const navigate = useNavigate();
  const [template, setTemplate] = useState<Template | null>(null);
  const [loading, setLoading] = useState(!custom);
  const [error, setError] = useState<unknown>(null);
  const [form, setForm] = useState({ cpuCores: 2, ramGb: 4, storageGb: 50, operatingSystem: "", billingCycle: "monthly", rentalDurationDays: 30 });
  const [catalogSources, setCatalogSources] = useState<Template[]>([]);
  const [sourceId, setSourceId] = useState("");
  const [customLoading, setCustomLoading] = useState(custom);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // The custom route has no template id. Guard it explicitly as well as
    // validating dynamic route params so a malformed/deep link never reaches
    // the UUID-only API endpoint.
    if (custom) {
      setTemplate(null);
      setError(null);
      setLoading(false);
      return;
    }
    if (!isTemplateId(templateId)) {
      setTemplate(null);
      setError(new PortalApiError(400, "Choose a valid VM template from the catalog."));
      setLoading(false);
      return;
    }
    setLoading(true); setError(null); setTemplate(null);
    void portalApi.template(templateId).then((result) => {
      setTemplate(result);
      setForm((current) => ({ ...current, cpuCores: result.cpuCores, ramGb: result.ramGb, storageGb: result.storageGb, operatingSystem: result.operatingSystem }));
    }).catch(setError).finally(() => setLoading(false));
  }, [custom, templateId]);
  useEffect(() => {
    if (!custom) return;
    setCustomLoading(true); setError(null);
    void loadCompleteCatalog((page, pageSize) => portalApi.templates(page, pageSize))
      .then((result) => {
        const eligible = result.filter((item) => item.eligibleForQuote && item.providerOrganizationId && item.region && item.storageType && item.bandwidthMbps);
        setCatalogSources(eligible);
        if (eligible[0]) {
          setSourceId(eligible[0].id);
          setForm((current) => ({ ...current, operatingSystem: eligible[0].operatingSystem }));
        }
      }).catch(setError).finally(() => setCustomLoading(false));
  }, [custom]);

  const quoteSource = custom ? catalogSources.find((item) => item.id === sourceId) : template ?? undefined;
  const update = (key: string, value: string | number) => { setForm((current) => ({ ...current, [key]: value })); setQuote(null); };
  async function getQuote() {
    if (!quoteSource) { setError(new Error("Choose an eligible provider configuration before requesting a custom quote.")); return; }
    setBusy(true); setError(null);
    try { setQuote(await portalApi.quote(buildQuoteRequest(form, quoteSource, custom ? undefined : template ?? undefined))); }
    catch (caught) { setError(caught); }
    finally { setBusy(false); }
  }
  async function negotiate() {
    if (!quoteSource) { setError(new Error("Choose a customer-visible configuration before starting a negotiation.")); return; }
    setBusy(true); setError(null);
    try {
      const session = await portalApi.createSession(account?.id ?? "", `Configuration for ${template?.name ?? "custom VM"}`);
      await portalApi.updateRequirements(session.id, { cpuCores: form.cpuCores, ramGb: form.ramGb, storageGb: form.storageGb, os: form.operatingSystem, durationDays: form.rentalDurationDays, billingCycle: form.billingCycle });
      const formalConfiguration = custom
        ? { organizationId: quoteSource.providerOrganizationId, cpuCores: form.cpuCores, ramGb: form.ramGb, storageGb: form.storageGb, storageType: quoteSource.storageType, operatingSystem: form.operatingSystem, bandwidthMbps: quoteSource.bandwidthMbps, region: quoteSource.region, billingCycle: form.billingCycle, rentalDurationDays: form.rentalDurationDays }
        : { templateId: template?.id, billingCycle: form.billingCycle, rentalDurationDays: form.rentalDurationDays };
      navigate(`/app/negotiation/${session.id}`, { state: { formalConfiguration } });
    } catch (caught) { setError(caught); }
    finally { setBusy(false); }
  }
  if (loading || customLoading) return <CustomerShell title="Configuration"><PortalPage code="C04" title="Configure your cloud VM"><LoadingState /></PortalPage></CustomerShell>;
  if (error && !template && !custom) return <CustomerShell title="Configuration"><PortalPage code="C04" title="Configure your cloud VM"><ErrorState error={error} /></PortalPage></CustomerShell>;

  const returnedAvailability = (quote?.availability as { available?: boolean } | undefined)?.available;
  return <CustomerShell title="Configuration"><PortalPage code="C04" title={custom ? "Configure your cloud VM" : `Configure ${template?.name ?? "your cloud VM"}`} description="Choose supported resources and request a server-validated quote." actions={<Link className="cp-button cp-button-secondary" to="/app/catalog">← Catalog</Link>}>
    <div className="cp-config-layout">
      <Panel title="Compute configuration">
        {custom ? <div className="cp-field"><label htmlFor="quote-provider">Provider pricing context</label><select id="quote-provider" value={sourceId} onChange={(event) => { const source = catalogSources.find((item) => item.id === event.target.value); setSourceId(event.target.value); setQuote(null); if (source) update("operatingSystem", source.operatingSystem); }}><option value="">Select an available provider configuration</option>{catalogSources.map((item) => <option key={item.id} value={item.id}>{item.providerName} · {item.region} · {item.name}</option>)}</select></div> : null}
        <div className="cp-form-grid cp-form-grid-three"><Field label="vCPU" value={String(form.cpuCores)} min={1} max={256} onChange={(value) => update("cpuCores", Number(value))} /><Field label="Memory (GB)" value={String(form.ramGb)} min={1} max={4096} onChange={(value) => update("ramGb", Number(value))} /><Field label="Storage (GB)" value={String(form.storageGb)} min={1} max={65536} onChange={(value) => update("storageGb", Number(value))} /><div className="cp-field"><label htmlFor="config-os">Operating system</label><select id="config-os" value={form.operatingSystem} onChange={(event) => update("operatingSystem", event.target.value)}><option value="">Select an operating system</option>{supportedOperatingSystems.map((os) => <option key={os} value={os}>{os}</option>)}</select></div><div className="cp-field"><label htmlFor="config-cycle">Billing cycle</label><select id="config-cycle" value={form.billingCycle} onChange={(event) => update("billingCycle", event.target.value)}><option value="hourly">Hourly</option><option value="daily">Daily</option><option value="monthly">Monthly</option></select></div><Field label="Duration (days)" value={String(form.rentalDurationDays)} min={1} max={3650} onChange={(value) => update("rentalDurationDays", Number(value))} /></div>
        <p className="cp-note">{custom ? "Custom pricing uses the selected provider configuration’s region, storage type and bandwidth basis." : "Changing a resource invalidates a previous quote. Request a fresh quote after each configuration change."}</p>
      </Panel>
        <Panel title="Configuration summary"><PortalArt kind="configuration" className="cp-panel-art" /><div className="cp-spec-grid"><span><strong>{form.cpuCores}</strong>vCPU</span><span><strong>{form.ramGb} GB</strong>Memory</span><span><strong>{form.storageGb} GB</strong>Storage</span></div><dl className="cp-detail-list"><div><dt>Availability</dt><dd>{returnedAvailability === true ? "Available for requested configuration" : returnedAvailability === false ? "Unavailable for requested configuration" : template?.availability ?? "Not checked"}</dd></div><div><dt>Quote</dt><dd>{quote ? String(recordValue(quote, "total") ?? "Returned") : "Not requested"}</dd></div><div><dt>Currency</dt><dd>{String(recordValue(quote ?? {}, "currency") ?? template?.pricing?.currency ?? "From server")}</dd></div></dl>{quote ? <p className="cp-note" role="status">Quote ready! Click <strong>Continue to Offer</strong> below to create a persisted offer.</p> : null}<div className="cp-config-actions"><Button variant={quote ? "secondary" : "primary"} disabled={busy || !quoteSource || !form.operatingSystem} onClick={() => void getQuote()}>{busy ? "Checking…" : quote ? "Recalculate quote" : "Request quote"}</Button><Button variant={quote ? "primary" : "secondary"} disabled={busy || !quoteSource || !form.operatingSystem} onClick={() => void negotiate()}>{quote ? "Continue to Offer →" : "Negotiate this configuration"}</Button></div></Panel>
    </div>
    {custom && !catalogSources.length && !customLoading ? <p className="cp-form-error" role="alert">No eligible public provider pricing context is available for a custom quote.</p> : null}
    {error ? <p className="cp-form-error" role="alert">{portalErrorText(error)}</p> : null}
    <SimulationNote>Simulated MVP pricing: quotes are calculated by the backend server and never charge a real card.</SimulationNote>
  </PortalPage></CustomerShell>;
}

function Field({ label, value, min, max, onChange }: { label: string; value: string; min: number; max: number; onChange: (value: string) => void }) { return <div className="cp-field"><label>{label}</label><input type="number" value={value} min={min} max={max} onChange={(event) => onChange(event.target.value)} /></div>; }
