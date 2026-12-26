# MP04.0 database and security baseline

## Evidence and limits

Inspected migration sources 0001 through 0012, schema/data dictionaries, migration runbook, endpoint/controller/service/repository sources, and ADRs 0003 through 0010 as relevant. No live PostgreSQL connection or record was queried. Credentials were not read or printed. Existing tables/records were not changed.

## Ownership and persistence map

| Workflow | Owning records / constraints | Authoritative domain |
|---|---|---|
| Identity/session/profile/onboarding | users, sessions, customer_profiles, onboarding_progress; token digest, account status and user FKs | Identity/Onboarding; principal comes from session |
| Catalog and pricing | provider organizations, vm_templates, capacity pools/reservations, pricing_versions/rules; effective/active constraints | Catalog/Pricing; PostgreSQL source, Redis optional read cache |
| Chat/negotiation/offers | chat_sessions/messages, vm_requirements, negotiation_attempts, offers, offer_events, offer_approvals; actionable-offer uniqueness and immutable snapshot | Chat/Negotiation/Offers; AI is not transaction authority |
| Order/payment/provisioning | orders/order_events, invoices/items, payment_records, idempotency_keys, capacity reservations, provisioning_jobs/job_attempts, outbox_events | Orders/Payments/Provisioning; acceptance, invoice, verified payment and readiness remain separate |
| VM/usage/change | virtual_machines, vm_state_events, usage_records, vm_configuration_history, upgrade_requests; owner FKs, state checks, usage overlap exclusion, active request uniqueness | VMs/Usage/Upgrades; persisted worker/provider adapter state |
| Billing/notification/support/audit | billing_accounts, billing_periods, charge_ledger_entries, invoices, notifications/deliveries, support_tickets/messages, audit_logs | Billing and respective domains; ledger/accounting evidence is retained |

Migration runbook documents ordered checksums and forward-only correction. Applied files must not be edited. Migration 0011 adds recurring billing period/source idempotency; 0012 adds reporting indexes. No live schema mismatch check was run.

## Transaction and business invariants

- DatabaseService.transaction is the single-connection transaction boundary; related writes must share one PoolClient.
- CP-06 acceptance locks idempotency/customer/offer/billing account/capacity, writes order + initial invoice/items + state events/audit/outbox + idempotency result atomically. Unique offer/order/invoice keys protect duplication.
- Simulated payment matches exact amount/currency and becomes provisioning-eligible only after backend verification. Client cannot set verification.
- Provisioning rechecks paid invoice, verified payment, committed capacity and eligibility; VM access follows ready/running transition.
- Negotiation price/policy/expiry/provider review and immutable snapshot are backend owned (ADR 0004).
- Redis and Bloom do not decide authorization, capacity, billing or payment (ADR 0010).
- VM lifecycle and usage are persisted; invoices derive from ledger and usage, not browser totals.
- Confirmation/payment retries must be idempotent; mismatched key reuse must fail safely.

## Security findings requiring MP04

1. Support accepts actorId/customerId/senderId and role-like values from callers; service ownership compares ticket owner to supplied actor ID. Global authentication does not make a supplied ID trustworthy.
2. Notifications use userId query/body and accept userId/role on create; controller does not bind identity to CurrentUser.
3. Upgrade endpoints accept customerId query/body and lookup by request ID; controller does not inject CurrentUser. Trace service/repository ownership in MP04.7.
4. No auth bypass was established here; this is not full certification. Review global AuthGuard, RolesGuard, CSRF behavior per mutation and @Public boundaries.
5. Profile and VM/usage handlers inspected use CurrentUser for ownership. Preserve this model.

## Database safety and test boundary

No disposable database was identified and Docker is unavailable. Do not run db:reset, seed, migration tests, integration/E2E against an unknown DATABASE_URL or the owner's Compose volume. Safe DB tests require a separately named disposable container/database, separate credentials, isolated volume, and reviewed migration/seed/truncate behavior. Preserve owner volume and records. Future schema work requires additive forward migration, stable applied checksums, compatibility/backfill analysis and rollback/forward-recovery plan. This audit recommends no schema change based on current evidence.
