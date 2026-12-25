# MP04 Pending Verification Register

This register preserves testing debt until each item is actually executed and passes. It is a required input to MP04.9 and MP04.10. A source repair, mock, skipped test, or unavailable service does not close an item.

## Current environment blockers

- Node `v24.11.1`; npm `11.6.2`.
- The lockfile declares `redis` for `@cloudpilot/api`, but it is absent from installed workspace dependencies. Earlier API build attempt fails resolving `redis` and consequently reports an implicit-`any` callback parameter in `redis.service.ts`.
- Docker daemon is unavailable in this environment; no isolated PostgreSQL or live API/browser stack is verified.
- Do not target the normal CloudPilot PostgreSQL volume with disposable tests.

## Phase register

| Phase | Defect/workflow | Source work | Tests passed | Pending/blocked | Closure requirements | Status |
|---|---|---|---|---|---|---|
| MP04.1 | CP-001 Personalized Setup | Targeted DTO/runtime import and onboarding concurrency repair committed in `26714d8`; see [MP04.1 report](MP04-01-ONBOARDING-STABILIZATION.md). | Report records focused onboarding tests passed. | Full API build, disposable PostgreSQL persistence and real concurrency, authenticated HTTP/CSRF, C02 browser workflow, visual regression. | Restore declared Redis dependency; run full API build/unit tests; execute isolated PostgreSQL concurrency/persistence tests; authenticated HTTP and browser C02 flow; record actual results. | PARTIAL |
| MP04.2 | CP-002/CP-003 Catalog, configuration and quotes | C03/C04 request mapping and focused contract helpers committed in `6f49f78`; see [MP04.2 report](MP04-02-CATALOG-PRICING-STABILIZATION.md). | Web build and 5 catalog-contract Vitest tests passed; docs check passed. | API build; successful/negative quote against disposable PostgreSQL; pricing context/rule/capacity; authenticated HTTP; browser C03/C04; provider and optional infrastructure compatibility. | Restore declared Redis dependency; isolate PostgreSQL fixtures; verify catalog/quote persistence/pricing/no-side-effects; authenticated endpoint and browser flows; optional topology where available. | PARTIAL |
| MP04.3 | CP-004 C21 support lifecycle and authorization | Session-bound controller/DTO/service/repository, schema mapping, provider scoping and first-party callers changed; see [MP04.3 report](MP04-03-SUPPORT-AUTHORIZATION-STABILIZATION.md). | Web build PASS; targeted support TypeScript check PASS; support unit file 12/12 PASS after targeted compilation; test-file syntax check PASS; `docs:check` PASS. | Full API build; disposable DB persistence/row-lock behavior; A/B ownership and spoof tests; CSRF and provider membership/assignment HTTP tests; customer/provider browser workflows. | Restore Redis dependency and run full API build/regression suite; use disposable DB to verify schema SQL, ownership, replies/status/assignment and concurrency; test authenticated customer/provider sessions and CSRF; browser-test both roles. | PARTIAL |
| MP04.4 | C05–C10 acquisition lifecycle | C04-to-C05 context handoff, formal negotiation start/counter callers, offer/order/event response adapters, provider-admin approval boundary and API regression tests updated; see [MP04.4 report](MP04-04-CUSTOMER-ACQUISITION-STABILIZATION.md) and [capability gaps](MP04-04-CAPABILITY-GAPS.md). | Web build PASS; frontend Vitest 37/37 PASS; targeted negotiation/provider unit 8/8 PASS; docs check PASS; diff check PASS. | Full API build; PostgreSQL negotiation/offer/confirmation/payment/provisioning; authenticated HTTP/CSRF; provider approval membership tests over HTTP; worker/outbox to job; C10 customer projection; customer/provider browser workflow; visual verification. | Restore lockfile-declared Redis dependency; run focused and broad tests; use disposable PostgreSQL for real policy/state/idempotency/transaction/worker checks; verify HTTP authorization/CSRF and both-role browser flow. Close MP04-CG-04A/04B in MP04.7 and retest in MP04.9/MP04.10. | PARTIAL |

## Final certification reminders

- Customer A/B isolation must be tested through authenticated HTTP against real isolated PostgreSQL.
- Provider access must cover linked organization records, assigned staff scope, disallowed cross-org assignment and unlinked general-ticket behavior.
- Validate no unauthorized response leaks ticket/message details.
- Verify UI flows and visual integrity in customer/provider roles.
- Preserve every still-open row when MP04.4–MP04.8 are added; update this document in each phase and close only with recorded passing evidence.
