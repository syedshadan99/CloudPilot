# MP04.6 Account, Security, and Infrastructure Capability Gaps

These gaps were identified from the `Ayan` source at the MP04.6 baseline. Database, authenticated HTTP, browser, and Docker runtime verification were not available in this environment.

## MP04-CG-06A — Notification event production

- **Affected screen:** C20 and notification bell counts.
- **Existing contract:** Session-scoped list, unread count, mark-one-read, and mark-all-read operations. The former public `POST /notifications` has been removed because a signed-in caller could choose any recipient.
- **Source finding:** No production module calls the internal `NotificationsService.createNotification()` method. Notifications cannot be shown to be emitted from committed business events.
- **Required contract:** Connect approved domain events to an internal notification producer after authoritative transaction commit or through the existing outbox. Derive recipient from committed business records; do not accept arbitrary recipient/role from a browser. Define event deduplication and customer-safe message projection.
- **Tests:** Customer/provider session isolation; one event to correct recipient; failed transaction creates none; duplicate outbox delivery does not duplicate a notification; read-state persistence and unread count; CSRF; unauthorized creation rejected.
- **Owner:** MP04.7. **Status:** SOURCE-VERIFIED GAP.

## MP04-CG-06B — Customer-safe activity projection

- **Affected screen:** C25.
- **Current behavior:** The screen derives a partial timeline from owned order, offer, and VM records. It is not an event history and omits account, notification, support, and many provider-side state changes.
- **Security correction:** The old `/audit/logs` routes were removed. They trusted caller-supplied actor and role values; `role=PROVIDER` could request broad audit rows. The former append route also accepted caller-provided actor fields. Provider audit UI uses a separate provider-scoped route.
- **Schema risk:** The old module audit repository expects `actor_role`, `metadata`, and `ip_address` fields in the audit response/write contract, while the approved `audit_logs` migration defines `actor_id`, `organization_id`, `action`, `entity_type`, `entity_id`, JSON old/new data, reason, request ID, IP and timestamp. A customer feed must use the actual schema and avoid exposing raw old/new data or metadata.
- **Required contract:** A paginated customer-safe projection with session-derived owner scope, allowlisted event/action names, safe entity references, deterministic ordering and no provider secrets or raw audit payloads. Check whether existing owner-scoped event endpoints can provide a sufficient equivalent before adding a route.
- **Tests:** Customer A/B isolation, provider action visibility policy, ordering/pagination, secret redaction, unknown event types, invalid identifiers, and source-record deletion behavior.
- **Owner:** MP04.7. **Status:** SOURCE-VERIFIED CAPABILITY GAP.

## MP04-CG-06C — Additional session and password controls

- **Affected screen:** C23.
- **Existing capability:** Current-session logout, server-side expiration/revocation checks, and authenticated `POST /auth/logout-all`.
- **Missing capabilities:** No session/device listing, per-session revoke endpoint, or authenticated password-change endpoint was found. Password recovery/reset is available through the public single-use token workflow and revokes all sessions.
- **Required contract:** Decide whether device listing/per-session revocation/password change are mandatory under the roadmap. If approved, include sanitized session metadata only, bind operations to the session owner, require CSRF and current-password verification where appropriate, audit sensitive changes, and revoke affected sessions. Never return raw session tokens.
- **Tests:** Expired/revoked session rejected on next request; all-session revocation; wrong-owner revoke; password reset invalidates old sessions; multi-tab behavior and CSRF.
- **Owner:** MP04.7 for approved additive capability. **Status:** PARTIALLY IMPLEMENTED; logout-all exists, listed controls do not.

## MP04-CG-06D — Account deactivation

- **Affected screen:** C24.
- **Existing behavior:** UI clearly states deactivation/deletion is unavailable and routes the customer to support. No customer deactivation endpoint was found.
- **Required decision:** Confirm the approved policy, treatment of active VMs, open invoices, provider organization membership, retention/audit obligations, cooling-off/cancel behavior, and session revocation before adding a reversible or destructive operation. Do not add self-service deletion based only on the warning screen.
- **Owner:** MP04.7/product decision. **Status:** SOURCE-VERIFIED GAP; no action fabricated.

## MP04-CG-06E — Runtime infrastructure certification

- **Affected areas:** Base Compose, optional Redis/cache/Bloom, NGINX replica routing, session/CSRF continuity, outage recovery.
- **Source evidence:** Optional Redis errors return unavailable values; catalog cache falls back to the PostgreSQL loader; Bloom runs only in shadow mode and customer template detail still performs an authoritative repository lookup. The NGINX proxy has `proxy_next_upstream off`, which avoids automatic retry of unsafe requests. Runtime behavior was not tested.
- **Risks to verify:** Multi-replica rate limits are currently in-process; cached catalog lists may remain stale until TTL when Redis generation invalidation is unavailable; actual NGINX multi-address routing and replica replacement behavior were not established from source alone. Pricing, authorization, ownership, and payment must remain database/domain-authoritative.
- **Tests:** Base topology; cold/warm cache; Redis outage/recovery; Bloom false-positive/negative and unavailable module; cache invalidation; two API replicas; session and CSRF across replicas; one-replica failure; no duplicate unsafe operation; health checks.
- **Owner:** MP04.9/MP04.10 runtime certification, with shared limiter/capability decisions in MP04.7 if needed. **Status:** NOT TESTED/BLOCKED.

## MP04-CG-06F — Full API dependency restoration

- **Affected area:** Shared build/test gate.
- **Source finding:** `@cloudpilot/api` declares `redis ^6.4.0` and the root lockfile pins `redis 6.4.0`, but the installed workspace lacks it. An exact no-save restore attempt did not complete in this environment; no manifest or lockfile changes were made.
- **Closure:** Restore the lockfile-defined dependencies in an environment with working package access; run the full API build and unit suite; record any remaining compiler issues.
- **Owner:** MP04.6 shared prerequisite, then MP04.9/MP04.10 regression. **Status:** BLOCKED.
