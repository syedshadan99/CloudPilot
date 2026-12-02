# CloudPilot API reference

This is the handoff entry point for the implemented NestJS API. The machine-readable contract is [openapi.yaml](openapi.yaml), and the source-derived method/path matrix is [endpoint-inventory.md](endpoint-inventory.md).

## Local base URLs

- Versioned business routes: `http://127.0.0.1:3000/api/v1`
- Browser-friendly equivalent: `http://localhost:3000/api/v1`
- Version-neutral probes: `http://127.0.0.1:3000/health` and `/health/db`
- The host port is controlled by `API_PORT`. The canonical Compose file publishes the API but does not publish PostgreSQL to Windows; use the optional local Compose override described in [the seed guide](../database/seed-guide.md) only when host-side scripts need `127.0.0.1:5432`.

## Authentication and request rules

The API uses an HttpOnly cookie session named `cloudpilot_session` by default. Login also sets the readable `cloudpilot_csrf` cookie. Authenticated state-changing requests must send `X-CSRF-Token`, which must match the CSRF cookie and the HMAC derived from the session token. The request must use an allowed `Origin` from `CORS_ORIGIN`. Safe `GET`, `HEAD` and `OPTIONS` requests do not need CSRF.

The server reads the authenticated role and organization membership from the session and database. `organizationId`, `customerId` and similar request values select a scope; they do not grant access. Provider routes require `provider_admin` or `provider_staff` plus organization membership. Provider-admin mutations additionally require the local permission enforced by the domain service. Customer routes require the customer role and aggregate ownership.

Repeat-safe commands require an `Idempotency-Key` header between 8 and 200 characters. The backend hashes the request and rejects reuse with a different payload. Money is represented as exact decimal strings, not JavaScript numbers. Timestamps are ISO 8601 UTC values.

Errors use the common envelope:

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "details": ["..."],
  "path": "/api/v1/example",
  "timestamp": "2026-12-01T12:00:00.000Z"
}
```

`details` appears for class-validator arrays. State, ownership and idempotency conflicts normally return `409`; authentication, authorization and missing resources return `401`, `403` and `404` respectively.

## Domain references

| Domain | Implemented reference |
| --- | --- |
| Identity, sessions and CSRF | [authentication.md](authentication.md) |
| Catalog and pricing | [catalog-pricing.md](catalog-pricing.md) |
| Negotiation and offers | [negotiation-offers.md](negotiation-offers.md) |
| Orders and simulated payments | [orders-billing-payments.md](orders-billing-payments.md) |
| Usage and recurring billing | [cp07-billing.md](cp07-billing.md) |
| Provider reporting and deal review | [cp08-provider-reporting.md](cp08-provider-reporting.md) |
| All controller operations | [endpoint-inventory.md](endpoint-inventory.md) |
| Request examples | [request-examples.md](request-examples.md) |

## Workflow boundaries

1. A customer authenticates and completes onboarding.
2. Catalog and pricing services calculate policy-checked quotes.
3. Negotiation creates immutable offer snapshots; provider review and customer acceptance are separate transitions.
4. Customer confirmation creates one order and one initial invoice. It does not itself verify payment or grant VM access.
5. A permitted simulated payment must be verified before provisioning becomes eligible.
6. The simulated worker creates or updates VM state. Access is only granted after the VM is ready/running according to the provisioning workflow.
7. Usage and billing records remain attributable to their source ledger entries. Recurring invoices can have a null `order_id`.
8. Provider reporting is organization-scoped, currency-separated and read-only except for audited manual deal revision workflows.

## Validation

Run `npm run docs:check` to parse the OpenAPI YAML, validate local references, compare all controller decorator routes with the spec, verify the migration-derived schema dictionary, and check the key Markdown links. Run `npm run docs:generate-openapi`, `npm run docs:generate-inventory`, and `npm run docs:generate-schema` only when intentionally refreshing generated handoff artifacts after source or migration changes.

## Known limitations

- CloudPilot uses simulated provisioning and simulated payment verification; it does not connect to a cloud provider or bank.
- The contract is maintained contract-first because the current application has no Swagger runtime integration. The checker detects method/path drift and broken references; response bodies that are deliberately domain-shaped should be read with the linked domain manuals and source references.
- The support and upgrade controllers predate the later session-guard conventions and accept actor identifiers in their current implementation. This handoff documents that behavior; changing it is a separate security task and is not silently included in CP-09.
