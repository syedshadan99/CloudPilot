import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button, CustomerShell, EmptyState, ErrorState, LoadingState, MetricCard, Panel, PortalPage, SimulationNote, StatusBadge, formatDate, money, recordValue } from "../../../components/workspace/CustomerShell";
import { CurrencyBalanceBars } from "../../../components/workspace/PortalCharts";
import { portalApi, type Invoice, type Payment } from "../../../lib/api/portal";
import { portalErrorText } from "../../../lib/api/client";

type BillingTotal = Record<string, unknown>;

function asBillingTotals(value: Record<string, unknown> | null): BillingTotal[] {
  return value && Array.isArray(value.totals) ? value.totals.filter((item): item is BillingTotal => Boolean(item && typeof item === "object")) : [];
}

export function BillingPage() {
  const [summary, setSummary] = useState<Record<string, unknown> | null>(null);
  const [charges, setCharges] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const load = () => { setLoading(true); void Promise.all([portalApi.billingSummary(), portalApi.charges()]).then(([current, list]) => { setSummary(current); setCharges(list.data); }).catch(setError).finally(() => setLoading(false)); };
  useEffect(() => { load(); }, []);
  const account = summary && typeof summary.account === "object" && summary.account !== null ? summary.account as Record<string, unknown> : {};
  const totals = asBillingTotals(summary);
  const singleCurrency = totals.length === 1 ? totals[0] : undefined;
  return <CustomerShell title="Billing"><PortalPage code="C15" title="Billing overview" description="Track estimates, issued amounts and account charges without combining currencies.">
    <div className="cp-grid cp-grid-4"><FinanceMetric label="Account balance" value={recordValue(account, "balance", "outstandingAmount") ?? (singleCurrency ? recordValue(singleCurrency, "outstanding", "balance", "amountDue") : undefined)} currency={recordValue(account, "currency") ?? (singleCurrency ? recordValue(singleCurrency, "currency") : undefined)} /><FinanceMetric label="Issued total" value={singleCurrency ? recordValue(singleCurrency, "issued") : undefined} currency={singleCurrency ? recordValue(singleCurrency, "currency") : undefined} /><FinanceMetric label="Outstanding" value={singleCurrency ? recordValue(singleCurrency, "outstanding") : undefined} currency={singleCurrency ? recordValue(singleCurrency, "currency") : undefined} /><FinanceMetric label="Next billing" value={recordValue(account, "nextBillingDate", "next_billing_date")} /></div>
    {loading ? <LoadingState /> : error ? <ErrorState error={error} retry={load} /> : <div className="cp-dashboard-grid"><Panel title="Balances by currency">{totals.length ? <><CurrencyBalanceBars totals={totals} /><ul className="cp-list">{totals.map((item, index) => <li className="cp-list-item" key={`${String(recordValue(item, "currency") ?? "currency")}-${index}`}><div><strong>{String(recordValue(item, "currency") ?? "Currency")}</strong><span>Issued {money(recordValue(item, "issued"), recordValue(item, "currency"))} · Paid {money(recordValue(item, "paid"), recordValue(item, "currency"))}</span></div><span>Outstanding {money(recordValue(item, "outstanding"), recordValue(item, "currency"))} · Overdue {money(recordValue(item, "overdue"), recordValue(item, "currency"))}</span></li>)}</ul></> : <EmptyState title="No billing totals returned" description="The billing service did not return a currency group for this account." />}</Panel><Panel title="Charge history">{charges.length ? <div className="cp-table-wrap"><table className="cp-table"><caption>Customer charges</caption><thead><tr><th>Charge</th><th>Type</th><th>Period</th><th>Amount</th></tr></thead><tbody>{charges.map((charge, index) => <tr key={String(recordValue(charge, "id") ?? index)}><td>{String(recordValue(charge, "description", "id") ?? "Charge")}</td><td>{String(recordValue(charge, "chargeType", "charge_type", "type") ?? "-")}</td><td>{formatDate(recordValue(charge, "occurredAt", "occurred_at", "createdAt", "created_at"))}</td><td>{money(recordValue(charge, "amount", "total"), recordValue(charge, "currency"))}</td></tr>)}</tbody></table></div> : <EmptyState title="No charges returned" description="Billed usage and invoice-backed charges will appear here from the backend." />}</Panel></div>}
    <SimulationNote>Amounts are authoritative decimal values from billing records and remain grouped by currency.</SimulationNote>
  </PortalPage></CustomerShell>;
}

function FinanceMetric({ label, value, currency }: { label: string; value: unknown; currency?: unknown }) { return <MetricCard label={label} value={value === undefined ? "-" : money(value, currency)} caption="Server-reported" />; }

export function InvoicesPage() {
  const { invoiceId } = useParams();
  if (invoiceId) return <InvoiceDetailPage invoiceId={invoiceId} />;
  const navigate = useNavigate();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const load = () => { setLoading(true); void portalApi.invoices(1, 100, status || undefined).then((result) => setInvoices(result.data)).catch(setError).finally(() => setLoading(false)); };
  useEffect(() => { load(); }, [status]);
  return <CustomerShell title="Invoices"><PortalPage code="C16" title="Your invoices" description="Review issued invoices, payment status and historical rates." actions={<Button variant="secondary" onClick={() => navigate("/app/billing")}>Billing overview</Button>}>
    <div className="cp-grid cp-grid-3"><FinanceMetric label="Issued" value={invoices.length} /><FinanceMetric label="Outstanding" value={invoices.filter((invoice) => /issued|overdue|partially_paid/i.test(String(invoice.status))).length} /><FinanceMetric label="Paid" value={invoices.filter((invoice) => /paid/i.test(String(invoice.status))).length} /></div>
    <div className="cp-filter-bar"><div className="cp-field"><label htmlFor="invoice-status">Status</label><select id="invoice-status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All statuses</option>{["issued", "partially_paid", "paid", "overdue", "void", "uncollectible"].map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select></div><Button variant="secondary" onClick={load}>Refresh</Button></div>
    {loading ? <LoadingState /> : error ? <ErrorState error={error} retry={load} /> : !invoices.length ? <EmptyState title="No invoices yet" description="Invoices appear after an accepted order or qualifying billing event." action={<Link className="cp-inline-link" to="/app/offers">Review offers</Link>} /> : <div className="cp-table-wrap"><table className="cp-table"><caption>Customer invoices</caption><thead><tr><th>Invoice</th><th>Issued / due</th><th>Period</th><th>Total</th><th>Balance</th><th>Status</th><th /></tr></thead><tbody>{invoices.map((invoice) => <tr key={invoice.id}><td><Link to={`/app/invoices/${invoice.id}`}>{String(recordValue(invoice, "invoiceNumber") ?? invoice.id.slice(0, 8))}</Link></td><td>{formatDate(recordValue(invoice, "issuedAt", "issued_at"))}<br />{formatDate(recordValue(invoice, "dueAt", "due_at"))}</td><td>{formatDate(recordValue(invoice, "billingPeriodStart", "billing_period_start"))}</td><td>{money(invoice.total, invoice.currency)}</td><td>{money(recordValue(invoice, "balance", "amountDue"), invoice.currency)}</td><td><StatusBadge value={invoice.status} /></td><td><Link className="cp-inline-link" to={`/app/invoices/${invoice.id}`}>Open</Link></td></tr>)}</tbody></table></div>}
    <SimulationNote>No invoice download endpoint was found; C17 provides a safe detail/print view only.</SimulationNote>
  </PortalPage></CustomerShell>;
}

export function InvoiceDetailPage({ invoiceId }: { invoiceId: string }) {
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [paidNow, setPaidNow] = useState(false);
  const [amount, setAmount] = useState("");
  const paymentIdempotencyKey = useRef<string | null>(null);
  const load = () => { setLoading(true); void Promise.all([portalApi.invoice(invoiceId), portalApi.invoicePayments(invoiceId)]).then(([current, history]) => { setInvoice(current); setPayments(history.data); setAmount(String(recordValue(current, "balance", "amountDue") ?? current.total ?? "")); }).catch(setError).finally(() => setLoading(false)); };
  useEffect(() => { load(); }, [invoiceId]);
  async function pay(event: FormEvent) { event.preventDefault(); if (!invoice) return; setBusy(true); setError(null); paymentIdempotencyKey.current ??= crypto.randomUUID(); try { await portalApi.simulatedPayment({ invoiceId: invoice.id, amount, currency: String(invoice.currency ?? "") }, paymentIdempotencyKey.current); paymentIdempotencyKey.current = null; setPaidNow(true); load(); } catch (caught) { setError(caught); } finally { setBusy(false); } }
  if (loading) return <CustomerShell title="Invoice detail"><PortalPage code="C17" title="Invoice details"><LoadingState /></PortalPage></CustomerShell>;
  if (!invoice) return <CustomerShell title="Invoice detail"><PortalPage code="C17" title="Invoice details"><ErrorState error={error} retry={load} /></PortalPage></CustomerShell>;
  const canPay = /issued|partially_paid|overdue/i.test(String(invoice.status));
  const items = Array.isArray(invoice.items) ? invoice.items.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object")) : [];
  return <CustomerShell title="Invoice detail"><PortalPage code="C17" title="Invoice details" description="Review itemized charges and simulated payment records." actions={<Link className="cp-button cp-button-secondary" to="/app/invoices">Back to invoices</Link>}>
    <div className="cp-config-layout"><Panel title={String(recordValue(invoice, "invoiceNumber") ?? "Invoice")}><div className="cp-invoice-head"><StatusBadge value={invoice.status} /><span>{invoice.currency ?? "Currency from invoice"}</span></div><dl className="cp-detail-list"><div><dt>Total</dt><dd>{money(invoice.total, invoice.currency)}</dd></div><div><dt>Paid</dt><dd>{money(invoice.amountPaid, invoice.currency)}</dd></div>{["issuedAt", "dueAt", "billingPeriodStart", "billingPeriodEnd", "invoiceType", "orderId"].map((key) => <div key={key}><dt>{key.replace(/[A-Z]/g, (char) => ` ${char}`)}</dt><dd>{key.endsWith("At") || key.includes("Period") ? formatDate(recordValue(invoice, key, key.replace(/[A-Z]/g, (char) => `_${char.toLowerCase()}`))) : String(recordValue(invoice, key, key.replace(/[A-Z]/g, (char) => `_${char.toLowerCase()}`)) ?? "-")}</dd></div>)}</dl></Panel>
      <Panel title="Itemized charges">{items.length ? <div className="cp-table-wrap"><table className="cp-table"><caption>Invoice line items</caption><thead><tr><th>Description</th><th>Quantity</th><th>Unit rate</th><th>Amount</th></tr></thead><tbody>{items.map((item, index) => <tr key={String(recordValue(item, "id") ?? index)}><td>{String(recordValue(item, "description", "name", "type") ?? "Line item")}</td><td>{String(recordValue(item, "quantity") ?? "-")}</td><td>{money(recordValue(item, "unitPrice", "unit_price"), invoice.currency)}</td><td>{money(recordValue(item, "amount", "total"), invoice.currency)}</td></tr>)}</tbody></table></div> : <EmptyState title="No line items returned" description="The invoice service did not include itemized rows in this response." />}</Panel>
      <div className="cp-finance-rail"><Panel title="Payment summary"><SimulationNote>Only supported simulated payment actions are available. No real financial details are collected.</SimulationNote>{paidNow || /paid/i.test(String(invoice.status)) ? <div role="status"><p className="cp-note">Simulated payment verified! Your VM is being provisioned automatically (~5 seconds).</p><div className="cp-page-actions"><Link className="cp-button cp-button-primary" to="/app/vms">Open My VMs →</Link><Link className="cp-button cp-button-secondary" to="/app/provisioning">Track Provisioning</Link><Link className="cp-button cp-button-secondary" to="/app">Dashboard</Link></div></div> : canPay ? <form className="cp-payment-form" onSubmit={pay}><div className="cp-field"><label htmlFor="payment-amount">Amount ({invoice.currency})</label><input id="payment-amount" value={amount} onChange={(event) => { paymentIdempotencyKey.current = null; setAmount(event.target.value); }} required pattern="^\d+(\.\d{1,4})?$" /></div><Button type="submit" disabled={busy}>{busy ? "Submitting..." : "Confirm Simulated Payment (MVP)"}</Button></form> : <p className="cp-page-description">This invoice is not currently eligible for a simulated payment action.</p>}</Panel><Panel title="Payment history">{payments.length ? <ul className="cp-list">{payments.map((payment, index) => <li className="cp-list-item" key={String(recordValue(payment, "id") ?? index)}><div><strong>{String(recordValue(payment, "status") ?? "Payment record")}</strong><span>{money(recordValue(payment, "amount"), invoice.currency)} · {formatDate(recordValue(payment, "verifiedAt", "verified_at", "createdAt", "created_at"))}</span></div><StatusBadge value={recordValue(payment, "status")} /></li>)}</ul> : <EmptyState title="No payment history" description="Verified simulated payment records will appear here." />}</Panel></div>
    </div>{error ? <p className="cp-form-error" role="alert">{portalErrorText(error)}</p> : null}<SimulationNote>Invoice totals and payment status are returned by billing/payment services; the frontend does not calculate settlement.</SimulationNote>
  </PortalPage></CustomerShell>;
}
