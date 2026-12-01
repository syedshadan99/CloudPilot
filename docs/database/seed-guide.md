# Disposable seed guide

The demo seed is `database/seeds/001_demo.sql`. It creates synthetic local/demo records only. It is not a production bootstrap and must not be applied to a valuable database.

## Prerequisites

- Windows PowerShell, Node.js 24 and npm 11.
- Docker Desktop running.
- A local `.env` copied from `.env.example` with a development-only password and CSRF secret.
- The canonical Compose file starts PostgreSQL for other containers. Host-side database commands require a local, untracked Compose override that publishes `127.0.0.1:5432:5432`; never commit that override.

```powershell
Copy-Item .env.example .env
# Edit .env locally: POSTGRES_PASSWORD, PGPASSWORD and CSRF_SECRET must be local values.
docker compose up -d db
docker compose ps
```

From another Compose service, PostgreSQL is `db:5432`. From Windows PowerShell, it is `127.0.0.1:5432` only when a host-port override is active. `DATABASE_URL`, when set by the runtime environment, takes precedence in the database helper; otherwise the `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER` and `PGPASSWORD` values are used.

## Apply and seed

```powershell
npm ci
npm run db:status
npm run db:migrate
npm run db:seed
npm run db:status
```

The seed uses deterministic UUIDs and `ON CONFLICT` clauses for its demo identities and records. Re-seeding should only be attempted against a disposable database after checking the exact seed behavior; it is not a general production data migration.

## Demo accounts

The following synthetic accounts are created by `001_demo.sql`:

| Email | Role | Organization | State | Local purpose |
| --- | --- | --- | --- | --- |
| `customer.demo@cloudpilot.invalid` | `customer` | CloudPilot Demo Customer Organization; profile also references the provider organization for the demo relationship | `active` | Customer onboarding, catalog, negotiation, order, invoice, VM and usage reads |
| `provider.demo@cloudpilot.invalid` | `provider_admin` | CloudPilot Demo Provider Organization; member role `owner` | `active` | Provider pricing, review, dashboard and analytics workflow |
| `support.demo@cloudpilot.invalid` | `provider_staff` | CloudPilot Demo Provider Organization; member role `member` | `active` | Staff-scoped provider reads and support fixture |

For the disposable seed only, all three accounts use the committed demo phrase `cloudpilot-demo-only`. Do not use that phrase anywhere outside a local synthetic database. Password hashes and session tokens must never be copied into documentation or reports.

## Seeded business records

The seed creates one provider organization and one customer organization, one capacity pool, one active pricing version, four VM templates, four template pricing rules, one active negotiation policy, three chat sessions, messages and requirements, offer/order/invoice/payment histories, three provisioning jobs, three VMs (`RUNNING`, `STOPPED`, `FAILED`), usage intervals, ledger charges, reservations, an applied upgrade, notifications, a support ticket, audit records, one idempotency result and one published outbox event.

The seed includes an accepted Starter order with invoice `INV-DEMO-0001` for `44.0000 USD`, a second paid initial invoice, a simulated failed-provisioning order, and a recurring usage invoice with a null order reference. The provider dashboard should therefore show currency-separated financial facts and one currently running VM; it must not count the stopped or failed machine as active.

## Safe cleanup and troubleshooting

Do not run `npm run db:reset` against a valuable database. Use a disposable Compose volume/database selected explicitly for testing. For `ECONNREFUSED 127.0.0.1:5432`, check Docker health, the host-port override and the current PowerShell `PG*` values. For password errors, compare `POSTGRES_PASSWORD` used to initialize the volume with `PGPASSWORD`; changing `.env` does not change an existing PostgreSQL volume password. For checksum drift, stop and inspect `npm run db:status`; do not edit an applied migration.
