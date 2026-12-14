# API request examples

These examples target a disposable local database. IDs marked `<...>` must be replaced with IDs returned by the preceding response or with verified seed IDs. The demo password below exists only in `database/seeds/001_demo.sql`; never reuse it outside local development.

## PowerShell setup

```powershell
$Base = 'http://127.0.0.1:3000'
$Origin = 'http://localhost:5173'
$CustomerEmail = 'customer.demo@cloudpilot.invalid'
$DemoPassword = 'cloudpilot-demo-only'
$Session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
```

Use `Invoke-WebRequest` with `-WebSession $Session` so cookies persist. The login response sets both the session and CSRF cookies. For an authenticated mutation, read the `cloudpilot_csrf` cookie and send it as `X-CSRF-Token` together with the allowed `Origin`.

## Health

```powershell
Invoke-RestMethod "$Base/health"
Invoke-RestMethod "$Base/health/db"
```

Expected responses are `{"status":"ok"}` and `{"status":"ok","database":"reachable"}`. The database probe returns `503` when PostgreSQL is unreachable.

## Register and login

```powershell
$register = @{
  fullName = 'Local Example Customer'
  email = 'local.example@example.invalid'
  password = 'local-example-password-123'
  workloadType = 'web hosting'
  preferredCurrency = 'USD'
  termsAccepted = $true
} | ConvertTo-Json
Invoke-RestMethod "$Base/api/v1/auth/register" -Method Post -ContentType 'application/json' -Body $register -WebSession $Session

$login = @{ email = $CustomerEmail; password = $DemoPassword } | ConvertTo-Json
$loginResponse = Invoke-WebRequest "$Base/api/v1/auth/login" -Method Post -Headers @{ Origin = $Origin } -ContentType 'application/json' -Body $login -WebSession $Session
$loginResponse.StatusCode
$loginResponse.Content | ConvertFrom-Json
Invoke-RestMethod "$Base/api/v1/auth/me" -WebSession $Session
```

Registration, login, legacy email verification and password recovery are public
routes. New registration creates an active customer and returns
`verificationRequired: false`; it does not send email or redirect to a
verification screen. Login creates the cookie session; the server does not
return a bearer JWT.

## Catalog, quote and negotiation

```powershell
$templates = Invoke-RestMethod "$Base/api/v1/vm-templates?page=1&pageSize=25" -WebSession $Session
$quoteBody = @{
  templateId = '40000000-0000-0000-0000-000000000002'
  organizationId = '10000000-0000-0000-0000-000000000001'
  billingCycle = 'monthly'
  rentalDurationDays = 30
} | ConvertTo-Json
$quote = Invoke-RestMethod "$Base/api/v1/pricing/quotes" -Method Post -Headers @{ Origin = $Origin; 'X-CSRF-Token' = '<csrf-cookie-value>' } -ContentType 'application/json' -Body $quoteBody -WebSession $Session

$negotiationBody = @{ chatSessionId = '<owned-chat-session-id>' } | ConvertTo-Json
$negotiation = Invoke-RestMethod "$Base/api/v1/negotiations" -Method Post -Headers @{ Origin = $Origin; 'X-CSRF-Token' = '<csrf-cookie-value>'; 'Idempotency-Key' = 'local-negotiation-0001' } -ContentType 'application/json' -Body $negotiationBody -WebSession $Session
```

The pricing and negotiation services calculate the authoritative prices. A client must not send a final price as authority. The negotiation response determines whether the offer is presented, countered or requires provider review.

## Offer acceptance, invoice and payment

```powershell
$offerId = '<eligible-offer-id>'
$accept = Invoke-RestMethod "$Base/api/v1/offers/$offerId/confirm" -Method Post -Headers @{ Origin = $Origin; 'X-CSRF-Token' = '<csrf-cookie-value>'; 'Idempotency-Key' = 'local-acceptance-0001' } -WebSession $Session
$orderId = $accept.order.id
Invoke-RestMethod "$Base/api/v1/orders/$orderId" -WebSession $Session
Invoke-RestMethod "$Base/api/v1/invoices" -WebSession $Session

$paymentBody = @{ invoiceId = '<initial-invoice-id>'; amount = '44.0000'; currency = 'USD' } | ConvertTo-Json
Invoke-RestMethod "$Base/api/v1/payments/simulated" -Method Post -Headers @{ Origin = $Origin; 'X-CSRF-Token' = '<csrf-cookie-value>'; 'Idempotency-Key' = 'local-payment-0001' } -ContentType 'application/json' -Body $paymentBody -WebSession $Session
```

The amount and currency must exactly match the eligible invoice. Failed or pending attempts do not count as verified payment. Payment verification and provisioning are separate states.

## VM and billing reads

```powershell
Invoke-RestMethod "$Base/api/v1/vms?customerId=<customer-id>" -WebSession $Session
Invoke-RestMethod "$Base/api/v1/vms/<vm-id>" -WebSession $Session
Invoke-RestMethod "$Base/api/v1/vms/<vm-id>/usage?customerId=<customer-id>" -WebSession $Session
Invoke-RestMethod "$Base/api/v1/billing/summary" -WebSession $Session
Invoke-RestMethod "$Base/api/v1/invoices/<invoice-id>" -WebSession $Session
```

The authenticated session controls ownership. The query/body customer identifier is not an authorization mechanism.

## Provider dashboard and reporting

Log in with the seeded provider administrator, then use an organization explicitly present in `organization_members`:

```powershell
$providerLogin = @{ email = 'provider.demo@cloudpilot.invalid'; password = $DemoPassword } | ConvertTo-Json
Invoke-WebRequest "$Base/api/v1/auth/login" -Method Post -Headers @{ Origin = $Origin } -ContentType 'application/json' -Body $providerLogin -WebSession $Session
$org = '10000000-0000-0000-0000-000000000001'
Invoke-RestMethod "$Base/api/v1/provider/dashboard?organizationId=$org" -WebSession $Session
Invoke-RestMethod "$Base/api/v1/provider/deals?organizationId=$org&page=1&pageSize=25" -WebSession $Session
Invoke-RestMethod "$Base/api/v1/provider/pricing/history?organizationId=$org" -WebSession $Session
Invoke-RestMethod "$Base/api/v1/provider/analytics/billing?organizationId=$org&from=2026-01-01T00:00:00Z&to=2027-01-01T00:00:00Z" -WebSession $Session
```

Provider metrics are scoped by membership and SQL ownership joins. Financial totals remain separated by currency. Recurring invoice attribution follows invoice items and charge-ledger ownership when `order_id` is null.

## Provider review and manual revision

```powershell
Invoke-RestMethod "$Base/api/v1/provider/offers/pending-review?organizationId=$org&page=1&pageSize=25" -WebSession $Session
$override = @{ discountPercent = '8.00'; reason = 'Approved local demo commercial adjustment' } | ConvertTo-Json
Invoke-RestMethod "$Base/api/v1/provider/deals/<pending-offer-id>/override?organizationId=$org" -Method Post -Headers @{ Origin = $Origin; 'X-CSRF-Token' = '<csrf-cookie-value>'; 'Idempotency-Key' = 'local-override-0001' } -ContentType 'application/json' -Body $override -WebSession $Session
```

Only a provider administrator may perform the override. The original offer remains immutable, the revised offer requires customer acceptance, and no existing order or invoice is rewritten. Replaying the same key returns the committed result; changing the payload with that key fails.

## Negative isolation check

Replace the organization or resource ID with a second provider organization. The expected result is `403` or a safe `404`, never another provider's customer, transcript, invoice, order, VM or audit data.
