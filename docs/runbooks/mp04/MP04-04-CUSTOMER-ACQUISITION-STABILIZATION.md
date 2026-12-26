# MP04.4 — Customer Acquisition Stabilization

**Branch:** `Ayan`
**Audit baseline:** `44e590e`
**Decision:** **PARTIAL — Source and frontend contract repairs completed; commercial runtime verification blocked.**

## A. Executive summary

The source audit found disconnected C04→C05 formal negotiation initiation, C06/C07 offer response mapping mismatches, C07/C09 timeline envelope mismatches, a C09 order-detail envelope mismatch, and a provider approval role mismatch. These have targeted source corrections and regression coverage. Existing backend negotiation, order, payment and provisioning domain rules were inspected and left intact except for provider decision authorization.

The complete acquisition lifecycle is **not certified**. There is no isolated PostgreSQL/API/browser environment. The existing worker does not consume `provisioning.eligible` outbox events into provisioning jobs, and C10 has no customer-safe progress projection. Both are documented as MP04.7 blockers in [MP04-04-CAPABILITY-GAPS.md](MP04-04-CAPABILITY-GAPS.md).

## B. Confirmed source findings

1. `NegotiationPage` handled chat sessions/messages/requirements but had no caller for the existing `POST /api/v1/negotiations` or `POST /api/v1/negotiations/:id/counter` routes. C04 created a chat session and saved resource fields but did not carry the selected template/provider context into the formal negotiation request.
2. `NegotiationService` already uses `PricingService.authoritativeQuote`, provider pricing/policy versions, deterministic discount/floor/attempt rules, offer persistence and idempotency. It does not use AI output as price authority.
3. `OffersService.publicOffer()` returns `configuration` and nested `pricing`; C06/C07 expected flat final price/currency/config fields. This led to missing amounts and poor configuration output from the actual API shape.
4. Offer and order event services return `{ offerId/orderId, data: [...] }`; the portal previously typed those envelope objects as arrays.
5. `OrdersService.getCustomerOrder()` returns `{ order, invoice }`; C09 previously treated the envelope as an order and could not reliably render its snapshot or invoice link.
6. Provider offer decisions called a membership check that allowed `provider_staff`, while the existing provider deal UI limits approval/rejection to provider admins. The service now requires `provider_admin` plus owner/admin organization membership for decisions. Staff retain scoped review access.
7. Payment writes an idempotent `provisioning.eligible` outbox record after verified simulated payment. The worker poller only processes already-created `provisioning_jobs`; no consumer for that outbox event was found. Job creation is provider-only and no first-party provider caller was found. This is a source-verified workflow gap, not a runtime failure claim.
8. C10 explicitly displays that customer provisioning progress is unavailable. The closest endpoint is provider-only.

## C. Customer workflow mapping and changes

| Screen/transition | Current source contract | Phase correction/evidence |
|---|---|---|
| C05 chat | `POST/GET /chat/sessions`, `POST /chat/sessions/:id/messages`, requirements routes; session principal and owner checked by controller/service | Existing chat retained. C04 now supplies its selected template or custom provider configuration as navigation context. Chat text remains noncommercial. |
| C05 formal negotiation | Existing `POST /negotiations`, `POST /negotiations/:id/counter`, `GET /negotiations/:id`; customer role; DTO/UUID and idempotency | Added typed portal callers. C05 can request a formal offer from the C04-selected configuration and submit a bounded DTO-compatible discount counter. The configuration navigation state is retained when the first chat session is created. Each formal start/counter action reuses its idempotency key until success. Returned offers are normalized and linked to C07. |
| C06 offers | `GET /offers` returns a paginated list with nested price/configuration | Portal adapter maps authoritative nested amounts/configuration into the existing screen view model and supports the documented `cancelled` filter value. |
| C07 review | `GET /offers/:id`, `/events`, `POST /offers/:id/decline` | Event envelope is unwrapped; nested authoritative offer values are mapped; configuration fields are shown when returned; actionability from the backend gates decline/confirmation controls. |
| C08 confirmation | `POST /offers/:id/confirm` in OrdersController; customer principal; required idempotency key; order+reservation+invoice+offer transition in one `DatabaseService.transaction` | Existing backend implementation preserved. Backend replays same-key responses and returns an existing order/invoice if a retry uses another key after the original commit, protected by offer lock and unique `orders.offer_id`. No real transaction was run here. |
| C09 orders | `GET /orders`, `GET /orders/:id`, `GET /orders/:id/events`; owner-scoped | Adapter unwraps order/invoice detail, supplies the invoice ID to the existing screen, and unwraps event data. |
| C17 simulated payment (downstream) | `POST /payments/simulated`; invoice/order owner locks, amount/currency rules, payment idempotency and verified-state/outbox writes | Existing backend payment authority preserved. No payment was submitted in this phase. |
| C10 provisioning | Provider-only provisioning endpoints; customer C10 shows unavailable | No customer route was added. See MP04-CG-04A and MP04-CG-04B; close through MP04.7 and retest later. |

The C04→C05 route state carries only the selected server-returned configuration needed to initiate negotiation. The formal offer itself is persisted and recoverable through the negotiation GET endpoint. If navigation state is lost before the first formal offer, the customer must return through C04 to reselect a configuration; no schema field for a selected template/provider context exists on `vm_requirements`.

## D. Pricing, offer, and provider policy

No pricing algorithm, pricing rule, discount ceiling, hard floor, approval threshold, attempt limit, offer transition, expiry rule, or commercial snapshot was modified. The formal negotiation service calls the authoritative pricing service and writes offer/attempt/history in a transaction. Customer confirmation still checks owner, expiry, state, approval record, supported currency, positive final amount, configuration, active billing account and capacity before writing the accepted order and invoice.

Provider approval/rejection remains limited to a provider administrator with owner/admin membership in the request organization. The provider identity and organization query are still verified server-side. Unit regression coverage was added for rejecting provider staff before organization decision processing.

## E. Confirmation, payment and provisioning source review

- Confirmation uses an offer lock, transaction-scoped idempotency record, unique offer-to-order relation, capacity reservation, immutable order terms and invoice/items in the same transaction. Repeated requests check for the existing order and invoice before creating another.
- Formal start/counter callers now accept an explicit idempotency key; C05 retains the same key for retries of an unchanged action until it receives success. A changed counter payload remains subject to the backend's idempotency hash check. The key is held in page memory, so browser reload retry behavior remains an integration test/debt item.
- Simulated payment locks the owned invoice and order, checks amount/currency and payment rules, writes payment/invoice/order/outbox state transactionally, and returns backend-derived status. Replays return the existing verified payment. It collects no real payment credentials.
- The provisioning service checks verified payment and committed capacity before job creation; the worker rechecks payment before simulated provider allocation. Existing `UNIQUE(order_id)` prevents a second job.
- However, the checked-in worker does not consume the payment outbox event, so no source evidence establishes automatic paid-order job creation. The provider-only job route has no first-party provider UI caller found in this audit. C10 also lacks an owner-scoped progress projection. These are not reported as working; both are mandatory MP04.7 blockers.

## F. Security

Chat/negotiation/offers/orders/payments controllers use authenticated customer principals and owner-scoped service queries. Formal negotiation locks the owned negotiation chat session. Provider review routes validate role and organization membership; provider decision was tightened to admin plus owner/admin membership. Global session auth and CSRF behavior were not modified.

Cross-customer IDOR, CSRF, provider cross-organization behavior and actual session enforcement were not exercised over HTTP. Unit tests alone are not a security certification.

## G. Tests and environment

| Command/check | Result | Evidence/limit |
|---|---|---|
| `npm run build --workspace @cloudpilot/web` | PASS after latest UI adapter changes | TypeScript and Vite build; existing large-chunk advisory remains. |
| `npm run test --workspace @cloudpilot/web` | PASS | 6 files, 37 tests passed, 0 failed, 0 skipped. Includes offer/order response-envelope and formal negotiation request mapping tests. |
| Targeted OffersService TypeScript compile + `node --test apps/api/test/unit/negotiation-offers.test.mjs` | PASS | 8 tests passed, 0 failed, 0 skipped; includes provider-staff decision rejection. Targeted compile emits only to ignored `apps/api/dist`. |
| `npm run build --workspace @cloudpilot/api` | BLOCKED | Existing missing installed `redis` module at `src/common/redis/redis.service.ts`; the compiler also reports the consequent implicit-any callback diagnostic. No new acquisition source diagnostics were reported. |
| `npm run docs:check` | PASS | 128 documented routes; schema and migration checks passed. |
| `git diff --check` | PASS | No whitespace errors. |
| PostgreSQL integration / HTTP / CSRF / browser / visual comparison | BLOCKED | Docker daemon unavailable; no proven disposable PostgreSQL, live API or browser environment. |

No integration, HTTP or browser test is represented as passed. No database connection, seed, migration, reset or business record mutation occurred.

## H. Frontend integrity

Frontend changes are limited to `CatalogPages.tsx` (C04 request context) and `NegotiationPages.tsx` (C05 formal negotiation, counter, response mapping, offer configuration display, preservation of C04 navigation state when creating a chat session, and actionability-gated confirmation), `portal.ts` (typed request/response adapters), a web `test` script, and focused API adapter tests. No CSS, theme, asset, animation, shared layout or route file changed. JSX behavior was added within existing page panels/components. Browser screenshots and responsive/light/dark comparisons remain blocked.

## I. Remaining defects and capability disposition

- **MP04-CG-04A:** C10 customer-safe provisioning projection — BLOCKED BY MP04.7.
- **MP04-CG-04B:** `provisioning.eligible` outbox consumer to durable job creation — SOURCE-VERIFIED GAP, MP04.7.
- Actual PostgreSQL negotiation→offer→order→invoice→payment→job/VM persistence and concurrency remain untested.
- Authenticated HTTP, CSRF, provider organization decision, customer/provider browser and visual checks remain pending.
- C04 route-state configuration context is not persisted before formal negotiation; refreshing at that point requires selecting configuration again.
- Full API build remains blocked until the lockfile-declared Redis dependency is restored in the local install.

## J. MP04.5 readiness

MP04.5 may proceed on independent VM Operations/Finance source work, but must preserve MP04.4 verification debt. MP04.4 itself remains PARTIAL until MP04.7 closes both provisioning capability gaps and MP04.9/MP04.10 runs real integrated evidence.

## K. Git delivery

Pending final diff review and delivery on `Ayan`. The user-provided untracked `supporting-documents/planning/CUSTOMER-PORTAL-ROADMAP.md` remains untouched and must not be staged. No PR will be created or merged automatically.
