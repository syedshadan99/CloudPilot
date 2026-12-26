import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Button, CustomerShell, ErrorState, LoadingState, Panel, PortalPage, SimulationNote } from "../../../components/workspace/CustomerShell";
import { PortalArt, PortalIcon } from "../../../components/workspace/PortalVisuals";
import { portalApi, type Onboarding } from "../../../lib/api/portal";
import { PortalApiError, portalErrorText } from "../../../lib/api/client";

const steps = ["welcome", "workload", "duration", "billing", "expertise", "recommendation", "complete"] as const;
const labels: Record<(typeof steps)[number], string> = { welcome: "Welcome", workload: "Workload", duration: "Duration", billing: "Billing", expertise: "Expertise", recommendation: "Recommendation", complete: "Complete" };
const workloads = ["web hosting", "database server", "development environment", "game server", "file storage", "AI/ML workload", "testing environment", "custom"];

export function SetupPage() {
  const [progress, setProgress] = useState<Onboarding | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [values, setValues] = useState<Record<string, string | number>>({});
  useEffect(() => { void portalApi.onboarding().then((result) => { setProgress(result); setValues(result.responses ?? {}); }).catch(setError).finally(() => setLoading(false)); }, []);
  const index = Math.max(0, steps.indexOf((progress?.currentStep ?? "welcome") as (typeof steps)[number]));
  const step = steps[index];
  const next = steps[Math.min(index + 1, steps.length - 1)];
  const update = (key: string, value: string | number) => setValues((current) => ({ ...current, [key]: value }));
  async function recoverConflict(caught: unknown) {
    if (!(caught instanceof PortalApiError) || caught.status !== 409) return;
    try {
      const latest = await portalApi.onboarding();
      setProgress(latest);
      setValues(latest.responses ?? {});
    } catch { /* Keep the original conflict visible if refresh also fails. */ }
  }
  const canContinue = step === "welcome" || step === "workload" ? typeof values.workload === "string" && values.workload.length > 0 : step === "duration" ? Number(values.duration_days) >= 1 : step === "billing" ? typeof values.billing_cycle === "string" : step === "expertise" ? typeof values.technical_level === "string" : true;
  async function saveAndContinue() {
    setBusy(true); setError(null);
    try {
      if (step === "recommendation") {
        const done = await portalApi.completeOnboarding(); setProgress(done); return;
      }
      const body: Record<string, unknown> = { currentStep: next, expectedConcurrencyToken: progress?.concurrencyToken };
      if (values.workload) body.workloadType = values.workload;
      if (values.duration_days) body.durationDays = Number(values.duration_days);
      if (values.billing_cycle) body.billingCycle = values.billing_cycle;
      if (values.technical_level) body.technicalLevel = values.technical_level;
      const saved = await portalApi.updateOnboarding(body); setProgress(saved); setValues(saved.responses ?? values);
    } catch (caught) { await recoverConflict(caught); setError(caught); } finally { setBusy(false); }
  }
  async function goBack() {
    if (index === 0) return;
    const previous = steps[index - 1]; setBusy(true); setError(null);
    try { const saved = await portalApi.updateOnboarding({ currentStep: previous, expectedConcurrencyToken: progress?.concurrencyToken }); setProgress(saved); setValues(saved.responses ?? values); } catch (caught) { await recoverConflict(caught); setError(caught); } finally { setBusy(false); }
  }
  if (loading) return <CustomerShell title="Personalized setup"><PortalPage code="C02" title="Make CloudPilot yours"><LoadingState /></PortalPage></CustomerShell>;
  if (!progress) return <CustomerShell title="Personalized setup"><PortalPage code="C02" title="Make CloudPilot yours"><ErrorState error={error} /></PortalPage></CustomerShell>;
  return <CustomerShell title="Personalized setup"><PortalPage code="C02" title="Make CloudPilot yours" description="A guided setup that you can resume at any time." actions={<Link className="cp-button cp-button-secondary" to="/app">Back to overview</Link>}>
    <div className="cp-dashboard-grid"><Panel eyebrow={`Step ${index + 1} of ${steps.length} · ${labels[step]}`} title={step === "welcome" ? "Tell us what you need" : step === "workload" ? "What are you planning to run?" : step === "duration" ? "How long will you need it?" : step === "billing" ? "Choose a billing cycle" : step === "expertise" ? "How technical is your team?" : "Review your setup"}>
      <p className="cp-page-description">Your answers are saved to your CloudPilot account and never create an order by themselves.</p>
      {step === "welcome" || step === "workload" ? <div className="cp-choice-grid">{workloads.map((workload) => <button key={workload} className={`cp-choice ${values.workload === workload ? "is-selected" : ""}`} type="button" aria-pressed={values.workload === workload} onClick={() => update("workload", workload)}><span className="cp-choice-icon" aria-hidden="true"><PortalIcon name={/database|storage/i.test(workload) ? "server" : /AI/i.test(workload) ? "ai" : /development|testing/i.test(workload) ? "settings" : "cloud"} size={18} /></span><span><strong>{workload}</strong><small>Supported workload path</small></span></button>)}</div> : null}
      {step === "duration" ? <div className="cp-form-grid"><div className="cp-field"><label htmlFor="duration-days">Duration in days</label><input id="duration-days" min="1" max="3650" type="number" value={String(values.duration_days ?? "")} onChange={(event) => update("duration_days", Number(event.target.value))} /></div></div> : null}
      {step === "billing" ? <div className="cp-choice-grid cp-choice-grid-small">{["hourly", "daily", "monthly"].map((cycle) => <button key={cycle} className={`cp-choice ${values.billing_cycle === cycle ? "is-selected" : ""}`} type="button" aria-pressed={values.billing_cycle === cycle} onClick={() => update("billing_cycle", cycle)}><span><strong>{cycle}</strong><small>Backend-supported cycle</small></span></button>)}</div> : null}
      {step === "expertise" ? <div className="cp-choice-grid cp-choice-grid-small">{["beginner", "intermediate", "advanced"].map((level) => <button key={level} className={`cp-choice ${values.technical_level === level ? "is-selected" : ""}`} type="button" aria-pressed={values.technical_level === level} onClick={() => update("technical_level", level)}><span><strong>{level}</strong><small>Technical familiarity</small></span></button>)}</div> : null}
      {step === "recommendation" ? <div className="cp-recommendation"><strong>Setup is ready to complete.</strong><p>CloudPilot can now use this saved context for catalog exploration or a new negotiation. It does not create an order.</p><Link className="cp-button cp-button-secondary" to="/app/negotiation">Start negotiation</Link></div> : null}
      {step === "complete" ? <div className="cp-recommendation"><strong>Personalized setup complete.</strong><p>Your saved context is available to the customer workspace.</p><Link className="cp-button cp-button-primary" to="/app">Return to overview</Link></div> : null}
      {error ? <p className="cp-form-error" role="alert">{portalErrorText(error)}</p> : null}
      {step !== "complete" ? <div className="cp-form-actions"><Button variant="secondary" disabled={busy || index === 0} onClick={() => void goBack()}>Back</Button><Button disabled={busy || !canContinue} onClick={() => void saveAndContinue()}>{busy ? "Saving…" : step === "recommendation" ? "Complete setup" : "Save & continue →"}</Button></div> : null}
    </Panel><Panel title="Your setup journey"><PortalArt kind="cloud" className="cp-panel-art" /><div className="cp-stepper">{steps.map((item, itemIndex) => <div className={`cp-step ${itemIndex === index ? "is-current" : ""} ${itemIndex < index ? "is-complete" : ""}`} key={item} aria-current={itemIndex === index ? "step" : undefined}><span className="cp-step-marker">{itemIndex < index ? "✓" : itemIndex + 1}</span><div><strong>{labels[item]}</strong><span>{item === "welcome" ? "Discover CloudPilot" : item === "complete" ? "Start with your context" : `Saved ${item} preference`}</span></div></div>)}</div><div className="cp-progress" aria-label="Setup progress" role="progressbar" aria-valuenow={index + 1} aria-valuemin={1} aria-valuemax={steps.length}><span style={{ width: `${((index + 1) / steps.length) * 100}%` }} /></div><SimulationNote>Setup is a saved preference flow, not an order.</SimulationNote></Panel></div>
  </PortalPage></CustomerShell>;
}
