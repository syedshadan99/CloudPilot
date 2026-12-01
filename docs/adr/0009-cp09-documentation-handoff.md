# ADR-0009: CP-09 API and database documentation handoff

## Status

Accepted for the CP-09 documentation phase.

## Context

CloudPilot's public API is implemented by NestJS controllers and its database
is maintained by ordered SQL migrations executed by `scripts/database.mjs`.
The project needs a reviewable API contract and database handoff without
introducing runtime behavior changes or replacing the SQL-first architecture.

## Decision

Use a contract-first, source-derived OpenAPI document at
`docs/api/openapi.yaml`. The generator in `scripts/docs-contract.mjs` extracts
controller routes and emits the stable operation inventory and baseline
request schemas. `scripts/docs-check.mjs` compares the documented method/path
set with the controller inventory, validates references and required security
metadata, and checks local documentation links.

Use a migration-derived schema dictionary at
`docs/database/schema-dictionary.md`. It records the committed SQL definitions
and migration provenance. Live PostgreSQL catalog comparison remains a
separate environment-dependent verification step; static documentation checks
must not reset or mutate a database.

This approach avoids adding Swagger runtime dependencies and avoids changing
controllers solely to decorate documentation. The generated contract is
intended to be reviewed alongside the source and domain-specific API manuals.

## Security and accuracy boundaries

- Session authentication is documented as the `cloudpilot_session` cookie;
  client-supplied role or organization values do not grant authority.
- State-changing session requests document the existing CSRF header and
  origin requirements, with the public authentication exceptions implemented
  by the current middleware.
- Monetary values remain decimal strings and are not represented as binary
  floating-point amounts.
- The source inventory is authoritative for implemented routes; roadmap-only
  endpoints are not added to the specification.
- Existing older support, upgrade and audit controllers whose source does not
  apply the later session/role guards are documented as current limitations,
  not silently presented as stronger security guarantees.

## Consequences

The handoff is deterministic and can be checked without starting the API.
Response bodies for complex domains continue to be described by their existing
domain manuals and source contracts where the repository does not expose a
single shared response DTO. A live PostgreSQL verification still requires a
running disposable database and is covered by the CP-09 runbook.
