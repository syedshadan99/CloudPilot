# MP04.10 Final C01–C25 Screen Audit Matrix

Branch reviewed: `Ayan` at `526b71c` plus the uncommitted MP04.10 C25 navigation correction. This matrix distinguishes frontend contract tests from rendered interaction tests and live runtime evidence.

| ID | Route / screen component | API / source boundary reviewed | Automated evidence | Source audit result | Remaining runtime / component evidence |
|---|---|---|---|---|---|
| C01 | `/app` — `OverviewPage` | session profile, onboarding, orders, VMs, invoices, unread count | screen contract and transport tests | Session-scoped API requests; metrics sourced from backend results | Rendered dashboard, auth, loading/error, account isolation, live DB |
| C02 | `/app/setup` — `SetupPage` | onboarding GET/PATCH/complete | contract test for concurrency token; API unit coverage | Token is passed through request path | Rendered step/validation/retry; stale-write HTTP/DB |
| C03 | `/app/catalog` — `CatalogPage` | paged VM templates | catalog helper and request contract tests | OS family maps to supported exact values; optional query values omitted | Rendered filters/pagination, browser theme/viewport, live catalog |
| C04 | `/app/catalog/:templateId`, `/app/catalog/custom` — `TemplateDetailPage` | template detail and quote | quote payload contract tests | Template/custom payload paths separated; no blank optional IDs | Rendered validation/quote, capacity and price persistence |
| C05 | `/app/negotiation[/:sessionId]` — `NegotiationPage` | chat, requirements, formal negotiation/counter | acquisition and screen API contract tests | Chat and formal negotiation are distinct; server overwrites create-session customer ID from principal | Rendered chat/ownership/retry, authenticated negotiation HTTP |
| C06 | `/app/offers` — `OffersPage` | paged offers | nested pricing adapter tests | Backend pricing/status shape normalized | Rendered list/filter/empty/error; persisted offer |
| C07 | `/app/offers/:offerId` — `OfferDetailPage` | offer detail/events/decline | pricing and event-envelope contract tests | Event envelope validated; eligibility remains backend-controlled | Rendered actions/expiry/error; owner/non-owner HTTP |
| C08 | `/app/offers/:offerId/confirm` — `OfferDetailPage` confirmation | offer confirmation | stable idempotency-key contract tests | Retry key remains stable for one logical confirmation | Rendered retry/navigation; PostgreSQL atomic order/invoice and HTTP |
| C09 | `/app/orders[/:orderId]` — `OrdersPage` | list/detail/events | order/invoice normalization and event-envelope tests | Order detail envelope mapped | Rendered detail/refresh; persisted immutable snapshot |
| C10 | `/app/orders/:orderId/provisioning` — `ProvisioningPage` | customer-owned provisioning projection | contract tests plus rendered null-job test | Null job shown as absent; no UI-generated progress | Authenticated cross-customer HTTP, real worker/job state |
| C11 | `/app/vms` — `VmsPage` inventory | owned VM list | VM request contract and API unit coverage | No caller customer scope used for authorization | Rendered inventory/empty/error; PostgreSQL owner isolation |
| C12 | `/app/vms/:vmId` — VM detail in `VmsPage` | detail and lifecycle actions | lifecycle request contract; API unit coverage | Server state is reloaded after action; eligibility based on returned state | Rendered transition/conflict; worker and concurrent PostgreSQL tests |
| C13 | `/app/vms/:vmId/console` — read-only VM detail | owned VM and event list | read-only contract sentinel | No command execution endpoint or UI action | Rendered unauthorized/empty state; live owner check |
| C14 | `/app/usage`, `/app/vms/:vmId/usage` — `UsagePage` | owned VM list and bounded usage samples | request contract plus rendered selection test | Selector navigates to selected VM and loads its samples; bounded recent samples are distinguished from billing totals | Stale-response race in browser, multi-VM data and live ownership |
| C15 | `/app/billing` — `BillingPage` | summary, charges | currency grouping contract test | No cross-currency aggregate is created | Rendered balances, negative/error state, invoice reconciliation |
| C16 | `/app/invoices` — `InvoicesPage` | paged/filterable invoices | status query contract test | Supported status filter sent | Rendered filters/detail navigation; live invoice states |
| C17 | `/app/invoices/:invoiceId` — invoice detail/payment | invoice, payment history, simulated payment | payment amount/key transport contract tests | Same attempt can reuse idempotency key; backend remains financial authority | Rendered payment/retry; concurrent PostgreSQL allocation/reconciliation |
| C18 | `/app/vms/:vmId/change` — `ChangePage` | upgrade requests/create | identity-free payload contract test | Pricing remains fail-closed; no fixed rate quote in UI source | Owner commercial pricing/proration/effective-date decision; runtime HTTP |
| C19 | `/app/changes/:requestId` — `ChangeStatusPage` | request detail/confirm contract | request contract tests | UI states confirmation unavailable without provider-authoritative terms | Approved resize policy and race-safe execution tests |
| C20 | `/app/notifications` — `NotificationsPage` | session-scoped list/count/read | notification transport/controller unit tests | No caller recipient ID; trusted producer coverage remains partial | Rendered read state; event producers and PostgreSQL persistence |
| C21 | `/app/support`, `/app/support/new`, `/app/support/:ticketId` — support pages | list/create/detail/reply/status | request identity-payload sentinel; API unit tests | Caller actor/sender identity omitted; backend principal binding in source | Rendered forms/replies, customer/provider HTTP and PostgreSQL |
| C22 | `/app/profile` — `ProfilePage` | `/users/me` read/update | profile path contract; API unit tests | Session-bound profile endpoint and server response application | Rendered validation/context refresh and live persistence |
| C23 | `/app/security` — `SecurityPage` | logout and logout-all | logout-all CSRF contract; API unit tests | Existing controls are truthful; no fabricated device/password capability | Rendered logout/multi-tab/expiry and authenticated HTTP |
| C24 | `/app/security/deactivate` — `DeactivatePage` | no deactivation endpoint | rendered unavailable-state/navigation test | Truthfully unavailable; no destructive operation fabricated | Product policy decision; visual/live navigation |
| C25 | `/app/activity` — `ActivityPage` | customer-safe paginated activity projection | contract tests plus rendered payment-link test | Customer-safe projection used; payment link corrected to existing invoices route | Rendered full event/error/pagination; authenticated DB scope and redaction |

## Evidence totals

- 25/25 screens have source-derived API contract representation from MP04.8.
- 4/25 screens have rendered component behavior tests in the current suite: C10, C14, C24, C25. These cover C14 selection, C10 no-job truthfulness, C24 unavailable navigation and C25 payment navigation.
- 0/25 screens have authenticated live browser acceptance in this phase.
- Every screen remains PARTIAL for customer workflow certification until the listed runtime work is executed. Contract tests do not prove backend persistence or authorization.
