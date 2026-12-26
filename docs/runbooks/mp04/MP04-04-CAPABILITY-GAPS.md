# MP04.4 Capability Gaps — Customer Acquisition

These gaps are verified from the `Ayan` source at the MP04.4 audit baseline. No live API or PostgreSQL environment was available. They remain mandatory blockers for final acquisition certification and are assigned to MP04.7 as directed by the governing roadmap.

## MP04-CG-04A — Customer provisioning projection

- **Affected screen:** C10 Provisioning Progress.
- **Missing operation:** Customer-safe persisted provisioning progress by owned order.
- **Closest existing route:** `GET /api/v1/provisioning/orders/:orderId`, restricted by `ProvisioningController` to `provider_admin` and `provider_staff` and provider organization membership.
- **Why it cannot serve C10:** It is provider-only and its service verifies provider organization membership. Customer access must not be added to this route by weakening its role boundary. `OperationsPages.tsx` currently tells customers that progress is unavailable.
- **Proposed contract for MP04.7:** `GET /api/v1/orders/:orderId/provisioning` under the existing customer-only order controller or a dedicated customer controller. Require an active customer session and resolve the order with both `id = :orderId` and `customer_id = principal.userId`. Return `404` without disclosing another customer's order or job.
- **Safe response proposal:** `{ orderId, provisioning: null | { status, createdAt, updatedAt, startedAt, completedAt, retryAvailable }, attempts: [{ attemptNumber, stageReached, startedAt, completedAt, errorCode }] }`. `errorCode` must be a customer-safe category, never raw provider errors, IP/host data, credentials or stack traces. Expose persisted status only; do not synthesize percent complete or stages.
- **Database source:** `orders`, `provisioning_jobs`, and `job_attempts`; use existing foreign keys and persisted timestamps. A missing job should be distinguishable from a job that is queued. Do not expose uncommitted capacity or internal provider metadata.
- **Frontend integration:** C10 loads this projection using its order ID, refreshes from server state and shows existing loading/error/empty patterns. No frontend timer advances status. Resource access remains gated by the existing ready-VM/customer VM contract.
- **Tests required:** owner sees own queued/active/ready/failed/cancelled job and ordered attempts; customer A cannot view customer B's order/job; unauthenticated and provider role behavior; missing job; safe error redaction; refresh returns the same persisted state; no fake progress.
- **Target phase/dependencies:** MP04.7, then retest from MP04.9/MP04.10 with a disposable paid order and actual worker execution.
- **Status:** BLOCKED BY MP04.7 — CUSTOMER PROVISIONING PROJECTION.

## MP04-CG-04B — Payment eligibility outbox is not consumed into a provisioning job

- **Affected screens/workflow:** C17 simulated payment → provisioning job → C10.
- **Missing operation:** A worker handler that consumes the persisted `provisioning.eligible` outbox event and creates the unique provisioning job, or an equivalent documented provider operation with a working first-party caller.
- **Existing sources:** `PaymentsService.submit()` inserts a deduplicated `provisioning.eligible` row into `outbox_events` in the verified-payment transaction. `JobPollerService.tick()` calls only `ProvisioningService.processNextBatch()`, which polls `provisioning_jobs` with status `QUEUED`. `ProvisioningController.createJob()` is provider-only. No source consumer for `provisioning.eligible` or provider web caller for `POST /api/v1/provisioning/jobs` was found.
- **Impact:** Payment verification can persist the paid order and outbox event, but the inspected worker does not turn that event into a job. A job may be created by an authorized provider HTTP call, but no first-party provider UI trigger was found. Therefore payment-to-provisioning continuity is not established by source.
- **Proposed correction for MP04.7:** Extend the existing PostgreSQL worker/outbox path; do not add another queue or service. Claim eligible events using a transaction and `FOR UPDATE SKIP LOCKED`, revalidate payment/order/capacity eligibility, create or retrieve the unique `provisioning_jobs.order_id` row, advance order state, and mark the event published atomically. Failures must remain retryable and duplicate event delivery must not create another job or VM. Preserve the provider-only administrative route if provider operators need a manual recovery action.
- **Database source:** Existing `outbox_events`, `orders`, `invoices`, `payment_records`, `capacity_reservations`, `provisioning_jobs`, `job_attempts`, and VM tables. No schema migration is proposed.
- **Security and invariants:** Only backend-verified payment may create a job; worker derives IDs from the persisted event and order; one job per order; capacity reservation remains committed; no VM is accessible until ready.
- **Tests required:** real disposable PostgreSQL tests for event claim, same-transaction job creation, rollback/retry, duplicate delivery, concurrent workers, unpaid order rejection, capacity/payment checks, worker restart, simulated provider retry and exactly one VM. Authenticated HTTP tests for provider manual route. Browser test confirms customer sees only truthful persisted state through MP04-CG-04A.
- **Target phase/dependencies:** MP04.7; depends on existing worker and outbox design. MP04.9/MP04.10 must close with real PostgreSQL and worker evidence.
- **Status:** SOURCE-VERIFIED GAP — PAYMENT EVENT HAS NO CONSUMER.

## Phase disposition

MP04.4 remains PARTIAL while MP04-CG-04A and MP04-CG-04B are open. Neither gap is marked fixed by the customer UI adapter changes in this phase.
