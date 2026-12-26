# MP04.6 — Account, Session Security, Notifications & Optional Infrastructure

**Acceptance decision: PARTIAL.** Source-level notification and account contract corrections are implemented and web/docs checks pass. Full API build, PostgreSQL-backed security tests, authenticated HTTP/CSRF, browser, Docker, Redis/Bloom outage, and NGINX replica tests remain blocked or unrun.

## A. Executive summary

The C20 notification API previously trusted caller-supplied recipient IDs for list, unread count, and read mutations. An authenticated caller could also invoke the notification create route with an arbitrary recipient. Those operations now derive recipient identity from the authenticated principal, and the public create route has been removed. The first-party customer and provider clients no longer send user IDs. A notification event producer is still missing, so delivery/persistence from committed business events is not certified.

The legacy `/audit/logs` controller also accepted caller-controlled actor and role values; selecting the provider role could query broadly. Its public routes were removed. The internal audit writer remains available to domain services. C25 currently shows a partial record-derived timeline, not a complete customer-safe audit feed.

Profile updates already use `/users/me` and session identity. Timezone validation now requires an actual timezone identifier, and the profile screen updates its displayed account from the persisted PATCH response. Server-side session expiry/revocation and logout-all are present in source. Password change, session/device listing, per-session revocation, and deactivation are absent and are documented as MP04.7 capability decisions.

The optional Redis/cache/Bloom and NGINX sources were reviewed but not changed. Their behavior was not exercised at runtime. The lockfile pins Redis 6.4.0, but it remains absent from installed dependencies; exact package restore attempts did not complete.

## B. Confirmed findings

- `NotificationsController` accepted `userId` from query/body for list, count, and read mutations. The new controller uses `@CurrentUser()` for each operation and a UUID pipe for notification IDs.
- The public `POST /notifications` accepted arbitrary recipient, role, and content. No source caller was found for this HTTP route or for `NotificationsService.createNotification()`. The route is removed; an internal generation path still needs approved event producers.
- The old audit controller accepted caller-provided `actorId` and `role` and had no controller role restriction. A customer could request the broad provider branch of the service. The route also exposed append fields controlled by the caller. No first-party caller was found. The controller is removed; provider audit UI uses `/provider/activity`.
- The former audit repository row contract expects fields absent from the approved `audit_logs` migration. The MP04.7 projection must use the actual schema and redact raw audit payloads.
- Profile identity is session-bound through `/users/me`; DTO whitelist validation excludes role, status, organization ownership, email identity, and verification state. The repository update is transactional. `timezone` is now checked by `@IsTimeZone` after trimming.
- `AuthGuard` calls `IdentityService.validateSession()` on each protected request. `findValidSession` checks `revoked_at`, absolute expiry, idle expiry, and `users.status = 'active'`. `logout-all` revokes every session for the principal and clears cookies. These are source findings, not HTTP test results.
- The web auth provider refreshes `/auth/me` on focus. No cross-tab broadcast was found. After server revocation, the next protected request is still checked by the backend; immediate UI synchronization between already-open tabs remains untested.

## C. Screen-to-contract inventory

| Screen | Current source behavior | Contract / owner scope | Result |
|---|---|---|---|
| C20 Notifications | List, unread count, mark one, mark all; customer and provider UI | Session principal supplies recipient. Mutations retain global CSRF. No public creation route. | Source correction; persistence/event delivery unverified |
| C22 Profile | Read and edit full name, company, workload, billing email, currency, timezone | `GET/PATCH /users/me`; principal-derived ID; DTO allowlist; transaction writes user/profile rows | Source-verified; PostgreSQL/HTTP unverified |
| C23 Security | Password recovery link, current-session state, sign out all sessions | `/auth/logout-all`; login/session repository enforces active account and expiry | Supported controls source-verified; browser/session tests blocked |
| C24 Deactivation | Warning and support route | No deactivation/deletion endpoint | Truthful unsupported state; decision tracked for MP04.7 |
| C25 Activity | Timeline derived from owned orders, offers, and VMs | Calls owner-scoped domain endpoints; not an audit event projection | Partial view; customer-safe activity projection tracked for MP04.7 |

There is no separate account-preference/settings API beyond profile fields. The provider settings UI also uses `/users/me` and `auth/logout-all`; provider notification calls were updated to the session-bound notifications contract.

## D. Notification authorization and persistence

`GET /notifications` accepts only `unreadOnly` and `limit`; query DTO validation bounds `limit` to 1–100. `GET /notifications/unread-count` accepts no recipient. Read-one uses a UUID path parameter and the principal ID; read-all uses the principal ID. The service/repository continue to scope the SQL update/select by that ID, and repeat read remains idempotent by source inspection.

Notification POST was removed from HTTP exposure. `NotificationsService.createNotification()` remains an internal service method. No domain producer was found, so the currently visible inbox may remain empty even when commercial events occur. Do not call delivery complete until MP04.7 connects approved committed events/outbox delivery and persistence is tested.

The customer and provider clients now omit user IDs. Successful mark-read operations dispatch an in-page event so the corresponding shell refreshes its unread count. This is single-tab UI coordination only; multi-tab behavior was not browser-tested.

## E. Profile, security, activity, and account state

Profile reads and updates derive identity from `CurrentUser`. The supported profile fields remain `fullName`, `companyName`, `workloadType`, `billingEmail`, `preferredCurrency`, and `timezone`; unknown/privileged fields remain rejected by the global strict ValidationPipe. The UI now maps the update response into its local profile view before refreshing auth state. No profile data was written to a database during this phase.

Login rejects pending, suspended, and deactivated accounts. Each session validation query requires an active user, unrevoked session, unexpired absolute lifetime, and unexpired idle lifetime. Password reset consumes a single-use token and revokes sessions. No current-password authenticated change-password route or session listing/per-session revoke route was found. C24 has no deactivation API; no destructive account action was added.

C25 currently presents customer-owned order, offer, and VM records with dates/status; it does not read immutable audit events. Public audit routes were removed rather than retaining role/actor spoofing. A scoped projection or accepted equivalent remains required for a complete activity capability.

## F. CSRF and authentication source review

The global CSRF guard applies to authenticated unsafe methods, checks allowed Origin/Referer, and verifies the token against the CSRF cookie and session-token HMAC. Login/recovery routes are public; logout with a presented session cookie still goes through CSRF validation. C20 read mutations and profile PATCH remain unsafe methods and continue to use the shared client’s `X-CSRF-Token` behavior. No guards, cookie policy, role checks, or strict validation settings were disabled.

No authenticated HTTP, missing-token, wrong-session-token, expiration, suspension, or multi-tab test ran. Source inspection is not security certification.

## G. Optional infrastructure and topology review

The normal `compose.yaml` defines `db`, `api`, and `web`; it was not started. The scale overlay adds Redis and a proxy and is documented to run two API replicas; it was not started. Both Compose configurations passed `docker compose ... config --quiet`; the Docker client warned that its user config file was inaccessible. The Docker daemon itself was unavailable in the prior verified environment, so no container/runtime check was possible. No database volume command was run.

- `RedisService` is optional and returns unavailable values on connection/command errors. It does not participate in sessions, CSRF, ownership, billing, payments, or VM operations.
- `CatalogCacheService` falls back to its PostgreSQL loader for misses and Redis failure. A failed generation increment can leave prior cache entries until the configured TTL; catalog list freshness under that outage needs runtime testing. Quote/pricing decisions remain separately authoritative.
- Bloom is configured only in shadow mode. `CatalogService.getCustomer()` still performs an authoritative PostgreSQL visibility lookup before the cached result, and Bloom observations do not control the response.
- NGINX config uses a private dynamic Docker DNS name, forwards regular request headers/cookies by default, and sets `proxy_next_upstream off`, preventing automatic retry after an upstream failure. Actual address selection, replica failure/recovery, health routing, session continuity, CSRF, and idempotency were not tested.
- Rate limits are in-process and therefore not shared across API replicas; the accepted ADR documents this as a single-instance demo limitation. The scale deployment must account for this before treating shared rate limiting as guaranteed.

## H. API build recovery

The API workspace declares `redis ^6.4.0`, and `package-lock.json` pins `redis 6.4.0`. `npm ls redis --workspace @cloudpilot/api --depth=0` showed it missing. Attempts to restore the exact dependency with no-save/no-lockfile commands did not complete; no manifest or lockfile was changed.

`npm run build --workspace @cloudpilot/api` failed with `TS2307: Cannot find module 'redis'` plus a callback implicit-any diagnostic in `redis.service.ts`. API unit tests were not run against stale output. The build blocker remains open.

## I. Database safety

No PostgreSQL connection, migration, seed, notification/profile write, session revocation, or destructive operation was run. The localhost:5432 listener cited by MP04.5 has unknown database identity and isolation and remains unused. Docker volumes were not changed. No schema migration was added.

## J. Frontend integrity

Functional changes are limited to notification request identity, unread-count refresh, and profile response mapping. C20 markup/styles and routes remain in place; C22 markup/styles remain in place. No CSS, theme, assets, typography, animations, or route definitions changed. All 10 CSS hashes listed in the MP04.0 manifest were recomputed and match exactly. `CustomerShell.tsx` and `AccountPages.tsx` are protected TSX sources with logic-only changes; visual/browser comparison remains blocked.

## K. Tests and checks

| Command | Result | Evidence |
|---|---|---|
| `npm run build --workspace @cloudpilot/web` | PASS | TypeScript + Vite production build. Existing large-chunk advisory only. |
| `npm run test --workspace @cloudpilot/web` | PASS | 7 files, 40 tests passed, 0 failed, 0 skipped; includes notification request contract tests. |
| `node --check apps/api/test/unit/notifications-auth.test.mjs` | PASS | Syntax only; controller behavior test requires the blocked API build. |
| `npm run docs:check` | PASS | 124 source routes = 124 documented operations; 44 migration tables; 12 migrations. |
| `docker compose config --quiet` | PASS | Base topology syntax validated; Docker client config access warning, no services started. |
| `docker compose -f compose.yaml -f compose.scale.yaml config --quiet` | PASS | Scale overlay syntax validated; same client config warning, no services started. |
| `git diff --check` | PASS | No whitespace errors. |
| `npm run build --workspace @cloudpilot/api` | FAIL/BLOCKED | Missing installed Redis module/types; one consequent typing diagnostic. |
| API unit/security, PostgreSQL, HTTP/CSRF, browser, Docker, Redis/Bloom, NGINX | BLOCKED/NOT RUN | No successful API build, proven disposable database, browser runner, or Docker daemon. |

## L. Remaining capabilities and blockers

1. MP04.7 notification event producers and deduplication.
2. MP04.7 customer-safe activity projection/equivalent; use actual schema and redact data.
3. MP04.7 decision/implementation for session listing, per-session revoke, authenticated password change, and C24 deactivation as approved by product/security policy.
4. Restore lockfile-declared Redis in a package-accessible environment, then run API build and unit suite.
5. Establish isolated PostgreSQL; test notification/profile persistence, session revocation, customer isolation, and CSRF over authenticated HTTP.
6. Execute C20/C22–C25 browser and multi-tab tests.
7. Execute base Compose and isolated Redis/cache/Bloom/NGINX two-replica failure/recovery tests. Verify stale-cache behavior and rate limiting across replicas.

## M. MP04.7 readiness

MP04.7 may proceed with the explicit gaps in [MP04-06-CAPABILITY-GAPS.md](MP04-06-CAPABILITY-GAPS.md). The C20 identity fix is source-complete but not runtime-certified. The API build blocker, database/HTTP/browser evidence, and infrastructure certification remain prerequisites to final MP04.9/MP04.10 acceptance.

## N. Git delivery

Initial state was branch `Ayan` at `c78cd0b`, aligned with `origin/Ayan`. Reviewed MP04.6 source, tests, contracts, report, capability gaps, and verification-register changes were committed as `4b832d9` (`fix(mp04): bind account notifications to sessions`). The supplied untracked `supporting-documents/planning/CUSTOMER-PORTAL-ROADMAP.md` was read and preserved; it was not staged. Push status is reported with the final handoff.
