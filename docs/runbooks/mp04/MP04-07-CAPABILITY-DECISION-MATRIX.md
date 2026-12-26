# MP04.7 Capability Decision Matrix

Source and architecture classification for the previously recorded MP04 gaps. “Implemented” here means source is present; it does not imply PostgreSQL, HTTP, worker, or browser certification.

| Gap | Screens | Classification | Source finding and decision | Status / certification dependency |
|---|---|---|---|---|
| MP04-CG-04A | C10 | A — mandatory approved capability | Customer-owned `GET /api/v1/orders/:orderId/provisioning` returns only persisted job and attempt projection; it does not widen the provider endpoint. | Implemented in source and wired; isolated PostgreSQL, authenticated HTTP and browser verification pending. |
| MP04-CG-04B | C17 → C10 | A — mandatory approved capability | Worker consumes committed `provisioning.eligible` outbox rows, revalidates paid invoice/payment/order and committed capacity, then inserts the unique order job transactionally. | Implemented in source; worker/database/retry/concurrency verification pending. Worker remains a separately controlled process per the accepted scaling runbook. |
| MP04-CG-05A | C12 | A — mandatory approved capability | Worker completes `STOPPING` to `STOPPED` under row claim and writes the system lifecycle event in the same transaction. | Implemented in source; PostgreSQL lifecycle and billing-boundary verification pending. |
| MP04-CG-05B | C18–C19 | D — product and financial policy decision | Existing upgrade request storage has proposed configuration, price difference and currency, but does not establish an approved pricing-version snapshot, proration/effective-date policy, or charge/invoice treatment. A correct provider-authoritative quote cannot be persisted and executed safely without those rules. | Remains fail-closed. Requires owner/product decision and compatible snapshot/financial contract; no hardcoded rate card or schema change introduced. |
| MP04-CG-05D | C18–C19 | A — mandatory, dependent on 05B | Safe single execution requires a durable claim and defined quote/approval/financial lifecycle. Implementing execution before 05B would risk duplicate resize and financial effects. | Not implemented; explicitly blocked by 05B policy/data contract. Requires PostgreSQL race tests after the policy contract is approved. |
| MP04-CG-05C | C14 | C — bounded capability is current contract | The current usage contract intentionally returns bounded recent samples; no roadmap requirement for a complete historical billing aggregate was found. Monitoring samples must not be converted into charges. | No endpoint expansion. Bounded display retained; final browser and selector verification remain pending from MP04.5. |
| MP04-CG-06A | C20 | A — mandatory approved capability | Trusted provisioning event paths now insert recipient-scoped notifications inside the same transaction as job/VM/order effects. Existing notification reads remain session-scoped. | Partial: provisioning queued/ready/final-failure covered in source; other event families (provider offer decision, support reply, account security) need their own approved producers. PostgreSQL dedup/retry verification pending. |
| MP04-CG-06B | C25 | A — mandatory approved capability | Added `GET /api/v1/users/me/activity`, scoped by session owner and owned commerce/VM records, with allowlisted public labels and no raw audit JSON. C25 consumes this projection. | Implemented in source; schema-backed authorization, pagination and browser verification pending. |
| MP04-CG-06C | C23 | F for existing controls; D for additional controls | Existing logout, logout-all, expiry/revocation and password recovery remain the supported scope. Roadmap does not mandate device listing, per-session revocation, or authenticated password change. | No speculative security endpoint added. Additional controls require explicit product/security approval. Existing session and CSRF runtime tests remain pending. |
| MP04-CG-06D | C24 | D — product/security policy decision | Deactivation has irreversible financial, VM, membership, retention and session consequences. Existing truthful unavailable state is preserved. | No endpoint added. Product must approve preconditions, reversibility, retention and revocation policy. |
| MP04-CG-06E | Infrastructure | E — runtime certification dependency | Source retains PostgreSQL authority, optional cache fallback and Bloom shadow behavior; no proven source defect justified a behavior change in this phase. | Docker/Redis/Bloom/NGINX runtime testing remains open for MP04.9/04.10. |
| MP04-CG-06F | API build | E — environment/dependency dependency | API workspace and lockfile declare Redis 6.4.0, but it is absent from installed dependencies and package restoration is unavailable here. | Full API build remains blocked; no manifest, lockfile, Redis behavior, or compiler strictness changes made. |

## New source changes

- Customer progress endpoint: `GET /api/v1/orders/:orderId/provisioning`.
- Customer activity endpoint: `GET /api/v1/users/me/activity?page=&pageSize=`.
- Worker outbox consumer and stop completion run only in the existing worker entry point. No schema migration or new service was introduced.

## Explicit non-decisions

MP04.7 does not invent resource-change pricing, resize billing/proration, account deactivation policy, or additional session-control requirements. Those are not safe engineering defaults and require owner/product decisions. These controls remain unavailable/fail-closed in the product until their contracts are approved.
