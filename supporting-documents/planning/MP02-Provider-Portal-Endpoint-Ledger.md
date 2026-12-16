# MP02 Provider Portal Endpoint Ledger

All paths are relative to `/api/v1`. Provider reads and mutations use the existing server-managed cookie session and CSRF mechanism. `organizationId` is a scope selector, never proof of authorization; the backend membership checks remain authoritative.

| Screen | Method and path | Request / response used | Authorization and mutation notes | Status |
|---|---|---|---|---|
| P01 | GET `/provider/dashboard` | `organizationId`, optional UTC `from/to`, pagination DTO; metrics, grouped financials, recent activity | provider role + organization membership; no mutation | available |
| P01 | GET `/provider/analytics/overview`, `/revenue`, `/deals`, `/discounts`, `/vms`, `/billing` | `ProviderReportQueryDto`; record-backed aggregates | provider role + membership; grouped currencies | available |
| P01/P23 | GET `/provider/activity` | provider report query; paginated audit-derived activity | provider role + membership | available |
| P02 | GET `/provider/customers` | organizationId, page/pageSize, customer/date filters; paginated customer summaries | provider role + membership | available |
| P03 | GET `/provider/customers/{id}` | organizationId; customer, deals, orders, VMs | provider role + membership and SQL organization scope | available |
| P04 | GET `/provider/vm-templates` | organizationId, page/pageSize; provider templates | provider role + membership | available |
| P04 | GET `/provider/capacity-pools`, `/provider/capacity-pools/{id}/availability` | organizationId and capacity query | provider role + membership | available |
| P04 | POST `/provider/vm-templates/{id}/activate|deactivate|retire` | organizationId query; no client state authority | CSRF; backend controls lifecycle and role grants | available |
| P05 | POST `/provider/vm-templates` | `CreateVmTemplateDto` including organizationId and resource fields | CSRF; current backend permits provider_admin/provider_staff; server validates ranges | available |
| P06 | GET/PATCH `/provider/vm-templates/{id}` | organizationId query; `UpdateVmTemplateDto` for PATCH | CSRF on PATCH; provider ownership and historical rules server-side | available |
| P07 | GET `/provider/pricing/history`, `/pricing/versions`, `/pricing/versions/{id}` | organizationId, page/pageSize/includeRules; version/rule snapshots | provider role + membership; historical reads | available |
| P07 | POST/PATCH `/pricing/versions`, lifecycle and rules routes | exact pricing DTOs; decimal strings | CSRF; provider_admin-only mutations per controller; no accepted snapshot rewrite | available |
| P08 | GET/POST/PATCH `/provider/negotiation-policies`, `/{id}`, `/evaluate` | policy DTOs/evaluation DTO | CSRF for writes; create/update/activate/deactivate admin-only | available |
| P09 | GET `/provider/deals`, `/provider/offers/pending-review` | provider query or ProviderOfferQueryDto; paginated deal rows | provider role + membership; pending queue is server state | available |
| P10 | GET `/provider/deals/{id}` | organizationId; public deal plus scoped evidence/transcript/rules | provider role + membership; no customer cache reuse | available |
| P11 | POST `/provider/offers/{id}/approve|reject` | reason required and idempotency key | CSRF; provider role; server offer transition | available |
| P11 | POST `/provider/deals/{id}/override` | discountPercent, reason, organizationId, idempotency key | CSRF; provider_admin + organization owner/admin; revised offer and customer confirmation required | available |
| P12 | GET `/provider/orders` | provider query; paginated provider order/invoice/payment/job summary | provider role + membership | available |
| P12 | GET `/provisioning/orders/{orderId}`, `/provisioning/jobs/{id}` | order/job identifier | provider role; use only with provider-owned order context | available |
| P12 | POST `/provisioning/jobs` | `{orderId}` | CSRF; only use if explicit retry/create behavior is confirmed | available, mutation gated |
| P13 | GET `/provider/vms`, `/provider/analytics/vms` | provider query; VM rows/state distribution | provider role + membership | available |
| P14 | provider VM detail | no dedicated `/provider/vms/{id}` route confirmed | render list summary or blocked detail; never fall back to customer-only VM detail | blocked/partial |
| P15 | GET `/provider/analytics/billing`, `/provider/invoices` | provider query; grouped financial facts and provider allocations | provider role + membership; no mixed currencies | available |
| P16 | GET `/provider/invoices` | provider query; provider-attributed invoice allocations | provider role + membership; provider detail/download route not confirmed | list available |
| P17 | GET `/provider/analytics/revenue`, `/billing`, `/deals`, `/discounts` | provider query; grouped trends/conversion/discount data | provider role + membership; no invented series | available |
| P18 | GET `/provider/analytics/vms`, `/provider/capacity-pools`, `/{id}/availability` | provider query/capacity DTO | provider role + membership; samples only when persisted | available |
| P19 | GET/POST/PATCH `/support/tickets` and ticket subroutes | legacy actorId/role and support DTOs | legacy provider role parameter; no provider-specific controller guard; UI labels limitation | partial |
| P20 | GET `/audit/logs`, `/audit/logs/entity/{entityType}/{entityId}` | actorId, role=PROVIDER, filters/limit | legacy service can list provider audit records; organization filter absent | partial/limitation |
| P21 | GET/PATCH `/users/me`, GET `/auth/me`, POST `/auth/logout-all` | profile DTO and session action | authenticated user; CSRF for writes; provider settings endpoint absent | available/partial |
| P22 | none confirmed | no member list/detail API | capability-unavailable state; do not infer team from audit/customer records | blocked |
| P23 | GET/PATCH `/notifications`, `/notifications/unread-count`, read routes | legacy userId query/body | notification ownership enforced by user ID; provider audience relies on persisted records | partial |

## Cross-cutting rules

- Monetary values remain decimal strings and are rendered per currency group.
- Mutation errors are displayed without automatic retry; successful mutations refetch authoritative state.
- Missing detail endpoints produce an explicit capability notice.
- No provider page calls customer-only order, VM or invoice detail endpoints.
- No API keys, credentials, internal prompts or sensitive metadata are rendered.
