# MP04.11 — C04 and C21 Browser Failure Repair

## A. Executive summary

**Status: PARTIAL — source defects repaired and automated checks pass; authenticated owner-browser verification remains pending.** The C04 template route now validates the path identifier before issuing the UUID-only detail request, and explicitly avoids treating the custom route as a template. C21 support SQL no longer references a nonexistent column, provider resolution notes use the existing private-message model, and the create-ticket form now submits on button activation.

No migration, seed, ticket creation, payment, provisioning, worker, or other database mutation was run against the development database `cloudpilot`.

## B. Actual browser failures

The owner reported these messages from manual browser testing:

| Issue | Reported screen/result | Runtime capture |
|---|---|---|
| CP-LIVE-001 | C04 showed `Validation failed (uuid is expected)` | No authenticated browser session or DevTools capture was available in this repair session. The exact submitted path value was not observed. |
| CP-LIVE-002 | C21 showed the generic temporary-unavailable state | No authenticated browser session or DevTools capture was available. The exact browser HTTP status/body was not captured. |

The API container was rebuilt from the current worktree and health-checked. This confirms runtime availability, not the owner's original authenticated requests.

## C. C04 root cause and correction

The customer template detail endpoint uses `ParseUUIDPipe`. Before this change, `TemplateDetailPage` called `portalApi.template(templateId)` whenever the route parameter was merely present. A malformed dynamic path therefore reached the UUID-only endpoint and produced the reported validation message.

The router declares `/app/catalog/custom` separately, and React Router gives the static route precedence. Source inspection did not establish that `custom` was the owner's actual failing parameter. The verified defect was the absence of UUID validation for dynamic template IDs.

`catalog-contract.ts` now exports `isTemplateId`. `TemplateDetailPage` handles the custom route separately and rejects malformed/missing dynamic IDs before making an API request. Catalog selection still navigates using the server-returned template ID. No fallback template or price is fabricated.

## D. C21 root cause and correction

The actual `support_tickets` migration has no `resolution_notes` column. The repository selected and updated `t.resolution_notes`, which makes the list/detail query fail against the approved schema. A non-mutating query against the running development database confirmed the column is absent; `EXPLAIN` of the pre-fix query returned `column t.resolution_notes does not exist`.

The repository now projects the latest internal support message as `resolution_notes`, using the existing `support_messages.visibility = 'internal'` model. Provider notes are inserted as internal messages in the same repository transaction as status changes. Customer message retrieval continues to use the customer-visible projection.

Separately, the create-ticket form's shared `Button` defaulted to `type="button"`, so clicking Submit did not submit the form. The button now explicitly uses `type="submit"`.

## E. Fixes and files changed

- `apps/web/src/features/customer-portal/pages/catalog-contract.ts` — UUID contract helper.
- `apps/web/src/features/customer-portal/pages/CatalogPages.tsx` — custom-route and malformed-ID guards.
- `apps/web/src/features/customer-portal/pages/catalog-contract.test.ts` — identifier regression cases.
- `apps/web/src/test/customer-components.test.tsx` — C03→C04, custom/malformed route, C21 empty list and ticket submission behavior tests.
- `apps/web/src/features/customer-portal/pages/AccountPages.tsx` — submit button type.
- `apps/api/src/modules/support/support.repository.ts` — schema-compatible private resolution-note projection and persistence.
- `apps/api/test/unit/notifications-support-audit.test.js` — repository regression tests.
- `docs/api/openapi.yaml` — support request contracts now match session-derived identity and DTO fields.

Existing modifications to `apps/web/package.json`, `package-lock.json`, and the untracked user roadmap were preserved and are not part of this repair.

## F. Regression tests and builds

- `npm run test --workspace @cloudpilot/web` — **79 passed, 0 failed** (10 files).
- `npm run build --workspace @cloudpilot/web` — passed. Vite emitted its existing large-chunk advisory.
- `npm run test:unit` — **54 passed, 0 failed**; this script also rebuilt the API.
- `node --test apps/api/test/unit/notifications-support-audit.test.js` — **14 passed, 0 failed**.
- `npm run docs:check` — passed: 126 implemented routes and 126 documented operations.
- `npm run build --workspace @cloudpilot/api` — passed.

Frontend tests cover C04 selection with a contract-valid UUID, the custom route, malformed dynamic paths, C21 empty-state behavior, and form submission/navigation. API unit tests cover support SQL projection and private-note persistence. These tests do not prove authenticated browser or PostgreSQL transaction behavior.

## G. Database compatibility and safety

The running database was the existing development database named `cloudpilot`. Only non-mutating schema inspection and `EXPLAIN` were used. No migration, seed, or data-changing workflow ran. The corrected repository query was also checked with a read-only `EXPLAIN` against that database and parsed successfully. No schema change is required.

## H. Security

The repair does not relax UUID validation or support authorization. Customer identity remains session-derived. Internal resolution notes remain represented as internal support messages and are not included by the existing customer-visible message query. OpenAPI support DTOs were corrected to remove caller-supplied identity fields.

Authenticated customer/provider isolation, CSRF, and persisted write behavior still require staging verification.

## I. Docker and browser status

The API service was rebuilt and recreated without dependencies; the database container was not recreated. Observed checks:

- Frontend `http://localhost:5173/` — HTTP 200.
- API `/health` — HTTP 200, `{"status":"ok"}`.
- API `/health/db` — HTTP 200, database reachable.
- PostgreSQL container was reported healthy.

No signed-in browser session was available to exercise the two owner-reported flows, and no ticket was created in `cloudpilot`. Therefore the C04 and C21 live browser acceptance gates remain pending.

## J. Remaining limitations

1. The precise C04 URL and invalid parameter from the owner's browser were not captured; the source-level malformed-ID defect is repaired and covered.
2. The precise C21 browser HTTP response was not captured. The schema mismatch was independently reproduced with a read-only database query.
3. Authenticated browser checks, real ticket persistence, provider membership, and customer cross-account isolation remain unverified.

## K. Git and owner retest

Expected working branch: `Ayan`. Do not stage or alter the user roadmap or pre-existing package manifest/lockfile modifications as part of this repair.

Owner retest steps:

1. Sign in and open **Catalog**. Select a listed template and confirm C04 loads the selected template details. Also open **Custom Configuration** and confirm it does not request a template UUID.
2. On C04, change a supported resource value and request a quote; confirm displayed pricing comes from the API. Do not treat a blocked/unavailable quote as success.
3. Open **Support**. Confirm the list loads or displays the legitimate empty state.
4. If a safe staging account/database is available, create a ticket there and confirm navigation to the returned ticket. Do not create a test ticket in the valuable `cloudpilot` database solely for this check.
5. For provider workflows, verify internal notes remain hidden from the customer account.
