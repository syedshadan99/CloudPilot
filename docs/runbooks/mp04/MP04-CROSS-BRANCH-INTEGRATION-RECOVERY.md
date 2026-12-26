# Customer and Provider Portal Cross-Branch Integration Recovery

## Outcome

**READY FOR OWNER REVIEW — local integration worktree only.** The fetched `origin/main` Provider Portal changes are merged with Ayan's customer stabilization in branch `integration/ayan-provider-sync`. All Git conflicts are resolved and source-level builds, unit tests, contract checks, and docs checks pass. The merge is intentionally not pushed or merged into Ayan. Live staging/browser and database integration remain pending.

## Baseline and protection

- Refreshed remote refs with `git fetch origin`.
- `origin/Ayan` and local `Ayan`: `b8b154483d7347ac175eb30a0ef7caeeb8635b0d`.
- `origin/main`: `72f1c5815ee71ff5c77a59f0a8d0c867a9271c87`.
- Merge base: `c751213829efd44052b17d9c1929a8f06030d307`.
- Divergence after fetch: Ayan is 14 commits ahead and 2 behind main.
- Original `CloudPilot` directory was already in an in-progress merge with 14 unmerged paths and staged provider work. It was left untouched. The integration worktree was created at `C:\Users\DELL\Desktop\CloudPilot-integration` from `b8b1544` on branch `integration/ayan-provider-sync`.
- No database connection, migration, seed, payment, provisioning, or data mutation was run.

## Conflicts and resolution

The merge reported these 14 conflicted paths:

1. `apps/api/src/modules/audit/audit.controller.ts` — kept Ayan's deletion of the generic audit controller. Its caller-trusted actor/query scope was unsafe. Provider governance uses the separate organization-scoped `/provider/activity` route; the customer uses `/users/me/activity`.
2. `apps/api/src/modules/identity/repositories/identity.repository.ts` — combined Ayan's customer activity projection with main's active provider organization-membership lookup.
3. `apps/api/src/modules/identity/services/identity.service.ts` — retained Ayan's session/account protections and customer activity, adding main's sanitized provider organization projection to current-account/profile responses.
4. `apps/api/src/modules/notifications/notifications.controller.ts` — kept session-derived list/count/read operations. Did not restore main's provider POST accepting an arbitrary `userId` recipient. Provider inbox/read remains account-scoped; trusted domain delivery remains backend-owned.
5. `apps/api/src/modules/support/support.controller.ts` — retained the principal-bound controller. Both customer and provider routes are present; actor identity comes from the session.
6. `apps/api/src/modules/support/support.repository.ts` — retained Ayan's customer ownership and provider organization/assignment checks, schema-correct queries, transactional state/message writes, customer/internal visibility, and internal-note projection from `support_messages` rather than nonexistent `support_tickets.resolution_notes`.
7. `apps/api/src/modules/support/support.service.ts` — retained principal-bound customer/provider operations and safe customer/provider response projections.
8. `apps/api/src/modules/upgrades/upgrades.controller.ts` — retained session-derived identity, customer-only read/confirm, and provider-admin approval/rejection guards.
9. `apps/api/src/modules/upgrades/upgrades.service.ts` — retained organization authorization and the explicit fail-closed pricing policy. No provider rate, proration, or resize rule was invented.
10. `apps/web/src/features/provider-portal/ProviderShell.tsx` — kept Shadan's Redux-backed Provider Portal shell and navigation.
11. `apps/web/src/features/provider-portal/pages/GovernancePages.tsx` — kept Shadan's provider governance/support/audit UI. Its audit view calls the provider-scoped activity endpoint.
12. `docs/api/endpoint-inventory.md` — regenerated from resolved controller source.
13. `docs/api/openapi.yaml` — regenerated from resolved controller source and reconciled with session-bound support DTOs.
14. `scripts/docs-contract.mjs` — retained main's provider-aware checker.

## Integrated changes and security boundaries

- Provider Redux store is mounted around the existing application; customer routes and their existing state/API remain in `App` and were not replaced.
- Provider account projection exposes active organization membership summaries; customer account data remains customer-profile scoped.
- Support provider reads/actions are authorized using provider role plus actual organization membership/assignment in backend code. Provider frontend helpers no longer submit actor/role/provider IDs as authority or send arbitrary organization scope to customer support endpoints.
- Provider upgrade callers no longer send provider actor IDs as authority. The service continues to fail closed because commercial snapshot/proration policy is not approved.
- Notifications remain session-scoped. No public recipient-selecting create route was restored.
- OpenAPI and endpoint inventory report the actual 130 registered/documented operations.
- Added/retained development-only `@testing-library/react`, `@testing-library/user-event`, and `jsdom` dependencies required by existing component tests; `npm ci` reproduced the dependency tree with zero reported vulnerabilities.

## Checks

- `npm ci` — passed after merged package reconciliation; 274 packages audited, 0 vulnerabilities.
- `npm run build --workspace @cloudpilot/api` — passed.
- `npm run build --workspace @cloudpilot/web` — passed; Vite emitted the existing large-chunk advisory.
- `npm run test --workspace @cloudpilot/web` — **82 passed, 0 failed** across 10 files.
- `npm run test:unit` — **55 passed, 0 failed**.
- `node --test apps/api/test/unit/notifications-support-audit.test.js` — **14 passed, 0 failed**.
- `npm run docs:check` — passed: 130 implemented routes, 130 documented operations, 44 migration tables, 12 migrations.
- `git diff --check` — passed.
- No database integration/E2E suite was run because the available `cloudpilot` database is valuable and isolated mutation target identity was not verified. Provider browser testing remains pending.

## Known limitations and owner decisions

1. Provider resource upgrade pricing/resize remains unavailable until the owner approves provider pricing-version snapshot, proration/effective-date, recurring billing, downgrade/capacity, and reconciliation rules.
2. Provider-originated notification creation remains internal/trusted only; the unsafe user-selecting endpoint is intentionally absent.
3. Provider support tickets are derived from owned resources/orders and assigned staff. Standalone general support tickets without a provider relationship are not broadcast across organizations.
4. No cross-account, CSRF, live browser, or PostgreSQL concurrency certification was performed in this local code integration.
5. `npm run test:phase7` was not run because it includes database integration and E2E suites that could mutate the valuable database. Unit coverage for provider reporting did run as part of `test:unit`.

## Git state

The merge is resolved in `integration/ayan-provider-sync` under the separate worktree. It has not been committed or pushed yet. The original `Ayan` directory remains in its pre-existing in-progress merge state; do not use this report as authorization to alter it. No remote branch was changed.
