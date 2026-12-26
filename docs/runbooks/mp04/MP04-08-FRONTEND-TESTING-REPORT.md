# MP04.8 Frontend Testing Report

**Status: PARTIAL.** Vitest now exercises source-derived API request/response contracts across C01–C25. The repository has no approved DOM test dependencies, so component interactions and route-rendering behavior remain untested. Live browser and authenticated backend checks belong to MP04.9 and are still required.

## A. Executive summary

The existing suite was rerun at 42 passing tests across 7 files. Added 27 checks; the current result is **69 passed across 9 files**. Tests cover screen API request construction, response adapters, shared cookie/CSRF/error handling, malformed successful JSON, stable idempotency-key forwarding, identity-free support payloads, bounded usage requests, currency separation, and MP04.7 customer projection contracts.

All 25 screens are mapped in the coverage matrix, but **0/25 have React DOM interaction tests**. Contract tests cannot establish that screen controls, accessible states, routing or async UI recovery work. MP04.8 therefore remains PARTIAL.

## B. Baseline

- Initial branch: `Ayan`, HEAD `a04bad9`, tracking `origin/Ayan`.
- Existing web Vitest baseline: 42 passed / 0 failed / 0 skipped across 7 files.
- Existing web build had passed at MP04.7.
- The supplied untracked roadmap was preserved and never staged.

## C. Testing architecture and tooling

Retained Vitest and the existing `fetch` transport boundary. Added explicit requests and fixtures rather than mocking the API module away. Tests assert paths, methods, body fields, credentials, CSRF and idempotency headers, adapters, and error status handling. No real backend or database is contacted.

The web package does not declare or install React Testing Library, user-event, jsdom, happy-dom, or a browser test framework. No dependency was added because the prompt requires project-owner approval for these testing-only additions. A request for approval was sent during this phase; no approval response was received before this report was completed. Component and route tests are consequently blocked on tooling approval.

## D. C01–C25 coverage

See [MP04-08-FRONTEND-TEST-COVERAGE-MATRIX.md](MP04-08-FRONTEND-TEST-COVERAGE-MATRIX.md). Current automated source/API evidence represents 25/25 screen IDs. Component behavior and actual route DOM coverage are 0/25. No screen is marked PASS.

## E. API fixtures

See [MP04-08-API-CONTRACT-FIXTURES.md](MP04-08-API-CONTRACT-FIXTURES.md). Shapes are based on OpenAPI, DTOs and first-party adapters. They are synthetic source-derived fixtures, not live responses or backend evidence. Malformed offer/order event envelopes and malformed JSON in successful responses now throw `PortalContractError` instead of silently appearing as empty history/data. Empty 204 mutation responses remain permitted.

## F. Regression sentinels

Added or extended checks for catalog OS mapping/pagination and quote payload omission, formal negotiation payload, nested offer price, order/event envelope adapters, C10 null provisioning, VM selection/action endpoints, bounded C14 sample count, currency grouping, payment retry key, support identity fields, notification session scoping, profile/session request boundaries, and C25 activity projection. The confirmation helper now accepts a stable idempotency key, and the confirmation page retains that key across a failed retry of the same logical action.

This is not all 16 requested regression sentinels at component level. The following remain unverified in rendered UI: onboarding stale-conflict recovery, catalog stale responses, C04 invalid-input no-request behavior, chat duplicate-submit behavior, provider/action eligibility display, confirmation navigation, ticket form validation, persisted profile rendering, session-expiry navigation, and deactivation warning/link behavior.

## G. Routing, loading and errors

The route inventory was checked against `AppRouter.tsx`; static `/app/support/new` precedes `/app/support/:ticketId`, and similar catalog/security routes are present. No router DOM harness is installed, so route matching, auth redirects, deep links, and rendered loading/empty/error/retry behavior were source-reviewed only.

Shared transport tests cover cookie credentials, same-origin API prefix, JSON serialization, CSRF on mutations, no CSRF header for GET, query omission/encoding, 400/401/403/404/409/429/500 responses and network failure. Session cookie values are synthetic test values.

## H. Financial and infrastructure workflows

Tests preserve nested offer pricing and order/invoice/event envelopes, stable supplied confirmation/payment retry keys, separate currencies, and server-owned VM/provisioning state boundaries. They do not prove atomic orders, payment deduplication, PostgreSQL state, worker execution, or pricing correctness. C18 remains explicitly fail-closed under the unresolved provider-pricing contract.

## I. Defect found and fixed

`confirmOffer` previously generated a new idempotency key on each helper call, so a retry after a lost response could become a different logical key. It now accepts an explicit key and C08 retains one key across failure/retry, clearing it after success. Added tests verify forwarding of the same key. Backend idempotency and actual UI retry behavior remain separate unverified requirements.

Malformed event envelopes were silently normalized to an empty list, and malformed successful JSON was silently treated as `null`. Both now raise a typed contract error, with regression assertions.

## J. Test results

- `npm run test --workspace @cloudpilot/web` — **69 passed, 0 failed, 0 skipped**, 9 files.
- `npm run build --workspace @cloudpilot/web` — **passed**; Vite emitted the existing large-chunk advisory.
- `npm run docs:check` — **passed**, 126 implemented routes / 126 documented operations.
- `git diff --check` — **passed**.
- API build/database/HTTP/browser — not run here; existing API Redis dependency and runtime blockers remain in the cumulative register.

## K. Frontend integrity

No CSS, theme, typography, asset, animation or layout file changed. Production behavior changes are limited to C08 stable retry-key forwarding and malformed event-envelope rejection; both have focused tests. Other changes are test files and MP04 documentation.

## L. Remaining acceptance blockers

- No project-approved DOM environment/interaction tooling; 0/25 rendered component behavior tests.
- No actual browser, responsive/light-dark, keyboard or accessibility verification.
- No authenticated live HTTP, CSRF, PostgreSQL, worker or cross-customer workflow evidence.
- API dependency restoration and provider-authoritative resource-change policy remain open from earlier phases.

## M. MP04.9 readiness

The source-derived contracts are prepared for MP04.9. To close this phase, the owner must approve the testing-only DOM packages or provide an existing approved harness, then add component interaction and route tests. MP04.9 must run customer/provider browser flows against an isolated backend, including C10 worker-backed progress, C12 stop completion, C17 payment retry, C20 notification persistence, and the C18 capability-gated restriction. Light/dark/responsive and cross-customer authentication checks remain required.

## N. Git

Working branch is `Ayan`; the previous MP04.7 commit is `a04bad9`. MP04.8 changes have not yet been committed or pushed. The untracked customer-provided roadmap remains untouched and excluded from staging.
