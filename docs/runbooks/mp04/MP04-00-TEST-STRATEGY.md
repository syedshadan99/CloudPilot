# MP04.0 test strategy and acceptance plan

## Current commands and safety classification

Source inspected: root package.json, apps/api/package.json and apps/web/package.json. No tests/build were run in MP04.0; static audit only. No safe DB test target or Docker daemon was available.

| Command | Purpose | Risk | MP04.0 status |
|---|---|---|---|
| npm run build | Workspace TypeScript/Vite and API compile | Low; writes ignored output | NOT RUN |
| npm run test:unit | API build + Node unit tests | Low/medium; inspect each test and env first | NOT RUN |
| npm run test:database | PostgreSQL integration | HIGH until isolated target proven | BLOCKED |
| npm run test:e2e | HTTP E2E | HIGH/UNKNOWN; inspect test mutations first | BLOCKED |
| npm run docs:check | generated inventory/OpenAPI/schema parity | Low, may read env/schema sources | NOT RUN |
| npm run test:phase8 | docs check and doc unit test | Low if no DB access in checker | NOT RUN |
| web npm test | Not defined in apps/web/package.json | N/A | No frontend runner script |
| Docker/browser | Topology/browser verification | Mutating unless fixture isolated | BLOCKED; daemon unavailable |

Before database tests, use a dedicated disposable QA database/volume with separate credentials. Verify target without printing secrets, inspect tests for reset/seed/truncate, prove it is not postgres-data, then migrate and seed only that database. Never use the normal Compose volume.

## Coverage inventory

Backend tests exist for identity, onboarding, catalog/pricing, negotiation/offers, order/payment, billing, provider/reporting, support/notifications/audit, provisioning, upgrades, VM lifecycle, CSRF and optional Redis. Integration tests cover database, identity, catalog/pricing, negotiation/offers, orders/payments, billing and provider/reporting. E2E tests cover negotiation/offers, orders/payments and provider reporting. Presence does not establish customer UI contract coverage.

Frontend package has no test script. Existing frontend tests cover auth validation, splash mechanics and provider contract; no customer page/API contract or browser automation config was found. CI has build/docs/API test workflow definitions; no verified customer browser suite.

| Screens | Existing evidence observed | Missing minimum tests |
|---|---|---|
| C01-C04 | Backend onboarding/catalog/pricing unit/integration exist; no customer component suite | API caller payload/query, route guard, loading/empty/error, field enum/UUID behavior, saved data reload |
| C05-C08 | Backend chat/negotiation/offer unit/integration/E2E exist | Customer interaction and cookie/CSRF contract, provider-review pending, expired/duplicate confirmation, retry |
| C09-C14 | Backend order/payment/VM/usage tests exist in domain suites | Customer route ownership, provisioning progress, lifecycle buttons, selector change, read-only console, refresh |
| C15-C19 | Backend billing/payment/upgrade domain tests exist | Invoice/payment UI, amount/currency, ownership/CSRF, upgrade approval and denied IDOR |
| C20-C25 | Support/notification/audit unit tests exist; limited customer UI tests | Actor spoof/IDOR, read persistence, profile reload, logout-all, unavailable deactivation, activity scope |

For each screen in MP04.8/9, add positive, negative, loading, empty and failure cases; security cases where data/mutations are involved. Use mocks for component isolation and live HTTP + disposable DB for persistence and authorization.

## Proposed Vitest expansion

Add a web test script and React Testing Library only after dependency review. Test the API client for credentials, CSRF, method, query/body and response adaptation. Cover C02 accepted DTO/validation/409/reload; C03/C04 OS filters and blank optional fields; C05-C09 provider gate/expiry/duplicate confirmation; C10-C19 progress ownership, VM transitions, selector, payment and upgrade outcomes; C20-C25 notification/support identity, profile, logout-all, deactivation and activity. Assert accessible state and preserve markup.

## Browser E2E and visual plan

Use Playwright only if approved/current dependencies permit; tests run against disposable seeded API+PostgreSQL. Capture network method/path/status, no cookies or secrets. Check all 25 routes/actions. Capture screenshots at desktop, tablet and mobile in light/dark, compare to MP01 visual references, and flag protected CSS/assets/theme/GSAP changes. Test unauthenticated redirect, role separation, expired session, CSRF rejection, keyboard and retry paths.

Fixtures: customer A and B plus provider admin/staff. Prove pending offer is blocked, approval enables eligible flow, internal support notes stay private, upgrades are role-scoped, capacity/pricing changes preserve prior snapshots.

## Final MP04.10 acceptance matrix

| Gate | Evidence required | Status now |
|---|---|---|
| C01-C25 actions | Inventory + component/browser evidence | BLOCKED/NOT TESTED |
| API contracts | inventory/OpenAPI/source parity + HTTP assertions | NOT TESTED |
| Session/CSRF/ownership | positive/negative multi-user tests | NOT TESTED; CP-004/006/007 |
| PostgreSQL integrity | disposable migrations, constraints, transaction tests | BLOCKED |
| Full simulated journey | persisted offer through ready VM, usage, billing/change | BLOCKED |
| Provider dependencies | offer/capacity/upgrade/support decisions | NOT TESTED |
| Responsive/light-dark | screenshots and comparisons | NOT TESTED |
| Optional infrastructure | baseline, cache, Redis outage, Bloom, replicas | BLOCKED |
| Docs and branch | docs parity, focused diff, Ayan commit | PARTIAL |
| Final certification | no critical security or mandatory capability gap | NOT READY |
