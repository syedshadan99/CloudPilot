# MP04.7 New Endpoint Contracts

These contracts reflect the routes implemented in source. OpenAPI and the endpoint inventory were regenerated from the repository contract script. Runtime HTTP verification remains pending.

## `GET /api/v1/orders/{orderId}/provisioning`

- **Controller:** `OrdersController`
- **Authentication:** active customer session; customer role required.
- **Input:** `orderId` UUID path parameter, validated by `ParseUUIDPipe`.
- **Ownership:** service first resolves `orders.id = orderId AND customer_id = principal.userId`; another user's or unknown order returns the same not-found response.
- **Response:** `{ orderId, provisioning: null | { status, createdAt, updatedAt, startedAt, completedAt, retryAvailable }, attempts: [{ attemptNumber, stageReached, startedAt, completedAt, errorCode }] }`.
- **Data source:** `orders`, `provisioning_jobs`, `job_attempts`.
- **Redaction:** raw job error, provider output, host, IP, credentials and internal diagnostics are omitted. Attempt failures map to `PROVISIONING_ATTEMPT_FAILED`.
- **Transactions:** read-only projection; each query is ownership scoped by the verified order. No state is synthesized when there is no job.
- **Idempotency:** GET is naturally repeatable; no mutation occurs.
- **Errors:** 400 malformed UUID; 401 unauthenticated; 403/role guard according to global policy; 404 unknown or unowned order.
- **Frontend caller:** C10 order provisioning page via `portalApi.orderProvisioning`.
- **Tests:** unit owner binding/redaction and frontend contract tests added; PostgreSQL/HTTP/browser tests pending.

## `GET /api/v1/users/me/activity?page={page}&pageSize={pageSize}`

- **Controller:** `UsersController`.
- **Authentication:** active customer session; customer role required.
- **Input:** optional query DTO; `page` is a positive integer, default 1; `pageSize` is a bounded positive integer (maximum 100; default 25).
- **Ownership:** user ID comes only from the authenticated principal. SQL scopes audit events to owned orders/offers/invoices/payments or actor identity, and VM lifecycle events to owned VMs.
- **Response:** `{ data: [{ id, category, label, entityType, entityId, createdAt }], pagination: { page, pageSize, total } }`.
- **Data source:** actual `audit_logs` schema (`actor_id`, `action`, `entity_type`, `entity_id`, `created_at`) and `vm_state_events` joined to owned VMs.
- **Redaction:** only allowlisted actions receive public labels. Raw old/new JSON, IP, request ID, provider-private fields and internal diagnostics are not selected or returned.
- **Transactions:** read-only count and page queries; deterministic `created_at DESC, id DESC` order.
- **Idempotency:** GET is naturally repeatable.
- **Errors:** 400 invalid query; 401 unauthenticated; 403/role guard according to global policy.
- **Frontend caller:** C25 activity page via `portalApi.activity`.
- **Tests:** frontend contract tests added. Real schema, isolation, pagination and browser checks pending.

## Worker-internal capability: `provisioning.eligible`

This is not a public HTTP endpoint. The existing worker claims committed outbox events with PostgreSQL row locks and `SKIP LOCKED`, revalidates authoritative paid invoice/payment/order and committed capacity state, inserts or retrieves the unique provisioning job by order, and publishes the outbox record in the same transaction. Errors remain retryable. Worker process execution and PostgreSQL concurrency are not yet certified in this environment.

## Worker-internal capability: pending VM stop completion

This is not a public HTTP endpoint. The existing worker claims `STOPPING` VM rows with `FOR UPDATE SKIP LOCKED`, changes state to `STOPPED`, and records a system lifecycle event atomically. It does not release capacity. Billing cutoff policy was not changed. PostgreSQL runtime verification remains pending.
