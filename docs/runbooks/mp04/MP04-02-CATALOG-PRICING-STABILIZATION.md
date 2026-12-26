# MP04.2 — Catalog, VM Configuration and Pricing Stabilization

**Phase result: PARTIAL — frontend contract repairs and focused tests pass; backend, PostgreSQL and browser acceptance remain unverified.**

## A. Executive summary

Source inspection confirmed the reported request mismatches. C03 sent the UI family labels `linux` and `windows` as exact `operatingSystem` query values, but `CatalogQueryDto` accepts only the four exact operating system names in `catalog.constants.ts`. C03 also read only page 1, so a family filter could omit valid templates on later pages. C04 sent a spread of UI state containing an empty `templateId`, empty `region`, a generic OS value and no storage type, bandwidth or provider organization for custom pricing. The backend DTO and service require valid supported values and complete custom pricing context.

The frontend now fetches every page within the existing 100-page/100-item API window, applies Linux/Windows family and search filters over the complete returned set, and ignores stale list responses. It builds explicit template or custom quote DTOs. Custom quoting now selects a real, customer-visible provider configuration as the source of organization, region, storage type and bandwidth context. No frontend price is calculated.

No live API request was made, no PostgreSQL quote was verified, and no browser workflow was run. The API build is blocked because the installed workspace is missing the existing `redis` package. Docker is unavailable in this environment. The phase is not certified complete.

## B. Confirmed root causes

### Source-verified findings

- `CatalogPages.tsx` passed `operatingSystem=linux|windows` to `portalApi.templates`. `CatalogQueryDto` validates the value with `@IsIn(SUPPORTED_OPERATING_SYSTEMS)`, whose current values are `Ubuntu 24.04 LTS`, `Debian 12`, `Rocky Linux 9`, and `Windows Server 2022`. Generic family values therefore fail DTO validation.
- The catalog page requested only `(page=1, pageSize=100)` and filtered search locally. It could miss matches outside that page.
- Template cards already navigate using the `id` returned by the catalog. The detail route calls `GET /api/v1/vm-templates/:id`; `CustomerCatalogController` correctly retains `ParseUUIDPipe`. No evidence was found that the card constructs a slug or literal `undefined`. The UUID failure was not reproduced over HTTP, so malformed server/catalog data remains unverified.
- The quote form previously spread all state into the request. In custom mode it could send `templateId: ""`, `region: ""`, generic OS values and omit `storageType`, `bandwidthMbps`, and `organizationId`.
- `QuoteDto` validates optional UUIDs when present, exact supported OS and storage values, region syntax, billing cycle and rental duration. `PricingService.customConfiguration` requires CPU, RAM, storage, storage type, OS, bandwidth and region. `PricingRepository.loadQuoteContext` requires a resolvable organization, region, active effective pricing version and applicable provider context.
- Template quotes use the persisted template configuration in `PricingService.buildQuote`; resource values from the quote DTO do not override a template. The frontend now sends the template ID only when the chosen values still exactly match that template. Modified values use the custom-configuration contract and the selected public provider context.
- `PricingService` calculates exact server-side prices, checks enabled capacity pools and returns `nonBinding: true`. It creates no order, invoice, payment or VM in the quote method.

### Not verified at runtime

- Whether current local pricing data contains an active effective version, a matching template/custom rule, or capacity for any selected configuration.
- Whether actual customer requests reproduce each reported HTTP error.
- Whether cache behavior, catalog data or seeded identifiers contribute to the reported UUID failure.

## C. Request contract analysis

### Catalog list

**Before:** `GET /api/v1/vm-templates?page=1&pageSize=100&operatingSystem=linux|windows` (plus optional availability). The OS family parameter violated the backend's exact-value DTO.

**Now:** C03 requests each page with the valid optional availability filter and omits the generic OS family. It applies family mapping to returned authoritative OS names: Ubuntu, Debian and Rocky Linux map to Linux; Windows Server maps to Windows. Search and family filters run over the complete fetched set. Availability remains server-filtered and is also respected by the combined local result.

The current DTO allows `page` and `pageSize` through 100, so the client fetches at most 10,000 entries. It reports an explicit error rather than presenting an incomplete result if the first response indicates more pages than that API window.

### Template quote

When the form still matches the selected persisted template, the client sends only:

```json
{
  "templateId": "<catalog template UUID>",
  "billingCycle": "monthly",
  "rentalDurationDays": 30
}
```

The selected template ID is the authoritative catalog response ID. The detail endpoint's UUID validation remains unchanged.

### Custom quote

For custom values, the client sends explicit fields from the form and selected customer-visible provider context:

```json
{
  "organizationId": "<provider organization UUID from public catalog data>",
  "cpuCores": 4,
  "ramGb": 8,
  "storageGb": 100,
  "storageType": "ssd",
  "operatingSystem": "Ubuntu 24.04 LTS",
  "bandwidthMbps": 1000,
  "region": "us-east-1",
  "billingCycle": "monthly",
  "rentalDurationDays": 30
}
```

No template ID or empty optional fields are sent. Storage type, bandwidth, region and provider context come from the explicitly selected public provider configuration; they are not fabricated. A valid DTO can still receive a truthful conflict if the selected provider lacks effective pricing/rules or sufficient capacity.

## D. Source modifications

- `apps/web/src/features/customer-portal/pages/CatalogPages.tsx` — replaced unsupported family query values with full-result filtering; added request-sequence protection; corrected quote serialization; made custom pricing context explicit; exposed only exact supported OS values; retained server-returned amount/currency/availability presentation and existing route structure. No CSS, asset, theme or animation file changed.
- `apps/web/src/features/customer-portal/pages/catalog-contract.ts` — added pure helpers for family/search/availability filtering, pagination retrieval and explicit quote DTO construction.
- `apps/web/src/features/customer-portal/pages/catalog-contract.test.ts` — added five focused Vitest tests covering OS families, combined filters, pagination limits, exact template request and custom request omission/required context.
- `docs/runbooks/mp04/MP04-02-CATALOG-PRICING-STABILIZATION.md` — this evidence and handoff report.

No API controller, DTO, service, repository, database migration, infrastructure file or pricing calculation was modified. No negotiation engine change was made. C04 continues to transfer its selected exact OS, CPU, RAM, storage, duration and billing cycle to the existing chat requirements API; this was source-inspected but not runtime-verified.

## E. UI protection

The existing C03 card structure, CSS classes, art, shared theme, typography, animation hooks and route patterns remain. C04 reuses the existing `cp-field`, `cp-form-grid`, `cp-note` and `cp-detail-list` styling. A provider pricing-context select is a functional addition required because custom pricing needs a real provider organization/region context; no stylesheet or visual asset was changed. The existing numeric input maxima were corrected to the backend's DTO limits (CPU 256, RAM 4096 GB, storage 65536 GB). The web production build passed.

## F. Backend protection

Strict catalog, UUID, quote, OS, region, storage, numeric, billing and duration validation were not weakened. Authentication/role decorators, PostgreSQL authority, provider pricing rules, exact money arithmetic, capacity evaluation and quote nonbinding behavior were not changed. No price or provider context is hardcoded in application code.

## G. Database safety

No database connection or mutation was attempted. No migration or seed file was modified. Docker verification failed because the Docker daemon pipe is unavailable and Docker config access is denied in the Codex environment. No isolated PostgreSQL service could be established. Therefore pricing version/rule/capacity presence, SQL behavior and persisted data were not verified. No existing records were affected.

## H. Automated tests and builds

| Command | Result | Evidence |
|---|---|---|
| `npm run build --workspace @cloudpilot/web` | PASS | TypeScript check and Vite production build completed. Vite emitted its existing large-chunk advisory. |
| `npm exec --workspace @cloudpilot/web -- vitest run src/features/customer-portal/pages/catalog-contract.test.ts` | PASS | 1 test file, 5 tests passed. |
| `npm run build --workspace @cloudpilot/api` | BLOCKED/FAIL | TypeScript cannot resolve existing package `redis` in `src/common/redis/redis.service.ts`; also reports implicit `any` for `attempt` as a consequence of missing redis types. No API changes were made. |
| `npm run docs:check` | PASS | 128 implemented routes, 128 documented operations, 44 migration tables and 12 migrations checked. |
| PostgreSQL integration / endpoint tests | BLOCKED | No proven disposable PostgreSQL environment. No integration tests were run against the owner's default database. |
| Browser workflow | BLOCKED | Docker/API/browser environment unavailable; no live C03/C04 workflow was claimed. |

Vitest coverage here is contract-helper coverage, not React rendering or live endpoint coverage. No skipped test is counted as passed.

## I. Functional verification

- **Source-level repair:** Linux/Windows family values no longer reach the exact-value backend OS query validator.
- **Source-level repair:** complete pagination is requested within the endpoint's stated maximum; search/OS family filtering covers all fetched pages.
- **Source-level repair:** refresh uses current availability state, and prior asynchronous requests cannot overwrite a later request's state.
- **Source-level repair:** template detail navigation uses the backend ID already provided by the card; UUID validation remains in place. Invalid/deleted/ineligible IDs still depend on backend responses and were not exercised live.
- **Source-level repair:** exact template requests and complete custom quote requests are serialized distinctly. Custom requests omit empty optional fields and derive provider/region/storage/bandwidth from a selected catalog item.
- **Not established:** a successful real quote, availability result, quote currency/total against PostgreSQL, missing-rule/capacity errors, authentication, CSRF, deep-link browser behavior or negotiation session persistence.
- **Side effects:** source inspection confirms quote service has no order/invoice/payment/VM creation path. Runtime side-effect checks were blocked.

## J. Infrastructure compatibility

No Redis, Bloom, NGINX, Docker Compose or catalog backend behavior was changed. `docs:check` passed. Base/scaled topology, Redis-offline fallback, Bloom shadow mode, cache invalidation and cross-replica behavior remain deferred because Docker was unavailable.

## K. Remaining issues and risks

1. Restore/install the lockfile-pinned existing `redis` workspace dependency in an approved environment and rerun the API build and unit tests. Do not alter Shadan's integration to bypass this.
2. Establish an isolated disposable PostgreSQL database with verified connection settings and fixtures for active pricing versions, template/custom pricing rules and capacity. Verify success and conflict quotes without using the owner's database volume.
3. Run authenticated HTTP tests and browser tests for C03/C04, including invalid/unknown/unavailable IDs, filter changes, deep links, actual response mapping and negotiation handoff.
4. The catalog pagination API caps at 100 pages of 100 rows. The client fails clearly above that boundary; a broader catalog would require a backend pagination contract change.
5. Custom quotation success depends on current provider data and a matching custom pricing rule. This phase deliberately did not create or change provider pricing data.

## L. Final acceptance decision

**PARTIAL — Source repairs and focused frontend contract tests completed; API build, real PostgreSQL quote verification, HTTP authorization tests and browser workflow remain incomplete.**

## M. MP04.3 readiness

The C03/C04 request-contract changes are isolated and the web build is green. MP04.3 support-ticket stabilization can proceed independently, but the overall acquisition workflow should not be certified until this phase's API dependency is restored and isolated database/browser verification is completed. No PR was created or merged.
