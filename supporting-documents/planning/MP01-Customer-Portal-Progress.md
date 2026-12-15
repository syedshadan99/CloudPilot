# MP01 Customer Portal Progress

This tracker is the durable handoff for MP01 C01-C25. It records implementation evidence separately from live-contract verification. Reference images are design guidance only; runtime values come from CloudPilot APIs.

## Discovery baseline

- Existing F03/F03.1 authentication and public experience were preserved.
- No Git mutations were authorized for MP01; work remains in the working tree on `Ayan`.
- Canonical customer route: `/app`; `/dashboard` remains a protected compatibility alias.
- Theme files were inspected and remain byte-for-byte unchanged:
  - `apps/web/src/theme/app_colors.css` - `66053F0A0AD07E28AB704893A9DC1304D677CEE82CDC8C51B8EC5378B3E6B40D`
  - `apps/web/src/theme/app_sizes.css` - `9987B60DC294AA7A5DBBC71903D9F2A211981B301AFE4954A472F00E483DE5DB`
  - `apps/web/src/theme/app_theme.css` - `4DCF512EB5420B67EEDF39E80AEE555865E803DD0CB34EFA12DCF31E367650D3`
- Existing backend contracts win over proposed MP01 names. Customer APIs use cookie sessions and ownership checks where implemented; legacy notification/support/upgrade actor fields are disclosed in the endpoint ledger.
- No backend, migration, worker or seed changes were made.

## Screen tracker

| ID | Batch | Route(s) | Status | Live contract evidence / blocker |
|---|---|---|---|---|
| C01 | C-A | `/app` | implemented / unverified | Real independent reads, partial data retention, empty/error states, shell links and theme/motion foundation. No dedicated dashboard endpoint. |
| C02 | C-A | `/app/setup` | implemented / unverified | Onboarding GET/PATCH/complete with one-step persistence, resume, validation and truthful no-order notice. |
| C03 | C-B | `/app/catalog` | implemented / unverified | Real VM template list with server filters, search, availability and empty/error states. |
| C04 | C-B | `/app/catalog/:templateId`, `/app/catalog/custom` | implemented / unverified | Real template detail, quote request and chat requirements handoff; no local pricing. |
| C05 | C-C | `/app/negotiation`, `/app/negotiation/:sessionId` | implemented / unverified | Persisted chat uses the authenticated account ID required by the current DTO, server messages and no fabricated streaming. |
| C06 | C-C | `/app/offers` | implemented / unverified | Customer offer list/filter/detail links and server status badges. |
| C07 | C-C | `/app/offers/:offerId` | implemented / unverified | Offer detail/events/decline path with explicit review state. |
| C08 | C-C | `/app/offers/:offerId/confirm` | implemented / unverified | Confirm returns order/invoice and routes to those records; payment/provisioning remain separate. |
| C09 | C-D | `/app/orders`, `/app/orders/:orderId` | implemented / unverified | Order list/detail/events and historical snapshot presentation. |
| C10 | C-D | `/app/orders/:orderId/provisioning` | blocked (customer provisioning route absent) | Existing provisioning controller is provider-role only; no customer read route was found. |
| C11 | C-E | `/app/vms` | implemented / unverified | VM list/status counts and owned lifecycle actions; no customer-created VM endpoint. |
| C12 | C-E | `/app/vms/:vmId` | implemented / unverified | VM detail/events/actions and server-state refresh. |
| C13 | C-E | `/app/vms/:vmId/console` | blocked (console command endpoint absent) | Read-only event view can be presented without claiming a console. |
| C14 | C-E | `/app/usage`, `/app/vms/:vmId/usage` | implemented / unverified | Usage/events and billing reads; no fabricated chart series. |
| C15 | C-F | `/app/billing` | implemented / unverified | Billing summary/charges display with actual currency-grouped totals. |
| C16 | C-F | `/app/invoices` | implemented / unverified | Invoice list/status filter and paginated backend request. |
| C17 | C-F | `/app/invoices/:invoiceId` | implemented / unverified | Invoice detail, returned line items, payment history and simulated payment form. |
| C18 | C-G | `/app/vms/:vmId/change` | implemented / unverified | Upgrade request form uses backend DTO; customerId is session-derived in UI but backend contract requires it. |
| C19 | C-G | `/app/changes/:requestId` | implemented / unverified | Upgrade detail/status timeline; live ownership behavior requires isolated API smoke. |
| C20 | C-H | `/app/notifications` | implemented / unverified | Notifications/read actions use current legacy actor-id contract and no cross-user cache. |
| C21 | C-H | `/app/support`, `/app/support/new`, `/app/support/:ticketId` | implemented / unverified | Ticket list/create/detail/reply uses current legacy actor/role contract. |
| C22 | C-H | `/app/profile` | implemented / unverified | GET/PATCH users/me and UpdateProfileDto; AuthProvider refresh after save. |
| C23 | C-H | `/app/security` | implemented / unverified | Logout-all; password-change/session-list endpoints absent and disclosed. |
| C24 | C-H | `/app/security/deactivate` | blocked (account deactivation endpoint absent) | Safe capability notice and support path only. |
| C25 | C-H | `/app/activity` | implemented / unverified | Composes only owned offers/orders/VM records; no unrestricted audit fetch. |

## Batch evidence

| Batch | Scope | Implementation | Verification |
|---|---|---|---|
| C-A | Shell, C01-C02 | implemented / unverified | Web build passes. Live browser/API smoke pending. |
| C-B | Catalog, C03-C04 | implemented / unverified | Web build passes. Live quote smoke pending. |
| C-C | Negotiation/offers, C05-C08 | implemented / unverified | Web build passes. Live customer session/offer smoke pending. |
| C-D | Orders/provisioning, C09-C10 | implemented / unverified | C09 implemented; C10 blocked by missing customer provisioning read endpoint. |
| C-E | VMs/usage, C11-C14 | implemented / unverified | C13 blocked by missing console endpoint; VM/usage browser smoke pending. |
| C-F | Billing/invoices, C15-C17 | implemented / unverified | Web build passes; live finance reconciliation pending. |
| C-G | Scaling, C18-C19 | implemented / unverified | Backend DTO/ownership smoke pending. |
| C-H | Account/help, C20-C25 | implemented / unverified | C24 blocked by missing account deactivation endpoint; legacy support/notification actor contract documented. |

## Verification log

- Required discovery: complete.
- Visual references: batch boards and representative light/dark/mobile individual screens inspected; runtime never embeds reference images.
- Theme hashes: pass; all three hashes match the discovery baseline.
- Web build: pass - `npm run build --workspace @cloudpilot/web`; Vite reports a non-blocking large-chunk warning for the existing splash/application bundles.
- Frontend auth/splash tests: pass - 3 files, 19 tests, 0 failed, 0 skipped.
- Backend unit tests: pass - 37 tests, 0 failed, 0 skipped.
- CP-09 documentation checks: pass - docs checker reports 128 implemented/documented routes, 44 migration tables and 12 migrations; documentation tests 2/2 pass.
- Database integration tests: blocked by local environment - 17 tests failed before assertions with `SASL: SCRAM-SERVER-FIRST-MESSAGE: client password must be a string`; no database reset or data mutation was performed.
- HTTP E2E: environment-gated - 3 tests skipped because CP05/CP06/CP08 E2E base URLs were not configured for a running disposable API/database.
- Live API smoke: blocked by the same database environment limitation.
- Accessibility/browser screenshots: not run; no browser automation capability was available in this execution.

## Completion handoff

All supported C01-C25 portal screens and batch artifacts are implemented in the working tree. C10, C13 and C24 remain visibly blocked by missing backend capabilities rather than fabricated UI behavior. Before live acceptance, configure disposable PostgreSQL credentials and the CP05/CP06/CP08 E2E base URLs, then run authenticated browser/API smoke checks for the customer flows.
