# CP-09 verification runbook

This runbook validates the API/database handoff without exposing credentials or resetting a valuable database.

## 1. Repository and documentation checks

```powershell
git switch Ayan
git status --short --branch
npm ci
npm run docs:generate-openapi
npm run docs:generate-inventory
npm run docs:generate-schema
npm run docs:check
git diff --check
```

The generators are deterministic source/migration handoff tools. Review their diff before committing. `docs:check` must report 128 implemented operations, 128 documented operations and the current migration table count.

## 2. Disposable PostgreSQL

Start Docker Desktop and check `docker compose ps`. The canonical Compose file allows the API container to reach PostgreSQL at `db:5432`; host-side Node commands need an untracked local override publishing `127.0.0.1:5432:5432`. Do not add that override to Git.

```powershell
docker compose up -d db
npm run db:status
npm run db:migrate
npm run db:seed
```

If the host port is unavailable, run database checks from the API container or configure a disposable host-port override. Never reset the owner's database to solve a connectivity issue.

## 3. Schema and seed evidence

```powershell
npm run db:status
node scripts/generate-schema-doc.mjs
npm run docs:check
```

Compare `schema-dictionary.md` and `data-dictionary.md` with `database/migrations/`. A live catalog comparison should confirm table/column, foreign-key, index and migration-checksum coverage. The seed account inventory must match `database/seeds/001_demo.sql`.

## 4. API smoke workflow

```powershell
npm run build
$env:CP08_E2E_BASE_URL = 'http://127.0.0.1:3000'
npm run test:e2e
```

Start the built API with the local `.env` loaded before the E2E command. The E2E tests use cookie sessions; do not replace them with bearer-token examples. Inspect both the response status and response body. A skipped E2E test means its base URL or disposable API is not configured and is not a pass.

## 5. Required regression suites

```powershell
npm run test:database
npm run test:unit
npm run test:phase4
npm run test:phase5
npm run test:phase6
npm run test:phase7
npm run test:phase8
npm run build
git diff --check
```

Phase 8 is documentation validation, not a data-reset command. Existing phase suites protect authentication, pricing, offer state, order/payment gating, billing and provider-reporting behavior.

## 6. Common failures

- Docker engine unavailable: start Docker Desktop, then re-run `docker compose ps`.
- `ECONNREFUSED 127.0.0.1:5432`: host port is not published or PostgreSQL is unhealthy; from a Compose container use `db:5432`.
- Password authentication failure: verify the active volume's initialization password and the current `PGPASSWORD` without printing it.
- Checksum drift: inspect `schema_migrations`; never edit an applied migration.
- CSRF failure: preserve both cookies, send `X-CSRF-Token`, and send the configured `Origin`.
- Missing `Idempotency-Key`: add an 8–200 character key for repeat-safe mutations.
- Provider `403`/`404`: confirm the session role and organization membership; changing `organizationId` is not an authorization grant.
- E2E skipped: set the phase-specific base URL and start the API against the disposable seeded database.
