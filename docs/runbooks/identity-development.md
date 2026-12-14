# Identity development runbook

## Local setup

1. Copy `.env.example` to `.env` and set local PostgreSQL credentials.
2. Start PostgreSQL with `docker compose up db` when Docker is available.
3. Apply migrations and demo data:

   ```powershell
   npm run db:migrate
   npm run db:seed
   ```

4. Build and start the API:

   ```powershell
   npm run build --workspace @cloudpilot/api
   npm run start --workspace @cloudpilot/api
   ```

The health probes are `/health` and `/health/db`; identity routes are under
`/api/v1`.

## Demo credentials and email capture

The development seed contains three synthetic accounts. Their password is the
demo-only phrase documented in the seed file; it must not be reused in a real
environment. The Node verifier is tested against the PostgreSQL-compatible
`$2a$` format. Development email capture keeps password-reset messages and
legacy verification messages in the injected adapter's process memory for
automated tests only. New customer registration does not create a verification
token or invoke email delivery. Tokens are never returned in HTTP responses or
logged.

Set `EMAIL_DELIVERY_MODE=disabled` only when deliberately testing the missing
delivery boundary. Production configuration rejects the development CSRF
secret, insecure session cookies, and capture-mode email delivery.

## Verification commands

```powershell
npm run build --workspace @cloudpilot/api
npm run test:unit
npm run test:database
```

Database-backed tests require a disposable migrated/seeded PostgreSQL instance.
Do not run reset commands against a shared database. The current environment
must have Docker or PostgreSQL running before the database test command can
pass.

## Existing pending development accounts

New customer registrations are created with `status = 'active'` and a NULL
`email_verified_at`. Existing accounts created before this policy change may
remain `pending_verification`; they are not promoted automatically. First
review the exact intended local customer:

```sql
SELECT id, email, role, status, email_verified_at
FROM users
WHERE normalized_email = 'exact.local.customer@example.invalid';
```

Only after confirming that row is the intended local customer, run this scoped
transaction against the intended disposable/local database. Replace the
placeholder with the exact reviewed address; do not use a broad status update:

```sql
BEGIN;

UPDATE users
SET status = 'active', updated_at = NOW()
WHERE normalized_email = 'exact.local.customer@example.invalid'
  AND role = 'customer'
  AND status = 'pending_verification'
  AND deactivated_at IS NULL;

UPDATE email_verification_tokens
SET consumed_at = COALESCE(consumed_at, NOW())
WHERE user_id = (
  SELECT id FROM users
  WHERE normalized_email = 'exact.local.customer@example.invalid'
    AND role = 'customer'
    AND status = 'active'
)
AND consumed_at IS NULL;

SELECT id, email, role, status, email_verified_at
FROM users
WHERE normalized_email = 'exact.local.customer@example.invalid';

COMMIT;
```

This procedure does not populate `email_verified_at`, change roles, alter
password hashes, delete records, or touch suspended/deactivated accounts.
Rollback instead of committing if the review query or final result is not the
single intended account. Legacy verification endpoints remain available for
accounts that still have a valid token.

## Future integration contract

Later modules must use `AuthenticatedPrincipal.userId`, never a request body or
query-string customer ID, and must apply ownership filters in repositories.
Provider routes should declare `@Roles("provider_admin")` or the narrower role
set they require. Organization access must call the exported
`AuthorizationService` membership check; organization-local roles do not grant
global provider roles. Account status is checked by session validation and
domain services.

Real email delivery, durable multi-instance throttling, advanced organization
administration, email-change verification, account deletion/anonymization, and
full audit event wiring remain later integration work.
