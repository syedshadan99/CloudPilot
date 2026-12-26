# MP04.3 — Customer Support and Authorization Stabilization

**Decision: PARTIAL — source corrections are implemented; API runtime, PostgreSQL, HTTP security and browser acceptance are blocked by the current environment.**

## A. Executive summary

C21 source defects were identified in both the request and persistence contracts. The old controller/service trusted caller-supplied IDs and role strings, provider list requests could request global ticket access by supplying `role=PROVIDER`, ticket writes used priority/status values incompatible with database checks, and message SQL addressed a table/columns absent from the migration. The customer UI also sent IDs and roles in request data.

The controller now takes identity and role only from `@CurrentUser`, and declares explicit route role policies. DTOs no longer accept identity/role fields. The repository maps API values to the existing database values and back, uses `support_messages`, and locks a ticket row while checking access and writing a reply/status. Customer order references are optional and verified against ownership before persistence. Provider access is based on the ticket's existing order/invoice/VM relationship and active organization membership, or explicit assignment to the provider. No migration was added.

These are source findings and implementation evidence. The owner's reported Submit Ticket failure was not captured over HTTP in this environment, and no PostgreSQL row or browser workflow was verified.

## B. Root-cause analysis

### Source-confirmed causes

1. `CreateTicketDto` accepted a caller-controlled `customerId`, and `SupportController.createTicket` passed it directly to `SupportService.createTicket`.
2. Ticket creation wrote uppercase `OPEN` and `MEDIUM` to columns whose migration checks allow lowercase `open` and `normal`. Thus even valid-looking form input could violate database checks. `MEDIUM` is mapped to persisted `normal`; other priorities map to their lowercase values.
3. The repository inserted and queried `support_ticket_messages(sender_id, sender_role, message)`, but migration `0004_cloudpilot_foundation.sql` defines `support_messages(author_id, visibility, body)`. The prior reply path therefore did not match the checked-in schema.
4. Database statuses include `waiting_customer`; the API enum is `WAITING_ON_CUSTOMER`. All API/database statuses are now mapped explicitly.
5. Controller methods trusted `actorId`, `role`, `senderId`, `senderRole`, `actorRole`, and `providerId`. The global AuthGuard authenticated a session but did not make those request values trustworthy. The class had no explicit role metadata, and the service treated a supplied `PROVIDER` role as authority, including unrestricted `listAll`.
6. Provider assignment did not verify provider membership or assignee eligibility.

### Runtime evidence not available

The precise HTTP status and first observed failure location for the owner's original submission are unknown: no live API/database was available. The SQL/schema and constraint mismatches are verified from source; their runtime error status is not asserted here.

### Sanitized source-trace diagnosis

| Stage | Finding |
|---|---|
| Request | `POST /api/v1/support/tickets`; frontend previously sent `{ customerId, subject, description, priority: "MEDIUM" }`. Actual customer text/account identifiers are not recorded here. |
| Validation | Previous DTO accepted caller-supplied customer ID and unbounded string lengths; strict unknown-field protection alone did not bind that ID to the session. |
| Service/repository | Service passed the DTO customer ID; repository inserted uppercase status `OPEN` and priority `MEDIUM`. |
| PostgreSQL | Migration permits only lowercase status values and priority values including `normal`, not `MEDIUM`. The message table/column mismatch is separately verified for replies. |
| Runtime response | **Not captured.** No HTTP status/body can be reported as observed. |
| Classification | Confirmed request/security contract defect and schema/SQL mismatch; the exact user-visible submission error remains a runtime hypothesis. |
| Correction | Derive customer ID from session, validate bounded DTO, map API enums to DB constraints, and insert through schema-defined columns. |

## C. Security findings and correction

- Session authentication remains supplied by the existing global AuthGuard; protected mutations still pass the existing CSRF guard.
- Every controller operation now receives `AuthenticatedPrincipal`. Create is customer-only; provider assignment is provider-admin-only; other operations require one of the declared customer/provider session roles.
- Customer create/list/detail/reply/status operations use `user.userId`. Non-owner ticket detail returns a not-found response without ticket data.
- DTO identity fields were removed. Under the existing strict global validation pipe, legacy `customerId`, `actorId`, `role`, `senderId`, `senderRole`, `actorRole`, and `providerId` fields are rejected as non-whitelisted.
- Customer threads receive only `visibility='customer'` messages. Replies from either side are recorded as customer-visible messages, with author ID taken from the session.
- Provider staff see and mutate only tickets assigned to their principal. Provider administrators see tickets linked through existing order/invoice/VM relations where they have an active organization membership; they can assign a linked ticket only to an active provider member of that same organization and only with owner/admin membership.
- Unlinked general support tickets have no provider organization relationship in the existing schema and remain customer-only. This prevents global queue leakage. The form can optionally attach an owned order; the server verifies `orders.customer_id` before saving. No assumed or fabricated organization scope is used.

## D. Code and contract changes

- `apps/api/src/modules/support/support.controller.ts` — uses `CurrentUser`, `ParseUUIDPipe`, explicit `@Roles`, and DTOs without caller-supplied identities.
- `apps/api/src/modules/support/dto/support-ticket.dto.ts` — adds bounded, trimmed, non-whitespace input checks; status/priority enums; optional related-order UUID; removes identity/role DTO fields; adds a validated query DTO.
- `apps/api/src/modules/support/support.service.ts` — passes principal to repository operations and returns stable camelCase public response objects.
- `apps/api/src/modules/support/support.repository.ts` — aligns SQL with `support_tickets` and `support_messages`; maps priority/status; enforces owner/organization/assignment access; uses ticket-row locks for thread, reply, status and assignment changes; keeps reply and automatic customer-reply status transition in one transaction.
- `apps/web/src/lib/api/portal.ts` — removes identity query/body arguments and provides message/status payloads without sender/actor identity.
- `apps/web/src/features/customer-portal/pages/AccountPages.tsx` — removes submitted customer/sender IDs, adds an optional owned-order context selector, keeps pending submission disabled, displays returned ticket fields and supports customer close.
- `apps/web/src/features/provider-portal/api/provider.ts` — adds principal-bound support list/detail/reply/status/assignment callers.
- `apps/web/src/features/provider-portal/pages/GovernancePages.tsx` — replaces the pending placeholder with scoped queue/detail, public reply, status controls and provider-admin self-assignment using existing provider components/styles.
- `apps/api/test/unit/notifications-support-audit.test.js` — replaces prior tests that expected caller-supplied identity and global provider access with principal-bound service and DTO validation tests.
- `docs/api/openapi.yaml`, `docs/api/endpoint-inventory.md` — endpoint inventory regenerated from controller decorators; the OpenAPI support operations, parameters, request schemas and response schemas were corrected to match the current controller/DTO contract.
- `docs/runbooks/mp04/MP04-03-SUPPORT-AUTHORIZATION-STABILIZATION.md` and `docs/runbooks/mp04/MP04-PENDING-VERIFICATION-REGISTER.md` — evidence and cumulative remaining test debt.

No other domain module, migration, schema file, optional infrastructure or pricing/commerce behavior was changed.

## E. API contract changes

**Create (old):** `{ customerId, subject, description, priority }`.

**Create (new):** `{ subject, description, priority?, relatedOrderId? }`; customer ID is derived from the session. A supplied related order must belong to that customer.

**Reply (old):** `{ senderId, senderRole, message }`.

**Reply (new):** `{ message }`; sender ID and role are session-derived.

**Status (old):** `{ actorId, actorRole, status, resolutionNotes? }`.

**Status (new):** `{ status, resolutionNotes? }`; customer may only close their own ticket, while provider transitions require the provider scope described above.

**Assignment (old):** `{ providerId, assignedTo }`.

**Assignment (new):** `{ assignedTo }`; authenticated provider-admin role, linked provider organization, admin membership and active provider assignee membership are checked server-side.

Ticket and message responses now serialize to `id`, `subject`, `description`, `priority`, `status`, `createdAt`, `updatedAt`, and `messages` with `senderId`, `senderRole`, `message`, `visibility`, and `createdAt`. Customer ticket responses omit provider assignment and resolution notes. API statuses stay uppercase and map to the existing lowercase DB values.

## F. Customer workflow status

- Create, list, detail, reply, close and response mapping have source-level corrections.
- Optional order association is checked by `orders.id` and `orders.customer_id` before insert.
- Reply insertion and `WAITING_ON_CUSTOMER` → `IN_PROGRESS` transition are atomic under a row lock; closed-ticket replies fail.
- Detail reads lock the ticket while checking access and reading messages; customer message reads filter internal notes.
- No customer workflow was run through a live browser/API or proven persisted in PostgreSQL.

## G. Provider workflow status

- Provider admin list/detail/reply/status visibility is scoped to linked-ticket organizations where the admin has active owner/admin membership.
- Provider staff list/detail/reply/status access requires both an active organization relationship through the ticket's order/invoice/VM and assignment to that principal. A legacy assignment alone is not trusted as authorization.
- Provider assignment requires an order/invoice/VM-linked provider organization, active provider-admin membership with owner/admin organization role, and an active provider assignee in the same organization.
- Unlinked general tickets are not exposed to providers. The customer can link an owned order when creating a case; organization mapping is then derived from the existing order and checked by the backend.
- The provider page now has source-level list/detail controls. No provider session/browser test was available.

## H. PostgreSQL evidence and safety

The checked-in migration defines `support_tickets` with status values `open`, `in_progress`, `waiting_customer`, `resolved`, `closed`; priority values `low`, `normal`, `high`, `urgent`; optional related order/VM/invoice IDs; and `support_messages` with `author_id`, `visibility`, and `body`. The implementation now targets that shape. Ticket row locks keep access/state checks and message/status writes on the same transaction connection. Assignment joins to existing organization membership and active provider user records.

No database connection, migration, seed, reset, or data mutation was run. Docker is unavailable and there is no verified disposable PostgreSQL. Actual SQL execution, constraints, persistence, concurrency, and provider joins remain unverified.

## I. Security regression evidence

Focused tests for strict DTO rejection of forged identity/role fields and blank/oversized content, plus service tests showing principal-bound repository calls, were executed successfully. The test file passed 12/12 tests after compiling the affected support modules into the ignored build output. These are unit-level/mocked checks; cross-customer, CSRF, provider-membership, data-leakage and concurrent HTTP tests remain blocked. No claim of complete authorization certification is made.

## J. Frontend protection

No CSS, theme, font, asset, animation, shared layout or route file changed. `AccountPages.tsx` changed its request payload and adds one optional related-order select using existing `cp-field` styling; it also adds the close action to the existing status row. `GovernancePages.tsx` changes the existing placeholder to functional support markup using existing provider components and class names; no stylesheet changed. These are functional JSX changes and need browser review at the final certification gate. `AppRouter.tsx` route ordering remains unchanged (`/app/support/new` precedes `/app/support/:ticketId`).

## K. Test results

| Check | Result | Notes |
|---|---|---|
| `npm run build --workspace @cloudpilot/web` | PASS | TypeScript and Vite production build passed after the C21 changes. Vite retained its large-chunk advisory. |
| Targeted support TypeScript check | PASS | `npx tsc --noEmit --target ES2022 --module NodeNext --moduleResolution NodeNext --types node --experimentalDecorators --emitDecoratorMetadata --verbatimModuleSyntax --strict --skipLibCheck apps/api/src/modules/support/support.controller.ts apps/api/src/modules/support/support.service.ts apps/api/src/modules/support/support.repository.ts apps/api/src/modules/support/dto/support-ticket.dto.ts` passed. |
| `node --check apps/api/test/unit/notifications-support-audit.test.js` | PASS | Test file syntax check. |
| Targeted compile + `node --test apps/api/test/unit/notifications-support-audit.test.js` | PASS | 12 tests passed, 0 failed, 0 skipped; affected support modules were compiled to ignored `apps/api/dist` first. Unit mocks do not prove PostgreSQL or HTTP behavior. |
| `npm run build --workspace @cloudpilot/api` | BLOCKED | Full build reports only the existing missing `redis` package resolution and its resulting implicit-`any` diagnostic in `src/common/redis/redis.service.ts`; targeted support sources compile cleanly. |
| `node --test apps/api/test/unit/notifications-support-audit.test.js` | BLOCKED | Depends on rebuilt `apps/api/dist`; full API build is blocked. |
| `npm run docs:check` | PASS | 128 routes and OpenAPI/inventory consistency passed after regeneration. |
| PostgreSQL integration / authenticated HTTP / CSRF / browser | Blocked | No isolated database or running API/browser environment. |

No test is described as passing until its command has actually completed.

## L. Remaining risks and blockers

1. Restore the lockfile-pinned existing `redis` package in the development environment, then run the full API build and broader regression suite.
2. Run PostgreSQL integration tests on a disposable isolated DB to validate SQL syntax, enum mapping, transaction/locking and FK behavior.
3. Run authenticated HTTP tests for customer A/B isolation, forged identity/role fields, CSRF, provider membership and assignment scope.
4. Run browser tests for create → persisted detail → list → reply → close, and the provider scoped queue/reply/assignment/status flow.
5. Existing schema has no direct provider organization ID on a general support ticket. Only tickets linked to an order, invoice or VM can be organization-routed without a migration. Unlinked tickets intentionally remain customer-only; broader routing requires a separately approved schema/product decision.
6. Assignment has no assignee-list endpoint. Backend validates any submitted assignee against the linked organization; the current UI offers safe self-assignment only.

## M. MP04.4 readiness

MP04.4 can proceed independently. C21 source changes are isolated, but customer/provider support behavior and the full MP04 program are not runtime-certified. Keep this phase PARTIAL until blocked checks pass.

## N. Git delivery

Branch is `Ayan`. The source/report changes are intended for a focused commit and push to `origin/Ayan` after final diff review. No PR is created or merged automatically.
