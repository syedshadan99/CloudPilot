# MP04.1 — Personalized Setup stabilization

## A. Initial condition

Branch baseline: Ayan, starting commit 1dcfa45 (MP04.0 audit commit). Source had a type-only UpdateOnboardingDto import on the PATCH parameter. The compiled controller emitted design:paramtypes [Object, Function], so ValidationPipe did not receive the DTO class as the request-body metatype. Strict whitelist validation remains enabled in apps/api/src/main.ts.

OnboardingRepository read updated_at through node-postgres as a JavaScript Date and used equality against the original TIMESTAMPTZ column. PostgreSQL timestamps can contain microseconds while Date retains milliseconds. This creates a source-supported false-conflict path when stored microseconds are not zero. No PostgreSQL runtime reproduction was possible.

Owner-reported errors: unknown currentStep/workloadType validation errors and “Onboarding changed concurrently; reload and retry”. They were not re-run over HTTP in this environment.

## B. Root-cause analysis

### Confirmed from source/compiled output

- Runtime DTO metadata was erased by the type-only import. Before targeted transpilation, compiled metadata was [Object, Function]. The updated controller metadata test now verifies the second parameter is UpdateOnboardingDto.
- The old conditional UPDATE compared a PostgreSQL TIMESTAMPTZ with a Date-converted value and could lose sub-millisecond precision.
- The old service read state outside a transaction, so state validation, answer merging and update were not protected as one row-locked operation.

### Concurrency strategy now implemented

- PATCH enters DatabaseService.transaction and selects the onboarding row FOR UPDATE on the same PoolClient used for update.
- Server returns additive concurrencyToken: exact UTC timestamp text with six fractional digits plus a digest of persisted step/status/responses. No schema change is needed.
- Current C02 sends the token on forward/back navigation. A stale token conflicts unless the merged request is already exactly persisted, which makes identical retries idempotent.
- Locked state is read before progression checks and response merge, preventing distinct-field writes from using an old snapshot.
- Legacy callers may omit the token. They can continue first-time answer saves and forward progress; without a token, backward movement and replacement of an existing answer are rejected with 409. This preserves the request shape while requiring current state for potentially destructive edits.
- Completion already used a row lock. It continues to check required answers and is idempotent; it now returns the concurrency token too.
- Repeated completion returns the completed record. Update after completion is rejected.

This strategy has unit-level evidence only. Actual PostgreSQL lock scheduling, timestamp formatting and concurrent HTTP behavior remain unverified.

## C. Changes made

| File | Change | Preserved |
|---|---|---|
| apps/api/src/modules/onboarding/onboarding.controller.ts | Runtime value import for UpdateOnboardingDto | Global validation, session principal and customer role |
| apps/api/src/modules/onboarding/dto/onboarding.dto.ts | Optional bounded expectedConcurrencyToken field | Existing allowed fields/enums/ranges and unknown-property rejection |
| apps/api/src/modules/onboarding/onboarding.repository.ts | Exact token projection; row-locked single-connection update; token conflict/idempotent retry behavior; token in completion return | Existing table, response JSON shape, DB transaction abstraction |
| apps/api/src/modules/onboarding/onboarding.service.ts | Progression/merge checks execute using the locked persisted row; guards stale no-token edits | Existing steps, answer keys and completion requirements |
| apps/api/test/unit/onboarding.test.mjs | Runtime metadata, DTO positive/negative, bounds, locking call path, stale conflict, retry and service rules | Existing test architecture |
| apps/web/src/lib/api/portal.ts | Add response concurrencyToken to type | Existing API request method and endpoint |
| apps/web/src/features/customer-portal/pages/SetupPage.tsx | Send token and refetch persisted state on 409 | Markup, classes, layout, colors, animation and navigation routes |
| docs/api/authentication.md | Document optional token and legacy policy | Existing contract policy |
| docs/api/openapi.yaml | Document token and concrete onboarding response | API paths and security contracts |

No migration, seed, infrastructure, theme, CSS, asset, or unrelated screen changed.

## D. Database safety

No disposable database was available. Docker Compose could not connect to the Docker daemon, and no verified isolated local PostgreSQL target was found. No DB-backed integration/E2E test was run and no owner database was queried or modified. Existing migration files were unchanged. Unit repository tests use a transaction-client fake and do not prove PostgreSQL locking or persistence.

## E. Test evidence

| Command/check | Result |
|---|---|
| Focused onboarding unit test, node --test apps/api/test/unit/onboarding.test.mjs | PASS: 11 passed, 0 failed, 0 skipped. Tests ran against the current changed onboarding TS sources transpiled into ignored dist with TypeScript transpileModule because full API build is blocked; this does not provide a full project typecheck. |
| Targeted strict API TypeScript check for onboarding controller/service/repository/DTO and imports | PASS, exit 0 |
| npm run build --workspace @cloudpilot/api | FAIL/BLOCKED by existing missing installed dependency redis: TS2307 in common/redis/redis.service.ts plus an associated implicit-any error. No onboarding type errors were reported in this project-wide run. |
| npm run build --workspace @cloudpilot/web | PASS. Vite emitted an existing large-chunk advisory (>500 kB); build completed. |
| npm run docs:check | PASS: 128 implemented/documented operations, 44 migration tables, 12 migrations. |
| npm run test:unit | NOT RUN because it begins with the blocked full API workspace build. |
| npm run test:database | BLOCKED: no isolated PostgreSQL target. |
| npm run test:e2e / browser flow | BLOCKED: no API/database/browser environment. |
| HTTP/CSRF/ownership live tests | BLOCKED: no running API or disposable session fixture. |

The focused unit tests validate DTO constraints and same-client transaction wiring, not real PostgreSQL row locking. No passing mock is represented as DB evidence.

## F. Concurrency evidence and limits

Source and unit behavior:
- PostgreSQL precision no longer round-trips through Date for equality. The token uses a six-digit timestamp string and state digest.
- Concurrent writes serialize on SELECT ... FOR UPDATE. If a second request presents an older token, a changed result conflicts; identical persisted result is returned idempotently.
- Distinct fields are merged from the locked latest JSONB row. With stale token, a changed merged result conflicts rather than overwriting.
- Current UI refreshes GET state after 409, replaces local answers with persisted values and shows the original conflict.
- No-token legacy requests cannot rewind or replace existing answers; initial saves and forward progression remain accepted.
- Completion and update serialize on the same row lock; completion remains idempotent and later edits are rejected.

Not proven: concurrent PostgreSQL scheduling, lock waits, transaction rollback under server failure, real precision values, two browser tabs, or persistence after refresh. These are database/browser blockers.

## G. Frontend integrity

Only SetupPage.tsx changed among protected frontend files. The edit changes request token handling and 409 state refresh only. Protected CSS, theme, assets, animation sources, layout markup/class names and unrelated routes are unchanged. The web production build passed. Browser screenshots and light/dark responsive comparison were not available, so visual preservation is source-diff verified, not browser certified.

## H. Remaining risks

- Real PostgreSQL transaction and precision behavior is not tested.
- No live HTTP authentication/CSRF or persistence test.
- C02 browser journey and responsive/light-dark screenshots are not tested.
- Full API build remains blocked until the declared redis dependency is available in node_modules.
- Existing legacy clients without concurrencyToken retain safe first-save/forward behavior but receive 409 for backwards navigation or changed saved answers; they must reload and use the returned token.
- The token is an opaque concurrency marker, not an authorization credential. Ownership remains session-derived in the controller.

## I. Final acceptance decision

**PARTIAL — implementation completed, verification incomplete.**

DTO metadata and strict validation unit checks pass; source uses a locked transaction and token-based stale checks. The mandatory PostgreSQL integration and actual browser E2E evidence are absent, and the complete API build is blocked by missing redis dependency. Do not mark MP04.1 fully complete.

## MP04.2 readiness

Catalog/Configuration work may begin as a separate phase, but MP04.1 remains PARTIAL until a disposable PostgreSQL environment and browser/API E2E evidence verify persistence and concurrency. No schema change is needed for this implementation.
