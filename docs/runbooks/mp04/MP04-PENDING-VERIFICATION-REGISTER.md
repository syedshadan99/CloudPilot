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

### MP04.5 - C11-C19 VM lifecycle, usage, changes and finance

- **Source work:** Session-bound VM/usage APIs; row-locked VM state plus event transaction; C14 selector and usage-field mapping; C15 labels; C18 session/role/organization ownership, removal of automatic consent, and fail-closed request/approval/confirmation while authoritative pricing/billing is unavailable; C17 stable idempotency key for unchanged payment retries. See [MP04.5 report](MP04-05-VM-LIFECYCLE-FINANCE-STABILIZATION.md) and [capability gaps](MP04-05-CAPABILITY-GAPS.md).
- **Tests passed:** Web production build; web Vitest (6 files, 37 tests); `node --check` on upgrade and VM lifecycle test files (syntax only); `git diff --check`.
- **Pending/blocked:** API build/unit suite blocked by missing installed Redis dependency; no proven disposable PostgreSQL; Docker daemon unavailable; authenticated HTTP/CSRF, genuine lifecycle/payment/upgrade concurrency and browser verification blocked. C12 stop completion absent; C18 provider-authoritative pricing is missing (new requests fail closed) and transition race risk remains; C14 aggregate is bounded to the latest 48 samples per VM.
- **Closure requirements:** Restore the lockfile-declared Redis dependency; run API build and unit suite; establish disposable PostgreSQL; verify lifecycle completion and ownership, usage records, authoritative resource pricing and approval/confirmation races, invoice reconciliation and payment idempotency through PostgreSQL/HTTP; run C11-C19 browser flow. Close MP04-CG-05A-05D and MP04.4 provisioning gaps before final certification.
- **Status:** PARTIAL.
- Fresh TCP probe found localhost port 5432 accepting connections, but database identity, data and disposable isolation are unknown; it was not used. `docker info` cannot connect to the daemon. No browser E2E runner is configured in the web workspace.

### MP04.6 - C20/C22-C25 account, security, notifications, and optional infrastructure

- **Source work:** Notification list/count/read/read-all now bind to `CurrentUser`; public notification creation and unsafe legacy audit routes were removed; customer/provider notification clients no longer send recipient IDs; notification query bounds are validated; profile timezone uses `IsTimeZone`; profile UI applies persisted update response; logout-all uses the typed principal. See [MP04.6 report](MP04-06-ACCOUNT-SECURITY-INFRASTRUCTURE-STABILIZATION.md) and [capability gaps](MP04-06-CAPABILITY-GAPS.md).
- **Tests passed:** Web build; web Vitest 7 files / 40 tests; docs check 124/124 source/documented operations; CSS manifest 10/10 hashes; `node --check` for the new API controller test; `git diff --check`.
- **Pending/blocked:** API build and API unit tests blocked by absent installed lockfile-declared Redis 6.4.0; no proven disposable PostgreSQL; authenticated HTTP/CSRF, session expiry/revocation, cross-customer tests, browser/multi-tab, base Compose, Redis outage/recovery, cache invalidation, Bloom, NGINX and replica failure tests were not executed. Docker daemon unavailable. No notification event producer found; no safe customer audit projection; no password-change, device listing/per-session revocation, or account deactivation route.
- **Closure requirements:** Restore exact lockfile dependencies and pass full API build/unit suite; use disposable PostgreSQL for notifications/profile/session persistence and authenticated A/B/CSRF tests; connect/verify committed notification event production; implement or approve/explicitly disposition C23/C24/C25 gaps; run C20/C22-C25 browser and multi-tab flows; validate base/scale Compose, Redis/cache/Bloom and NGINX failover with no valuable-volume operations.
- **Capability tracking:** MP04-CG-06A through MP04-CG-06F are recorded in `MP04-06-CAPABILITY-GAPS.md`. MP04.1–MP04.5 entries remain unchanged and PARTIAL.
- **Status:** PARTIAL.

### MP04.7 — Missing endpoints and capability integration

- **Source work:** Added the owner-scoped C10 provisioning projection and worker consumption of committed `provisioning.eligible` outbox events; added durable provisioning-job claims, transactionally persisted VM readiness and stop completion, provisioning notifications, and a safe C25 activity projection. Wired C10/C25 and documented actual endpoint contracts. No migration was added. See [MP04.7 report](MP04-07-CAPABILITY-INTEGRATION-REPORT.md), [decision matrix](MP04-07-CAPABILITY-DECISION-MATRIX.md), and [endpoint contracts](MP04-07-NEW-ENDPOINT-CONTRACTS.md).
- **Tests passed:** Focused worker/provisioning unit tests 12/12; web production build; web Vitest 7 files / 42 tests; docs check 126/126 operations; `git diff --check`.
- **Pending/blocked:** API build blocked by missing installed lockfile-declared Redis 6.4.0; no disposable PostgreSQL, worker runtime, authenticated HTTP/CSRF, concurrency, or browser tests. Provisioning outbox/job/VM exactly-once claims are source/unit-level only. CG-06A notification producers beyond provisioning are incomplete. Provider-authoritative C18/C19 pricing and race-safe resize remain blocked pending commercial/proration/snapshot policy (CG-05B/05D). CG-06E infrastructure tests remain open.
- **Closure requirements:** Restore declared Redis dependency and pass full API build/unit suite; verify payment→outbox→job→worker→VM and stop completion under isolated PostgreSQL with duplicate/concurrent/restart/failure scenarios; test customer projection/activity through authenticated HTTP for owner/non-owner and safe redaction; browser-test C10/C25; complete remaining approved notification producer families; obtain a documented pricing/change billing contract before implementing C18/C19. Keep C23/C24 policy dispositions as documented until approved.
- **Status:** PARTIAL — implemented source capabilities; runtime verification pending and policy-blocked work remains.

### MP04.8 — Customer Portal frontend tests and API contracts

- **Source work:** Added two Vitest files for shared API transport and C01–C25 screen API contracts; extended acquisition contracts for stable C08 retry keys and malformed event-envelope rejection; added C08 idempotency-key retention across a failed retry; documented screen and fixture matrices. See [MP04.8 report](MP04-08-FRONTEND-TESTING-REPORT.md), [coverage matrix](MP04-08-FRONTEND-TEST-COVERAGE-MATRIX.md), and [fixture register](MP04-08-API-CONTRACT-FIXTURES.md).
- **Tests passed:** Vitest 9 files / 69 tests; frontend build passed; docs check 126/126; `git diff --check` passed. Existing baseline 7 files / 42 tests remained passing.
- **Pending/blocked:** React DOM interaction tests for 25 screens (no approved DOM/user-event tooling); actual routing/auth rendering, keyboard/accessibility, loading/empty/error/retry UI, browser light/dark/responsive; authenticated backend/CSRF/database/worker behavior. Current 25/25 coverage is source/API contract representation, not component behavioral acceptance.
- **Closure requirements:** Obtain approval or an existing approved DOM test harness; add meaningful rendered interaction/route tests for every interactive screen and honest unavailable states; run browser acceptance in MP04.9; keep backend/database/worker obligations from MP04.1–MP04.7 open until executed.
- **Status:** PARTIAL — API contract coverage added; screen-level component behavior not yet certified.

## MP04.10 consolidated update (2026-12-25)

The historical entries above are preserved. Current evidence supersedes only the old missing-Redis/build blocker: `npm run build --workspace @cloudpilot/api` now passes and `npm run test:unit` passes 54/54. MP04.1�MP04.7 remain PARTIAL because DB persistence/concurrency, authenticated HTTP/CSRF, worker runtime and customer/provider browser requirements have not been run. Redis runtime and optional infrastructure checks also remain open.

### MP04.9 � Live browser and staging setup

- **Evidence:** Vite frontend and Playwright Chromium public landing smoke ran; screenshot inspected outside the repository; HTTP 200 and no page-level JS exception. This did not reach an authenticated customer workflow.
- **Blocked:** No staging-only credentials for `cloudpilot_mp04_test` at `127.0.0.1:55432` were available. Repository `.env` targets development DB `cloudpilot` at port 5432 and was not used. API/worker were not started; no migration, fixture or DB query was run. Browser console showed API proxy failures because API was unavailable and a network-blocked external font request.
- **Closure:** Securely provide stage credentials; verify DB identity first; then apply staging migrations/fixtures, start API/web/worker, test authenticated customer/provider flows, persistence, CSRF, worker behavior, console/network and visual matrix.
- **Status:** PARTIAL � public landing smoke only; Gate B remains NOT CERTIFIED.

### MP04.10 � Grand code audit and regression review

- **Source repairs:** C25 payment activity linked to nonexistent `/app/payments`; now links to the registered `/app/invoices` with a rendered regression test. Integration DB pools fail closed unless explicitly configured for the isolated MP04 database; unit tests reject the development default. No API/schema or migration change.
- **Tests:** API build PASS; API unit 54/54 PASS; integration suites now fail closed unless isolated test credentials target localhost:55432/cloudpilot_mp04_test; web build PASS (existing large-chunk warning); docs check PASS (126 routes / 126 operations); web Vitest baseline was 69/69 before new component tests; focused component suite 4/4 PASS. Final web Vitest run: 10 files / 73 tests passed; final diff check passed (Windows line-ending advisory only).
- **Coverage:** C01�C25 API/source contracts represented. Rendered React component behavior exists for 4/25 (C10, C14, C24, C25); remaining 21 are open.
- **Open:** CG-05B/05D policy blocker; CG-06A producer coverage beyond provisioning; all isolated DB, HTTP/CSRF, concurrency, worker, provider/customer browser and optional topology tests.
- **Status:** PARTIAL. Gate A PARTIAL; Gate B DEFERRED � NOT CERTIFIED.
- **Git delivery:** MP04.10 implementation commit `62f78a2` is on `Ayan`; the final delivery-status documentation is being committed separately. Push target is only `origin/Ayan`.
