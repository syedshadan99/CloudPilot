# MP04.7 Capability Integration Report

**Phase status: PARTIAL — source repairs and focused tests are complete; full API build, PostgreSQL, authenticated HTTP, worker-runtime and browser acceptance remain blocked.**

## A. Executive summary

Implemented the customer-owned provisioning progress projection, the payment-eligibility outbox consumer, durable provisioning-job claims, transactional VM creation on successful simulated provisioning, system-owned stop completion, and a safe customer activity projection. C10 and C25 now call the real APIs. Trusted provisioning outcomes create customer notifications in the same transaction as their domain state changes.

The full acquisition path is not certified. No isolated PostgreSQL, live HTTP/browser stack, or Docker runtime was available. The API build still fails because the installed workspace lacks the lockfile-declared Redis package. Provider-authoritative resource-change pricing and resize execution remain fail-closed pending explicit commercial policy and persistence-contract decisions.

## B. Capability decision matrix

See [MP04-07-CAPABILITY-DECISION-MATRIX.md](MP04-07-CAPABILITY-DECISION-MATRIX.md). All prior gaps are classified. The main non-code decisions are pricing/proration/snapshot treatment for C18–C19 and account deactivation policy. They were not guessed.

## C. Payment-to-provisioning handoff

The existing payment service writes `provisioning.eligible` within the verified payment transaction. The existing worker now claims due pending/failed or stale processing events through PostgreSQL row locks with `SKIP LOCKED`. Before materializing a job, it revalidates the order, verified payment, paid initial invoice, exact amount/currency relationship, eligibility timestamps and committed capacity reservation. Job creation, the conditional order transition, the initial queued notification, and publishing the outbox event commit together. The unique `provisioning_jobs.order_id` relation makes repeated deliveries converge on one job.

The worker claims pickable jobs atomically instead of selecting then separately changing status. On successful simulated provisioning it locks the job and commits READY state, VM registration, order activation, attempt record, lifecycle event and notification together. Final failed attempts persist the failure/order state and a safe customer notification transactionally. Raw adapter errors are not exposed through C10.

These are source-level guarantees and unit-test coverage only. Real competing worker, rollback, worker restart, capacity and exactly-one-VM PostgreSQL evidence is pending. Per the accepted optional-scale runbook, the poller runs in the separately controlled worker process (`npm run start:worker`), not the API process. The environment did not run that process against a disposable database.

## D. Customer provisioning projection

Added `GET /api/v1/orders/:id/provisioning`, customer-role only. It scopes the order by both ID and authenticated principal before reading job data. A missing job returns `provisioning: null`; no synthetic queue status or progress percentage is returned. Attempt errors are mapped to a safe category. C10 refreshes the persisted projection and displays the real status, timestamps and attempt timeline.

Unit and frontend contract tests passed. Ownership, redaction and response behavior through authenticated HTTP and PostgreSQL remain unverified at runtime.

## E. VM lifecycle completion

The worker now claims `STOPPING` VMs with `FOR UPDATE SKIP LOCKED`, moves them to `STOPPED`, and inserts a system-authored lifecycle event in one transaction. The transition does not release capacity or change billing policy. Duplicate completion cannot select the row again after its state changes. No database concurrency or billing-boundary test could run here.

## F. Resource-change pricing and concurrency

No pricing implementation was added. The existing upgrade request representation does not establish a provider pricing-version snapshot or the approved proration/effective-date, recurring charge, invoice, downgrade and capacity-adjustment semantics. Re-enabling the prior fixed rate card would be financially unsafe. Requests remain fail-closed. MP04-CG-05D is consequently blocked on MP04-CG-05B; no resize is claimed to work.

The owner/product decision needed is: which provider rate/version applies; validity and revalidation behavior; billing cycle proration/effective date; whether a change produces an invoice/charge or changes future recurring rates; downgrade and capacity semantics; and the immutable snapshot required for reconciliation. If the current schema cannot persist that approved contract, an additive migration proposal must be reviewed before implementation.

## G. Usage aggregation

The existing bounded recent-sample contract is retained. No complete historical billing aggregate was found to be required by the roadmap. Monitoring samples are not used to invent billable amounts. C14 selector and browser verification remain in MP04.5's pending items.

## H. Notifications

Trusted provisioning job creation, successful VM readiness and exhausted provisioning failure now generate customer-scoped in-app notifications transactionally with the related state change. Recipient IDs come from the persisted order/job. Duplicate job insertion does not duplicate the queued notification; job READY/failure transitions are guarded transactionally. This closes the provisioning subset of CG-06A, not every candidate event family. Offer approval/rejection, support response and security-event notification producers remain open until their correct transactional/outbox owners are implemented and tested.

## I. Customer activity

Added `GET /api/v1/users/me/activity` using the actual `audit_logs` columns and owned VM lifecycle records. The SQL scopes business entities to the session customer, allowlists event actions, orders deterministically and paginates. The response excludes raw old/new JSON, IP address, request ID and provider-private metadata. C25 reads this projection and refreshes from persisted state. Real schema/pagination/isolation tests remain blocked.

## J. Session/password capabilities and account deactivation

No additional session/device listing, per-session revocation or authenticated password-change contract was added because the reviewed roadmap does not mandate those controls. Existing logout/logout-all, expiration/revocation and password recovery remain. Account deactivation remains truthfully unavailable because billing, active VM, retention, reactivation and session policy are unresolved. These are recorded as policy dispositions, not completed features.

## K. API build

`npm run build --workspace @cloudpilot/api` was attempted and failed with TS2307 for missing module `redis` in `src/common/redis/redis.service.ts`, followed by the dependent TS7006 implicit-any diagnostic for its callback. API declares `redis ^6.4.0`; lockfile has 6.4.0, but it is not installed. Package restoration did not complete in the restricted environment. No package/lockfile changes, Redis removal or compiler relaxation were made. This build remains BLOCKED.

## L. Infrastructure

The existing separately controlled worker model was preserved. No Docker, Redis outage/recovery, Bloom, NGINX replica, cross-replica session/CSRF or infrastructure failure test ran. The source corrections do not change optional infrastructure behavior. These runtime obligations remain for MP04.9/MP04.10.

## M. Security

The new order progress endpoint is customer-role guarded and owner-scoped from `CurrentUser`. The activity endpoint is customer-role guarded and uses only principal-derived identity. The provisioning worker consumes trusted persisted outbox data rather than browser identity or payment success claims. No auth/CSRF policy was weakened. HTTP/CSRF and cross-customer claims are not certified without live endpoint tests.

## N. Database and migration safety

No migration or schema edit was made. No known database was used and no destructive database command was run. The local port 5432 remains unidentified and was not used. SQL transaction and ownership behavior still require isolated disposable PostgreSQL verification.

## O. Frontend integrity

Only C10 and C25 behavior/API wiring changed in `OperationsPages.tsx`, `AccountPages.tsx`, and `portal.ts`. Existing layout primitives/styles remain in use. No CSS, theme, typography, asset, animation or route changes were made. C10 now shows backend state rather than a permanently unavailable message; C25 displays persisted safe activity rather than its prior partial synthetic timeline. Browser/visual regression evidence remains pending.

## P. Test results

- `node --test apps/api/test/unit/mp047-capability.test.mjs apps/api/test/unit/provisioning.test.js` — **12 passed, 0 failed** (mock/unit coverage; not PostgreSQL proof).
- `npm run build --workspace @cloudpilot/api` — **blocked/fails**, missing installed `redis`; see K.
- `npm run build --workspace @cloudpilot/web` — **passed**.
- `npm run test --workspace @cloudpilot/web` — **42 passed, 0 failed** across 7 files.
- `npm run docs:check` — **passed**, 126 routes / 126 documented operations.
- `git diff --check` — **passed** (Git printed only line-ending normalization notices).
- PostgreSQL integration, authenticated HTTP/CSRF, worker runtime and browser E2E — **blocked/not run**, because Docker is unavailable and the localhost database identity/isolation is unknown.

## Q. Remaining gaps and next phase

- MP04-CG-05B pricing and billing policy decision; 05D durable resize execution depends on it.
- CG-06A event producers beyond provisioning outcomes.
- Runtime certification for CG-04A/04B/05A/06B, including worker replay, concurrency, HTTP ownership, and browser behavior.
- CG-06F Redis dependency restoration/full API build.
- CG-06E optional infrastructure failure and multi-replica tests.
- Existing MP04.1–MP04.6 database, HTTP, concurrency and browser testing debt remains open.

MP04.8 frontend Vitest and contract testing can begin against the source contracts, but it cannot certify the blocked backend/runtime workflows. MP04.9/MP04.10 must close the cumulative register.

## R. Git delivery

The intended branch remains `Ayan`; baseline was `Ayan...origin/Ayan`. This report does not claim a commit or push. Final staging, commit and push must happen only after review of the complete scoped diff and must exclude the untracked customer-provided roadmap.
