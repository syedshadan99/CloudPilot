# MP04.10 — Grand Code Audit Report

**Gate A:** PARTIAL
**Gate B:** DEFERRED — NOT CERTIFIED
**Reviewed branch:** `Ayan` at `526b71c` plus uncommitted changes listed below
**Environment:** Windows; Node `v24.11.1`; npm `11.6.2`; no verified disposable PostgreSQL, API process, or worker process.

## A. Executive summary

The final source audit reviewed the C01–C25 route and contract map, current API adapters, security-sensitive controllers/services and the provisioning/VM/finance source paths identified by the prior MP04 reports. Web and API builds, the frontend suite, API unit suite and documentation check pass in this environment. A confirmed C25 payment-activity navigation defect was fixed with a rendered regression test. Rendered component coverage is now 4/25 screens, not complete. C18/C19 commercial policy and execution remain blocked; notification producers remain partial. Database, authenticated HTTP, worker concurrency and live customer/provider browser acceptance were not performed.

## B. Repository baseline and protected changes

- Branch `Ayan`, HEAD `526b71c`, tracking `origin/Ayan`; no main/Shadan changes.
- Pre-existing modified files: `apps/web/package.json`, `package-lock.json` (React Testing Library, user-event, jsdom and Playwright development tooling).
- Pre-existing untracked file: `supporting-documents/planning/CUSTOMER-PORTAL-ROADMAP.md`.
- These existing changes were preserved and not staged. No migration or database operation ran.
- MP04.9 report is absent from `docs/runbooks/mp04/`; its setup outcome is taken only from the preceding conversation, not fabricated as a repository report.

## C. Architecture and contract audit

The router maps customer paths to the feature pages and the endpoint inventory/OpenAPI check reports 126 implemented routes and 126 documented operations. Existing adapters validate event-list envelopes and normalize offer pricing and order/invoice envelopes. Current contract tests include session-scoped notification access, owner-bound customer projection requests, stable retry keys, lifecycle request paths and safe activity projection.

Source review confirmed the C05 create-session controller replaces the DTO `customerId` with `CurrentUser.userId`; the frontend field is redundant caller input but is not used as the authoritative actor. No change was made to preserve the established request shape. This source review is not a live IDOR test.

The component-level matrix and individual screen dispositions are in [MP04-10-FINAL-SCREEN-AUDIT-MATRIX.md](MP04-10-FINAL-SCREEN-AUDIT-MATRIX.md).

## D. C01–C25 review

All 25 routes/components and their main API boundaries were mapped. Existing API/contract tests represent all 25 screen IDs. Rendered RTL tests now exercise C10, C14, C24 and C25. Other screens still lack rendered interaction coverage; the suite does not prove all-screen UI behavior.

## E. Implemented source fixes rechecked

- Session-scoped notification controller and read endpoints remain present; source/unit tests assert no public create route and principal-derived read scope.
- Customer C10 provisioning projection remains owner-scoped and redacts attempt error details; unit and frontend contract tests exist.
- Payment eligibility outbox consumer, durable job claim and worker paths remain source-present; API unit tests cover claim SQL and selected worker invariants only.
- VM lifecycle mutation source uses session identity and persisted states; MP04.7 stop completion is source/unit tested, not PostgreSQL tested.
- C14 selector routes to the selected VM and reloads usage; new component test executes selection and checks the new sample is shown.
- C18/C19 contain no hardcoded fixed USD quote path in the inspected UI/API adapter; the workflow remains fail-closed pending owner commercial policy.
- C25 activity page uses the customer activity projection. New test caught and protects a broken payment activity link.

## F. New defects and repairs

**MP10-UI-001 (P2, navigation):** C25 mapped payment events to `/app/payments`, but the router has no such path. Changed the link to the existing `/app/invoices` route. Added a rendered RTL regression test asserting the payment activity link target. No API/schema/security behavior changed.

**MP10-TEST-001 (P0, test data safety):** Seven PostgreSQL integration suites defaulted to the development database (`localhost:5432/cloudpilot`) when test variables were unset. Added a shared fail-closed target validator and changed every integration pool to require explicit credentials for `localhost:55432/cloudpilot_mp04_test`. Added API unit tests rejecting unset and development targets and accepting only the designated isolated target. This closes an accidental-targeting path; it does not certify database runtime behavior.

## G. Security and authorization review

Source inspection found principal-derived identity in the reviewed customer controllers for notifications, profile/activity, orders/provisioning, payments, VMs and support. Provider offer/provisioning routes use provider role guards, and prior source/unit tests cover selected staff restrictions. No authentication/CSRF guard was removed. The API unit suite includes CSRF helper cases and notification principal-binding tests.

Limit: authenticated HTTP with cookies, actual CSRF middleware, cross-customer/customer-provider isolation, session expiry/revocation and provider organization membership were not exercised. These remain blockers, not PASS.

## H. Files changed

- `apps/web/src/features/customer-portal/pages/AccountPages.tsx` — correct C25 payment activity destination.
- `apps/web/src/test/customer-components.test.tsx` — rendered C10/C14/C24/C25 behavior and navigation tests.
- `apps/api/test/integration/test-database.mjs` — explicit isolated integration target validator.
- `apps/api/test/integration/{billing,catalog-pricing,database,identity-password,negotiation-offers,orders-payments,provider-reporting}.test.mjs` — remove unsafe development DB fallback.
- `apps/api/test/unit/test-database-safety.test.mjs` — guard acceptance/rejection tests.
- `docs/runbooks/mp04/MP04-10-FINAL-SCREEN-AUDIT-MATRIX.md` — C01–C25 evidence matrix.
- `docs/runbooks/mp04/MP04-10-UNRESOLVED-GAPS-AND-DECISIONS.md` — remaining gates and decisions.
- `docs/runbooks/mp04/MP04-10-OWNER-MANUAL-BROWSER-ACCEPTANCE.md` — owner staging/browser plan.
- `docs/runbooks/mp04/MP04-10-PRE-MERGE-READINESS-CHECKLIST.md` — Gate A/B disposition.
- `docs/runbooks/mp04/MP04-10-GRAND-CODE-AUDIT-REPORT.md` — this report.
- `docs/runbooks/mp04/MP04-PENDING-VERIFICATION-REGISTER.md` — cumulative MP04 evidence update.

Pre-existing `apps/web/package.json`, `package-lock.json`, and the untracked supplied roadmap were not changed or staged by this phase.

## I. Commercial, worker, VM and financial boundary review

The source chain remains separated: verified payment persists business state/outbox event; worker consumes eligible events and creates a unique provisioning job; a separate job worker runs the simulated provider and persists VM/order readiness. Unit coverage is present for selected claims and projections. No live PostgreSQL evidence exists for event retry, exact-once effects, capacity, VM registration or worker restart.

Offer/order/payment adapters preserve their current contracts and stable logical idempotency-key tests. Unit tests cover exact money and payment eligibility logic. Invoice reconciliation, payment allocation races, and full order-to-VM workflow were not exercised against PostgreSQL or HTTP.

C18/C19 remain blocked by unapproved pricing-version snapshot, effective date, proration, recurring billing, downgrade/capacity and invoice policy. No prices or successful resize behavior were invented. CG-06A notification production beyond provisioning is still partial.

## J. Database/schema compatibility and infrastructure

`docs:check` passed against generated source contract and schema docs. No migration was edited or applied. Repository SQL/source paths were reviewed for the high-risk modules, but real schema/query compatibility is not certified without the isolated database. No DB connection was attempted during this phase.

Redis is now present in the installed workspace dependency set and the full API TypeScript build passes. This resolves the earlier build blocker for the current checkout only; Redis outage/cache invalidation, Bloom shadow mode, NGINX failover and cross-replica session behavior remain runtime-unverified. Docker daemon was unavailable in MP04.9 setup.

## K. Tests and builds

| Command | Result |
|---|---|
| `npm run build --workspace @cloudpilot/api` | PASS; `tsc` completed |
| `npm run build --workspace @cloudpilot/web` | PASS; Vite production build completed; existing >500 kB chunk warning |
| `npm run test:unit` | PASS; API build + 54 unit tests, 0 failed, 0 skipped |
| `npm run test --workspace @cloudpilot/web` baseline before MP10 test additions | PASS; 9 files, 69 tests |
| Focused `npm run test --workspace @cloudpilot/web -- src/test/customer-components.test.tsx` | PASS; 1 file, 4 rendered tests |
| Final full frontend Vitest run | PASS; 10 files, 73 tests, 0 failed |
| `npm run docs:check` | PASS; 126 routes and 126 documented operations, 44 tables, 12 migrations |
| `git diff --check` | PASS; Windows line-ending advisory only |
| Database integration / authenticated E2E / worker concurrency | NOT RUN; no verified isolated DB |
| Authenticated customer/provider browser acceptance | NOT RUN; Gate B deferred |

## L. Frontend integrity

No CSS, theme, typography, asset, animation, shared visual token or route architecture file was changed. The only production frontend edit changes one C25 navigation destination. The rendered tests use existing page components and test-only fixtures. MP04.9 landing screenshot was inspected in the prior setup turn; that was a public landing smoke only and does not certify Customer Portal visuals.

## M. Unresolved gaps and release risks

See [MP04-10-UNRESOLVED-GAPS-AND-DECISIONS.md](MP04-10-UNRESOLVED-GAPS-AND-DECISIONS.md). Main blockers:

1. CG-05B/05D commercial policy and safe C18/C19 execution.
2. 21 of 25 screen components still lack rendered interaction tests.
3. No isolated PostgreSQL, authenticated HTTP/CSRF, worker concurrency or provider/customer browser evidence.
4. Notification producer families beyond provisioning remain incomplete.
5. Optional infrastructure runtime checks remain open.

## N. Manual certification handoff

The project owner’s staged browser plan is [MP04-10-OWNER-MANUAL-BROWSER-ACCEPTANCE.md](MP04-10-OWNER-MANUAL-BROWSER-ACCEPTANCE.md). The pre-merge gate summary is [MP04-10-PRE-MERGE-READINESS-CHECKLIST.md](MP04-10-PRE-MERGE-READINESS-CHECKLIST.md).

## O. Gate decisions

- **Gate A:** PARTIAL — builds/tests/docs pass, but component coverage and approved commercial capability are incomplete.
- **Gate B:** DEFERRED — NOT CERTIFIED — no isolated staging DB, live API/worker, authenticated browser, provider flow or visual matrix.
- **Release recommendation:** Do not merge yet. Resolve the commercial policy blocker and complete isolated staging/browser acceptance. Keep all records and branches intact.

## P. Git and rollback

The source, test and audit deliverables were committed on `Ayan` as `62f78a2`; a follow-up documentation/register commit records final delivery evidence. Push is performed only to `origin/Ayan`. Existing package/lockfile changes and the supplied untracked roadmap remain untouched and unstaged. If the C25 correction needs rollback, revert only the `payment` mapping and matching test; no data migration or infrastructure rollback exists. The integration-test safety guard should remain in place even if the C25 navigation correction is reverted.
