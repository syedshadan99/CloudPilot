# MP04.0 baseline report

## Evidence boundary

Audit branch: `Ayan` at `c751213` (same object as `origin/Ayan` and `origin/main` at inspection). Source and documents were inspected locally. No application code, Compose configuration, migration or database record was changed. Runtime HTTP, browser network, PostgreSQL metadata and Docker topology were not verified: Docker daemon is unavailable (`npipe` not found). Do not treat source-only findings as runtime reproduction.

The working tree initially contained one unrelated/untracked user-provided file, `supporting-documents/planning/CUSTOMER-PORTAL-ROADMAP.md`; it remains untouched and must not be included in an MP04 documentation commit unless separately authorized. Current audit documents are new files under this directory.

## Architecture and branch baseline

- Frontend: React 19, TypeScript, Vite 8, React Router 7, plain CSS tokens/themes, GSAP. Customer pages are grouped into seven page modules and protected by `CustomerProtected` in `apps/web/src/app/router/AppRouter.tsx`.
- Backend: NestJS 12 modular monolith, class-validator DTOs, PostgreSQL `pg` access through `DatabaseService`, versioned `/api/v1` routes, cookie sessions and CSRF. Global validation uses whitelist/forbid-non-whitelisted (see `apps/api/src/main.ts`).
- Database: twelve ordered migrations (`0001`-`0012`); source docs identify append-only commercial histories, ownership FKs, unique offer/order/payment constraints, idempotency and outbox records. No live DB inspection was possible.
- Base Compose defines `web`, `api`, `db`, with named `postgres-data`; the optional overlay defines NGINX, Redis and multiple API replicas. Docker was unavailable, so no running service or image provenance is known.
- Optional cache/Bloom are described as disabled by default in `docs/runbooks/optional-scale-cache-bloom.md`; source config and ADR 0010 limit Redis to catalog read acceleration and Bloom to shadow checks. Runtime flags were not inspected from a live process.

## Git evidence

- `Ayan`: `c751213`, `origin/Ayan`: `c751213`.
- `origin/main`: `c751213`; `git rev-list --left-right --count origin/main...Ayan` returned `0 0`.
- `origin/Shadan`: `289f925`, one commit ahead of `Ayan` (`git rev-list --left-right --count origin/Shadan...Ayan` returned `0 1`). Its tip is `feat: add optional catalog infrastructure` and contains the accepted optional infra files. `Ayan` already includes that commit through the merge at `c751213`; no merge is needed. Local branch `Shadan` does not exist. No branches were changed.
- There is no local evidence that a Docker image matches the working tree.

## Baseline observations

The UI has concrete routes for all listed screen IDs, but route presence is not workflow proof. Existing customer tests are absent: frontend package has build scripts and Vitest dependency but no test script; tests found under web are auth, splash and provider-focused. Backend tests concentrate on domains, not customer HTTP/session persistence for every screen.

Source-verified issues include:

1. `onboarding.controller.ts` imports `UpdateOnboardingDto` using `import type` while it is used as a runtime `@Body()` metatype. With the global whitelist pipe, reflected metatype may be unavailable and fields can be rejected as non-whitelisted. The DTO does declare `currentStep`/`workloadType`; the API contract itself has `billingCycle`, `technicalLevel`, etc. This is a strong source explanation for CP-001's first 400, not proof of the later concurrency symptom.
2. `SetupPage.tsx` persists `{workload, billing_cycle, technical_level, preferred_currency}` as response keys but submits `currentStep` and `workloadType` as top-level DTO fields on different actions. The DTO maps `workloadType` into `responses.workload`; each update reads a snapshot then uses exact `updated_at` compare-and-swap in `OnboardingRepository`. Concurrent edits can legitimately produce a 409; timestamp precision remains unverified.
3. `CatalogQueryDto` accepts `region`, `operatingSystem`, min resource fields, `storageType`, `availability`, `includeUnavailable`, `page`, and `pageSize`. It does not declare generic `os`, `search`, or `sort` fields. Exact frontend query keys must match this allowlist; see CP-002 row in defect register.
4. Quote `templateId` is optional but, when present, must be UUID; quote requires `billingCycle` and `rentalDurationDays`. Supported OS values come from `catalog.constants.ts`, not generic `linux/windows` labels. Empty query-string values can still reach validation depending on serialization.
5. Customer provisioning route is not present. `GET /provisioning/orders/:orderId` is in a controller restricted to provider roles, while customer screens can infer progress only from order/VM data; progress-stage detail may be unavailable.
6. Support and notification controllers accept client-supplied actor/user IDs and role-like values and do not bind those values to `CurrentUser` in the controller. Service checks are not equivalent to deriving identity from the authenticated principal. This is a security concern requiring immediate MP04 investigation; do not remove guards or weaken ownership.
7. Profile PATCH exists and binds user ID from session. Account deactivation and customer session listing/password-change routes are absent from the customer API contract. C24 explicitly shows unavailable capability.
8. `C14` selector's `onChange` is a no-op in `OperationsPages.tsx`; per-VM usage route loads a selected VM, but the general selector does not change the selected dataset. `/app/vms/:vmId/console` is rendered by `VmsPage` and supplies persisted event text only; no executable console API is exposed.
9. CP-06 invariant source/docs: offer acceptance, order, initial invoice, simulated payment verification and provisioning eligibility are separate gated transitions. Provider review may block offer acceptance. Do not interpret UI progress/empty results as proof of downstream functionality.

## API inventory cross-check

`docs/api/endpoint-inventory.md` says it is generated from controller decorators and cross-checked by `scripts/docs-check.mjs` against `docs/api/openapi.yaml`. This audit did not run the checker or builds. Customer helper paths are in `apps/web/src/lib/api/portal.ts`; notable helper/controller pairings requiring scrutiny include `/users/me` PATCH (exists), `/payments/simulated` (exists), upgrade endpoints (controller/service lack `CurrentUser` at controller boundary), support/notifications (identity binding concern), and provisioning customer access (missing). OpenAPI and endpoint inventory are static contracts, not authorization proof.

## Blockers and uncertainty

- Runtime reproductions CP-001..004 cannot be independently confirmed in this environment.
- Docker daemon unavailable; no topology, active flags, health, image age, or browser/backend traffic evidence.
- No safe disposable PostgreSQL target was identified; no DB command/test was run.
- No browser/E2E runner or frontend test script is configured in the web workspace.
- Full customer endpoint matrix, data/security baseline, integrity manifest, test plan and MP04.1 handoff are companion files in this directory.

## Audit status

Source inventory completed for C01-C25 and relevant controller modules. Runtime verification: NOT TESTED/BLOCKED. Customer functional certification: NOT CERTIFIED. No functional repair was made.
