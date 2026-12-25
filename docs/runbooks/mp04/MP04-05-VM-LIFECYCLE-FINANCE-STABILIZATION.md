# MP04.5 — VM Lifecycle and Finance Stabilization

**Acceptance:** PARTIAL — targeted source corrections are in place; API, PostgreSQL, authenticated HTTP, concurrency, and browser evidence remain incomplete.

## A. Executive summary

This phase corrected session-bound customer identity in VM and usage requests, made VM lifecycle state and event writes share a locked PostgreSQL transaction, activated the C14 VM selector, corrected usage fields to match persisted metering rows, clarified C15 issued/outstanding labels, and removed automatic consent from resource changes. Because C18 lacks a provider-authoritative price and billing snapshot, new requests, provider approval, and customer confirmation fail closed instead of showing a fixed-rate quote or applying an unpriced resize. Invoice payment retries now retain an idempotency key for the same unchanged attempt.

The phase is not certified. The API build cannot complete because the installed workspace is missing the lockfile-declared `redis` dependency. Docker cannot connect to a daemon. TCP port 5432 accepts a connection, but its database identity and disposability are unverified; it was not used. No browser automation environment was found. C12 stop remains in `STOPPING` because no system completion implementation or provider lifecycle operation exists. C18's previous hardcoded floating-point USD rate card is no longer used for new requests; new requests return 409 until provider-authoritative pricing is available.

## B. Source-level findings

### Confirmed defects corrected

- C11, C12, and C14 first-party API calls previously included caller-supplied customer IDs although controllers derived ownership from the session. The unused identity parameters were removed from the VM client calls and corresponding controllers.
- VM lifecycle state mutation and event insertion previously used independent database calls after an unlocked read. They now execute after `SELECT ... FOR UPDATE` and through one `DatabaseService.transaction()` client.
- C14's selector used `onChange={() => undefined}`. The selected VM now follows the route, VM data is checked against the authenticated inventory, all-VM mode loads each owned VM's most recent supported sample page, and stale asynchronous results are discarded.
- The C14 table expected fields absent from `usage_records`. It now displays `period_start`, `cpu_percent`, `ram_percent`, disk read/write, and network input/output values from the actual response. The existing memory chart now recognizes the backend's `ram_percent` field; no chart style changed.
- C15 labelled the sum of invoice totals as a current estimate and displayed overdue-only totals under “Due amount.” Labels now reflect issued total and outstanding amount. Currency groups remain separate.
- C18 previously accepted caller-supplied customer/provider identity fields and lacked role-scoped routes; request detail did not verify ownership. Routes now use the authenticated principal, UUID pipes, customer-only request/detail/confirm operations, provider-admin review operations, and provider organization membership derived from the associated order.
- C18 request creation previously wrote `customer_confirmed_at = NOW()`, so provider approval could trigger resize without explicit customer confirmation. Creation now leaves consent unset. Provider approval and customer confirmation both fail closed because no authoritative pricing/billing snapshot is available.
- C18's only change-price implementation used a fixed USD rate card without provider pricing-version context. New requests now fail closed with 409, and the response adapter no longer derives monthly prices from that rate card. Existing records are preserved.
- Invoice payment retries generated a fresh idempotency key on each submit. The C17 form now retains a key after an error and reuses it for an unchanged retry; changing the amount starts a new logical attempt.

### Verified unresolved behavior

- `vm-state-machine.ts` defines `RUNNING → STOPPING` for stop and comments that the system sets `STOPPING → STOPPED`. No worker or provider operation implementing that completion was found. The current stop action can therefore leave a VM in `STOPPING`.
- The provider adapter interface exposes capacity, provision, and resize only; it has no start/stop/restart/terminate operation.
- `upgrades/pricing-calculator.ts` uses a fixed `$5/core + $2/GB RAM + $0.10/GB storage` USD rate card and JavaScript floating-point arithmetic. This is not tied to a provider pricing version and is unsuitable as an authoritative customer change quote.
- Upgrade approval, customer confirmation, and resize execution are separate operations without a demonstrated shared transaction or genuine concurrency test. Existing source changes improve authorization and consent sequencing but do not establish race safety.
- C14 usage aggregation is bounded to the latest 48 records per owned VM because that is the existing per-VM endpoint contract. It is not a complete historical aggregate. The API also has no storage-utilization percentage or billable-unit sample fields; billing usage and monitoring samples remain distinct.

## C. Files changed

- `apps/api/src/modules/vms/vms.controller.ts`, `vms.service.ts`, `vms.repository.ts` — session identity, UUID validation, locked transactional state/event write.
- `apps/api/src/modules/usage/usage.controller.ts` — session-bound ownership and UUID validation.
- `apps/api/src/modules/upgrades/upgrades.controller.ts`, `upgrades.service.ts`, `upgrades.repository.ts`, `upgrades.module.ts`, `dto/upgrade-request.dto.ts` — principal/role/org authorization, owner-scoped lookup, explicit consent flow, and fail-closed behavior until valid resource-change pricing exists.
- `apps/api/test/unit/upgrades.test.js` — adapted unit cases for principal authorization and approval followed by explicit customer consent; execution blocked by API build.
- `apps/web/src/lib/api/portal.ts`, `pages/OperationsPages.tsx`, `pages/FinancePages.tsx`, `pages/AccountPages.tsx`, `pages/OverviewPage.tsx` — caller identity removal, selector/lifecycle/change behavior, and payment retry key.
- `apps/web/src/components/workspace/PortalCharts.tsx` — RAM field alias only; styling unchanged.
- `scripts/docs-contract.mjs`, `docs/api/openapi.yaml`, `docs/api/endpoint-inventory.md` — request bodies, query parameters, role metadata, and endpoint inventory aligned with session-bound contracts.
- `docs/runbooks/mp04/MP04-05-CAPABILITY-GAPS.md`, this report, and `MP04-PENDING-VERIFICATION-REGISTER.md` — documented capability and certification state.

## D. C11–C19 contract inventory

| Screen | Verified operations and source | Current disposition |
|---|---|---|
| C11 My VMs | `GET /api/v1/vms`; `VmsController.listForCustomer()` scopes with `CurrentUser.userId`; `VmsRepository.listByCustomer()` filters `customer_id`. | Caller ID removed from first-party client; ownership is source-bound to session. Live A/B HTTP test blocked. |
| C12 VM details and lifecycle | `GET /api/v1/vms/:id`; `POST /start`, `/stop`, `/restart`, `/terminate`; principal passed to service. State + event now share a row-locked transaction. | UI actions now follow actual state-machine eligibility and wait for refresh. Stop completion is missing; runtime/concurrency blocked. |
| C13 Simulated console | VM detail plus `GET /api/v1/vms/:id/events`; event-only read view. | Intentionally read-only and preserved. No command endpoint was added. |
| C14 Usage | `GET /api/v1/vms/:id/usage?limit=48`; service checks VM ownership and repository returns newest samples. | Selector and route integration repaired. All-VM view is latest 48 per VM only. Browser and DB tests blocked. |
| C15 Billing overview | `GET /api/v1/billing/summary`, `GET /api/v1/billing/charges`; backend summary groups invoice amounts by currency. | Labels corrected; no cross-currency sum introduced. No live financial fixture verification. |
| C16 Invoice list | `GET /api/v1/invoices`; customer ownership and pagination are implemented in billing module. | Source inspected; no changes or live verification. |
| C17 Invoice details/payments | `GET /api/v1/invoices/:id`, `GET /api/v1/invoices/:id/payments`, `POST /api/v1/payments/simulated`; payment service uses transaction, ownership checks, full eligible balance, and idempotency header. | Client retry key stabilized; no live payment/invoice reconciliation test. |
| C18 Resource changes | `GET/POST /api/v1/vms/:id/upgrade-requests`, `GET /api/v1/upgrade-requests/:id`, `POST .../:id/confirm`; provider approve/reject routes. | Session identity, role, membership and owner scope corrected. New requests, provider approval and confirmation fail closed with 409 until provider-authoritative pricing and billing terms exist. |
| C19 Change status | `GET /api/v1/upgrade-requests/:id`; customer owner-scoped. | Shows persisted status and explains why confirmation is unavailable. New request creation is blocked by the pricing gap; existing request workflow is unverified. |

## E. VM lifecycle

The implemented transition matrix is unchanged: `RUNNING → STOPPING` by stop; `RUNNING → TERMINATED`; `STOPPED → RUNNING` by start/restart; and `STOPPED → TERMINATED`. Invalid states are rejected by the server state machine. The service now locks the VM row and writes the new VM state plus its event using the same transaction client. C12 only enables start/restart from `STOPPED`, stop from `RUNNING`, and terminate from `RUNNING` or `STOPPED`.

This is source-level evidence only. PostgreSQL locking was not exercised. No system path was found to finish `STOPPING`; repeated/competing operations and termination cleanup/capacity effects remain unverified. See [capability gaps](MP04-05-CAPABILITY-GAPS.md).

## F. Usage and billing

The usage repository returns persisted hourly rows with `period_start`, CPU/RAM percentages, disk I/O and network I/O. It does not return a storage utilization percentage or billable units. Billing usage is sourced separately from runtime and accepted order terms; this phase did not convert monitoring percentages into charges.

The C14 “All owned VMs” selection aggregates only each VM endpoint's current 48-row limit. It does not claim complete historical totals. Rapid selection changes are guarded by a request sequence token. Actual browser switching and usage database values remain unverified.

`BillingService.summary()` groups issued, paid, outstanding and overdue amounts by currency. The frontend continues to display each group separately. It does not sum different currencies. The changed labels now match the actual `issued` and `outstanding` fields.

## G. Resource change requests

Customer request, list, detail and confirmation use the session customer. Provider review is restricted to provider administrators who pass membership checks for the organization associated with the VM's order. Request creation, provider approval and customer confirmation fail closed with HTTP 409 until the system has provider-authoritative pricing plus a billing snapshot contract. This prevents the previous fixed USD card from being shown as a valid quote or triggering resize without a commercial consequence. C19 explains this limitation rather than showing a nonfunctional confirmation control.

No live provider approval test was run. The previous fixed-rate USD calculation is no longer used for new requests; no authoritative pricing context, currency/version tie, billing consequence or exact arithmetic has been connected. This prevents C18 financial acceptance. Concurrent approval/confirmation and resize execution also need isolated PostgreSQL tests and likely a conditional transition/claim mechanism.

## H. Invoices and simulated payments

The payment service source validates invoice ownership, amount/currency and eligibility inside a PostgreSQL transaction, stores idempotency results, updates invoice/order records, and records the provisioning eligibility outbox event. The frontend now retains a key for retrying the same unchanged payment amount. It clears the key after success or an amount edit.

No payment was submitted in this phase. There is no evidence here of persisted invoice reconciliation, concurrent partial payment behavior, or outbox-to-provisioning job consumption. MP04.4's provisioning event consumer gap remains open in MP04.7.

## I. Database and security evidence

No database connection or mutation was performed. Docker CLI exists but `docker info` could not connect to the daemon. A TCP probe to localhost port 5432 succeeded, but its database name, owner, data, and isolation could not be proven, so it was not used. No migrations or schema changes were made.

Source-level security corrections derive VM and upgrade customer identity from the session. Upgrade provider organization is derived by joining the request's VM to its order, then checking provider-admin membership. These are not authenticated HTTP results. CSRF, suspended-user behavior, cross-customer rejection, and provider organization isolation remain unverified at runtime.

## J. Frontend integrity

Changed customer page/API files contain logic, request, mapping, labels, and a C19 limitation message. `PortalCharts.tsx` has a data-key alias only so its existing memory chart reads the returned RAM percentage; chart styles, layout, theme, animations, visual assets, and route definitions were not changed. The C14 control uses its existing select and styling; C19 uses the existing status-panel copy style. C11–C19 visual/browser comparison against the MP04.0 manifest could not run without browser automation.

## K. Tests and builds

| Command | Result |
|---|---|
| `npm run build --workspace @cloudpilot/web` | PASS; TypeScript and Vite production build succeeded. Vite emitted the existing large-chunk advisory. |
| `npm run test --workspace @cloudpilot/web` | PASS; 6 files, 37 tests. These are repository tests; no new dedicated C14 browser test was run. |
| `npm run build --workspace @cloudpilot/api` | BLOCKED/FAILED; `redis` module/types are absent from installed dependencies; Redis callback also reports implicit `any`. No API test execution based on stale output. |
| `node --check apps/api/test/unit/upgrades.test.js` | PASS; test file syntax only, not test behavior. |
| `node --check apps/api/test/unit/vm-lifecycle.test.js` | PASS; test file syntax only, not test behavior. |
| `npm run docs:check` | PASS; 128 implemented routes, 128 documented operations, 44 migration tables, 12 migrations. |
| `git diff --check` | PASS; no whitespace errors. |
| PostgreSQL integration, authenticated HTTP/CSRF, concurrency, and browser E2E | BLOCKED; no proven disposable DB, Docker daemon unavailable, and no browser E2E runner configured. |

## L. Remaining issues and dependencies

1. Restore the lockfile-declared `redis` dependency from an approved environment, then run the full API build and unit suite.
2. Provide a verified disposable PostgreSQL target before running schema, persistence, transaction, lifecycle, payment, or concurrency tests. Do not use the unknown localhost:5432 service.
3. Implement and test system-owned stop completion without fabricating `STOPPED` state; the current adapter has no lifecycle operation.
4. Implement provider-authoritative C18 pricing and billing consequences, persist version/currency/amount snapshots using an approved contract, and restore request/approval/confirmation only after tests pass.
5. Make upgrade review/confirmation/resize transitions race-safe and test them with real simultaneous PostgreSQL requests.
6. Decide whether C14 needs a paginated/all-history aggregate endpoint; current all-VM selection is explicitly limited to each VM's latest 48 records.
7. Close MP04.4 payment-outbox-to-provisioning and C10 customer projection gaps in MP04.7 and retest the end-to-end path in MP04.9/MP04.10.

## M. MP04.6 readiness

MP04.6 can begin independently at source level. Its final certification must still include the unresolved API build and disposable database prerequisites. MP04.5 itself remains PARTIAL and C12/C14/C18 are not fully accepted.

## N. Git delivery

Initial branch was `Ayan`, at `a622ee4` and aligned with `origin/Ayan`. The reviewed MP04.5 source, tests, API contracts, report, capability gaps, and verification-register update were committed as `7fca81b` (`fix(mp04): harden VM lifecycle and finance contracts`). The user-provided roadmap remains untracked and was not staged. Push status is recorded in the final delivery report.
