# MP04.0 handoff to MP04.1

## Verified immediate findings

1. CP-001 first 400 has a strong source cause: onboarding.controller.ts type-only imports the class used as body DTO while global whitelist validation is strict.
2. Stale update is produced by exact updated_at compare-and-swap in OnboardingRepository; correctness under precision and concurrency has not been tested.
3. UI and DTO declare matching field names, but request cadence, completion and stale-state behavior need contract tests.
4. No DB/browser runtime verification was possible. Do not call this defect fixed or claim onboarding works.

## Repair order for MP04.1

1. Capture safe request/response evidence using isolated dev or disposable QA environment, never owner DB.
2. Correct DTO runtime metadata with normal import, preserving strict validation.
3. Add regression test for unknown-field rejection and accepted declared fields.
4. Trace setup calls/responses through all steps. Serialize or safely handle overlapping writes; retain backend optimistic concurrency and clear 409 recovery.
5. Verify completion preconditions and idempotency; do not change required business fields.
6. Run unit and HTTP integration against disposable PostgreSQL; refresh and verify persisted state. Compare C02 visual baseline without CSS/layout/theme changes.
7. Reconcile OpenAPI/inventory only if the contract changes.

## Likely files for narrow phase

- apps/api/src/modules/onboarding/onboarding.controller.ts
- apps/api/src/modules/onboarding/onboarding.service.ts only if verified state issue requires correction
- apps/api/src/modules/onboarding/onboarding.repository.ts only with timestamp/concurrency evidence
- apps/api/test/unit/onboarding.test.mjs
- Isolated onboarding integration/E2E test in approved API test folder
- apps/web/src/features/customer-portal/pages/SetupPage.tsx only if request overlap/retry state is proven defective
- OpenAPI/inventory/schema docs only if contract actually changes

## Dependencies and blockers

- Docker daemon unavailable; no disposable PostgreSQL target identified.
- Confirm whether owner's running app differs from Ayan source; no runtime/image evidence was available.
- Existing untracked governing roadmap must remain untouched and unstaged.
- Support/notifications/upgrades security findings are separate; schedule MP04.3/7.
- CP-002 and CP-003 are source-confirmed payload mismatches and follow roadmap order after onboarding.
- Inspect DB test commands for target and mutation before execution.

## Next phase boundary

MP04.1 is safe as a bounded onboarding repair after a disposable non-owner test environment is proven for DB checks. Source-level DTO correction is narrowly scoped and does not require schema/UI redesign. Do not change schema, weaken validation, remove optimistic concurrency or change visual CSS. Without isolation, source/unit work may proceed while database acceptance remains BLOCKED.
