# MP01 Customer Portal Endpoint Ledger

All paths are relative to `/api/v1` and use the existing server-managed cookie session. Read-only requests use `credentials: include`; writes send `X-CSRF-Token` from the `cloudpilot_csrf` cookie. The client never trusts caller-supplied user, role or ownership fields as authority.

| Screen(s) | Method and path | Request / query | Response used by portal | Mutation / scope |
|---|---|---|---|---|
| C01, C22 | GET `/auth/me` | none | account identity/status/role/profile | authenticated session |
| C22 | GET `/users/me` | none | account plus customer profile | authenticated own account |
| C22 | PATCH `/users/me` | `UpdateProfileDto`: fullName, companyName, workloadType, billingEmail, preferredCurrency, timezone | updated account | CSRF; backend owns identity |
| C02 | GET `/onboarding` | none | currentStep, status, responses, timestamps | customer role |
| C02 | PATCH `/onboarding` | currentStep plus workloadType/durationDays/billingCycle/technicalLevel/preferredCurrency/skip | saved progress | CSRF; one-step server transition |
| C02 | POST `/onboarding/complete` | none | completed progress | CSRF; customer role |
| C01, C11 | GET `/vms` | existing `customerId` query is informational; authenticated user scopes result | VM array | customer ownership enforced by service |
| C12 | GET `/vms/{id}` | existing customerId query | `{vm, events}` | customer ownership enforced |
| C11/C12 | POST `/vms/{id}/start|stop|restart|terminate` | `{customerId}` body required by current DTO shape | updated VM | CSRF; server checks owner/state |
| C03 | GET `/vm-templates` | page, pageSize, availability, OS/resource filters | `{data, pagination}` | customer-visible active catalog |
| C04 | GET `/vm-templates/{id}` | none | template and optional pricing snapshot | customer-visible template |
| C04 | POST `/pricing/quotes` | verified `QuoteDto` | server quote | CSRF; deterministic backend pricing |
| C05 | GET `/chat/sessions` | optional customerId | session array | customer-owned session |
| C05 | POST `/chat/sessions` | current DTO requires `{customerId, title?}`; UI supplies the authenticated account ID and optional title | created session | CSRF; backend remains authority for ownership |
| C05 | GET `/chat/sessions/{id}` | none | session/messages/requirements | customer-owned session |
| C05 | POST `/chat/sessions/{id}/messages` | `{content}` | user/assistant messages and requirements | CSRF; no frontend streaming/fake output |
| C05 | GET/PUT `/chat/sessions/{id}/requirements` | verified requirements fields | requirements | PUT CSRF; session-owned |
| C06–C08 | GET `/offers` | page, pageSize, status, chatSessionId | `{data, pagination}` | customer-owned offers |
| C07 | GET `/offers/{id}` + `/events` | offer ID | offer/events | customer-owned offer |
| C06/C07 | POST `/offers/{id}/decline` | optional `{reason}` plus idempotency key | updated offer | CSRF; customer-owned, server state machine |
| C08 | POST `/offers/{id}/confirm` | idempotency key, empty body | `{order, invoice}` | CSRF; explicit acceptance only |
| C09 | GET `/orders` | page, pageSize | `{data, pagination}` | customer-owned orders |
| C09 | GET `/orders/{id}` + `/events` | order ID | order/events | customer-owned order |
| C15/C16 | GET `/billing/summary`, `/billing/charges`, `/billing/usage`, `/invoices` | supported page/date/status/vm filters | authoritative billing data | customer-owned financial records; preserve currency groups |
| C17 | GET `/invoices/{id}` + `/invoices/{id}/payments` | invoice ID | invoice/items/payment history | customer-owned invoice |
| C17 | POST `/payments/simulated` | `{invoiceId, amount, currency}` + idempotency key | payment result | CSRF; simulated only |
| C14 | GET `/vms/{id}/usage`, `/vms/{id}/events` | customerId, limit | usage/event arrays | customer-owned VM |
| C18/C19 | POST `/vms/{id}/upgrade-requests`, GET `/vms/{id}/upgrade-requests`, GET `/upgrade-requests/{id}`, POST `/upgrade-requests/{id}/confirm` | current backend DTOs | upgrade request/status | CSRF for writes; live ownership smoke required |
| C20 | GET `/notifications`, `/notifications/unread-count` | current backend requires userId | notification array/count | legacy actor query; UI discloses scope limitation |
| C20 | PATCH `/notifications/{id}/read`, `/notifications/read-all` | current backend requires userId body | updated/read result | CSRF; no cross-user cache |
| C21 | GET/POST `/support/tickets`, GET `/support/tickets/{id}`, POST `/support/tickets/{id}/messages` | current actorId/role DTOs | ticket(s)/messages | legacy contract; UI sends authenticated account ID only |
| C23 | POST `/auth/logout-all` | empty body | revoked session result | CSRF; clears local auth state |
| C24/C25 | none | — | unavailable capability / owned-event composition | no fabricated account delete or unrestricted audit access |

## Contract gaps intentionally not invented

- No customer-readable provisioning job endpoint was found; C10 may show order/payment state and a truthful unavailable notice.
- No console command or terminal endpoint exists; C13 is read-only event output only.
- No account deactivation/deletion, password-change or session/device list endpoint exists.
- No invoice PDF/download endpoint exists.
- No order cancellation or VM rename endpoint exists.
