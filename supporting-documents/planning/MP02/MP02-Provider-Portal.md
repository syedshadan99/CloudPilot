# MP02 — Complete CloudPilot Provider Portal
**Master execution directive for Codex CLI | P01–P23 | v1.0**

## 1. Mission, scope and working directory
You are the senior frontend engineer, interaction designer, API integration engineer and QA owner for this implementation. Deliver actual source code, not a plan or 23 static templates. The goal is a calm, organized, premium operational workspace with meaningful motion and real server data. Match the already accepted MP01.1 visual layer; do not regress it. The images in `visuals/` are design references, not production screenshots, not assets to paste as pages, and not evidence of implemented functionality.

Repository root: `C:\Users\DELL\Desktop\CloudPilot`. Assigned branch: `Ayan`. Frontend: `apps/web/src/`; static assets: `apps/web/public/`; backend READ ONLY: `apps/api/src/`; DB READ ONLY for inspection: `database/`. Read `AGENTS.md` and nested instructions, `docs/repository-structure.md`, `supporting-documents/planning/CloudPilot-Frontend-Architecture-Roadmap.md` (especially §§1–4, 5.3, 5.4, 7–10), master/backend roadmaps, `docs/api/endpoint-inventory.md`, `docs/api/openapi.yaml`, actual controllers/DTOs/services/guards. Read MP01 progress/endpoint ledger and MP01.1 files if present. Inspect local worktree with `git status --short`, `git branch --show-current`, `git diff --stat` only; report branch mismatch or unsynced baseline to owner. No checkout, fetch, pull, branch creation, reset, stash, commit, push, PR, merge or remote GitHub operations. Preserve pre-existing edits; owner handles Git. Never modify backend source, migrations, seeds, Compose, credentials or business rules to make a UI pass. Ask owner for separate authorization if missing contracts; continue independent work.

## 2. Preflight and evidence
Inventory the current customer shell, auth provider, router, shared API client, portal CSS, `PortalVisuals.tsx`, `PortalCharts.tsx`, `usePortalMotion.ts`, assets and tests. Actual repository takes precedence over guessed paths. Read `apps/web/src/theme/app_colors.css`, `app_sizes.css`, `app_theme.css` in full and record SHA-256 before/after. Also inspect splash global `styles/app_theme.css`, design-system and MP01.1 `premium.css` for collisions. Capture actual baseline customer dashboard, splash, onboarding, sign-in/signup at 1440 and 390 widths if browser tooling exists. Record installed packages, route map and backend contracts. GSAP and @gsap/react are already declared in the inspected repository; reuse installed versions. No second UI library, unnecessary new dependencies or global theme rewrite. Use one root lockfile; if a dependency is truly required, justify it and report the change. No font redistribution.

Create `supporting-documents/planning/MP02-Provider-Portal-Progress.md` and `MP02-Provider-Portal-Endpoint-Ledger.md` immediately. Tracker: P-ID, routes, visual reference, source files, UI status, API status, screenshot evidence, tests, blockers, next action. Ledger: method/path/controller/DTO, role and organization checks, request/response, pagination, errors, CSRF, mutation reconciliation, actual smoke result. Status vocabulary: NOT STARTED, IN PROGRESS, UI IMPLEMENTED, API VERIFIED, BLOCKED, ACCEPTED. Do not mark ACCEPTED for an unavailable feature or untested screen. Update after every screen; persist resume point before context compaction. Continue batches in same specification; never restart completed work indiscriminately.

## 3. Start local services and integrate vertically
Use existing Docker configuration from root PowerShell:
```powershell
cd "C:\Users\DELL\Desktop\CloudPilot"
docker compose up -d db api
docker compose ps
curl.exe --fail http://localhost:3000/health
curl.exe --fail http://localhost:3000/health/db
npm run dev --workspace @cloudpilot/web
```
If API image is stale, `docker compose up -d --build db api` is permitted. Do not start Compose web on the same port as local Vite. Use existing API proxy. Use authorized local seeded provider admin/staff accounts via documented runbook; do not print passwords, read secrets into report, create privileged accounts or alter DB credentials. Inspect worker runbook and start existing worker only when necessary and authorized; no new service. Database port may not be published; host-side tests previously failed due to credentials/port mismatch. Do not alter live volume, reset DB, run `docker compose down -v`, blindly publish ports or run destructive integration tests. Isolated disposable DB/API for mutation/E2E tests, approved test records only. Health is connectivity, not migration proof. If environment blocked, record exact error and continue with isolated mocks for tests only; never ship mock production results.

For EACH screen: read its roadmap and reference image → verify exact local endpoint and grants → implement responsive visual UI → wire actual typed query/mutation → validate live read and safe test mutation where possible → screenshot light/dark and mobile → check contrast/motion/empty/error → update tracker → proceed. Do not postpone backend integration to the end.

## 4. Visual contract: match MP01.1 from first batch
Forest-green navigation, ivory canvas, sage/teal accents, fine borders, compact cards, Inter typography, generous but disciplined whitespace. Reference colors: #43632E primary, #3D6358 primary light, #4E7B6E primary lighter, #8AAFA5 muted teal, #8E9B82 sage, #BDD4CF soft, #F7F5F0 background, #F2EFE9 card, #D97B66 tertiary, #222926 dark, #E8E4DE dark foreground. These are visual references, use original CSS variable names, not repeated literals. Use `--cp-background`, `--cp-surface`, `--cp-on-surface`, `--cp-primary`, `--cp-on-primary`, `--cp-outline`, `--cp-muted-text`, original spacing/radius/type/duration variables. Compare computed values inside provider shell with MP01.1; splash CSS can override shared names (`.cp-hero`, `.cp-button`, `.cp-nav-link`). Isolate new CSS under a unique provider root or CSS Modules; no global selectors that alter customer/public UI. If shared styles need adaptation, preserve customer computed styles and verify screenshots. Never change original three theme files. Ensure light/dark actual semantic contrast; dark surface separation via existing tokens/borders; no yellow active sidebar inherited from splash.

Desktop ≥1200: ~248px sidebar, ~64px top bar, 12-column main canvas, content gutters 24–32px; cards 16px radius, 16/24px padding. Compact heading 28–32px, body 14–16px, labels 11–12px; tabular money/metrics. Tablet 768–1199 collapse sidebar and use 2 columns; mobile 320–767 drawer, single-column panels, table-contained scroll or labeled cards, sticky actions when needed. Main content should scroll naturally, sidebar compact and independently scrollable with subtle scrollbar, no horizontal document overflow. Use official logo and consistent line icon set, not emoji or mismatched glyphs. Topbar: breadcrumbs, provider role, notification bell (server count), theme toggle, profile/sign-out menu. Search only if scoped contract exists. Side groups: Overview; Commerce (Customers, Templates, Pricing, Policies, Deals); Operations (Orders, VMs); Finance (Billing, Invoices); Insights (Revenue, Usage); Governance (Support, Audit, Settings, Team, Notifications). Hide ungranted navigation, keep active parent for details, keyboard accessible drawer/focus restore. Do not expose internal screen IDs in product headings.

Use image artwork, not just flat cards: reuse existing local `/assets/onboarding/images/cloud-ecosystem.webp`, `cloud-resource-configuration.webp`, `cloud-ai-negotiation.webp`, `cloud-lifecycle-management.webp` after verifying paths. Inspect MP01.1 image integration and reuse its asset components where safe. Place image-backed welcome/operations hero on P01, infrastructure thumbnails on P04–P06 and P13–P14, AI artwork on P09–P11, compact infrastructure accent on P12; meaningful optional visuals on finance/support/settings empty states. Design original lightweight SVG illustrations for billing ledger, governance, capacity or team empty states if useful; use existing icons and theme tokens. Decorative imagery aria-hidden, meaningful alt, optimized WebP/SVG, explicit dimensions/aspect ratio and lazy loading below fold. No image screenshot as page, no remote stock dependency, no images under tables that compromise legibility. Use gradient scrim so text passes contrast; hero art should occupy right ~35–40%, never overlap controls. Keep analytics/table screens dense and quiet; images are purposeful not mandatory decoration behind every row. Confirm actual image requests succeed and naturalWidth > 0 in browser, not just CSS filenames. Show at least one visible meaningful graphic/visualization per screen where appropriate (charts, diagrams, timeline, icons count); no fake chart values. References contain illustrative values only; never copy them into runtime.

## 5. Motion architecture (required, not optional polish)
Reuse `usePortalMotion` from MP01.1 if compatible or implement a provider-scoped hook using GSAP context/useGSAP. Scope to provider root ref, animate asynchronously inserted data after load, use IntersectionObserver and bounded stagger; clean contexts, observers, rAF, listeners and timelines on unmount/route change/StrictMode. Avoid double-animating nested elements, focused controls, every table row on polling, or hiding content while JS fails. Use `gsap.matchMedia` or equivalent live reduced-motion listener. Under reduced motion, all content visible instantly; no perpetual decorative spin. Use transform/opacity and SVG path stroke only where appropriate, no layout thrash. Duration tokens: 150ms interaction, 250ms drawer/tab, 400ms section, 600ms chart/art reveal; GSAP seconds .15/.25/.4/.6. Entrance 8–12px y and opacity .8→1, stagger .04–.06s capped ~.22s; avoid long blocking transitions. Charts animate only to real data; no counter tween showing incorrect money. Animate orbit only during actual pending job/decision request; stop on error/success/hidden tab. Timelines render persisted stages; no timer-driven progress. Motion must communicate state or hierarchy, not distract from operational decisions. Include route-level motion test and reduced-motion verification for every batch; inspect actual running GSAP, not just static CSS. CSS hover/focus transitions are fine for micro-interactions. Never trigger mutations from animation callbacks.

## 6. Architecture, routing, reusable components
Use existing React/Vite/TypeScript/React Router; keep customer routes `/app`, `/dashboard` and all existing pages intact. Replace only provider placeholder in existing AppRouter with nested protected ProviderShell + Outlet; canonical `/provider` and compatibility `/provider/dashboard` redirect preserving safe path. Preserve sign-in role redirect (inspect dashboardFor), no splash on internal routes, direct deep links work on refresh. Provider role alone is not sufficient for every operation; derive allowed navigation from actual grants and backend checks. Deny unknown roles, do not treat non-customer automatically as admin. Staff uses same shell with narrower capabilities; do not grant admin-only pricing/policy/team mutations. Use existing AuthProvider/session restoration; no duplicate auth store. Shared components in `apps/web/src/components/workspace/` or existing shared location, provider-specific in `apps/web/src/features/provider-portal/` (`pages/`, `components/`, `api/`, `hooks/`, `types/`, `styles/` or current convention). API infrastructure reuse existing `src/lib/api/` or actual MP01 client; do not create conflicting duplicate transport. New provider files should have explicit types and domain view adapters; no `any` blanket. Proposed pages grouped by batches or separate files as maintainable. Shared UI: AppShell, Sidebar, TopBar, Breadcrumb, PageHeader, MetricCard, Card, StatusBadge, FilterBar, DataTable, Pagination, Tabs, Dialog, Drawer, Field, Toast, Empty/Error/Skeleton, Timeline, Chart, CurrencyAmount, SimulationBadge, PermissionGate. Reuse MP01.1 icons, visuals, charts and motion; extract genuinely reusable pieces only if regression-safe. No screenshot rendered as frontend. Lazy route/chart code if beneficial. No unused fake buttons. Accessibility: semantic headings/landmarks, labels, focus trap/restore, keyboard rows/actions, Escape, screen-reader live status, charts with table alternatives, WCAG AA contrast target, 200% zoom, reduced motion.

## 7. API and security invariants
All paths in screen specs relative to `/api/v1`. Retrieved inventory is a starting point, local controller/DTO/service/guard authoritative. Verify exact method, fields, response envelope, enum, organization/ownership, grant, pagination, idempotency and CSRF. Do not use customer-only `/orders/{id}`, `/vms/{id}`, `/invoices/{id}`, `/pricing/quotes` for provider pages without verified provider authorization. If list-only provider API lacks detail, show permitted summary from server on refresh (scoped list lookup only when safe and supported, not fetch-all sensitive data); explicitly mark missing detail. No invented endpoints. Use credentialed cookie requests, CSRF `cloudpilot_csrf` and `X-CSRF-Token` as actual guard requires; no localStorage auth token, no logging secrets, no raw internal AI prompts. Scope cache keys by user/organization/role/resource/filter; clear on logout/role change; abort stale requests; handle 401 session expiry, 403 denied, 404 scoped not found, 409 conflict/refetch, 400/422 field errors, 429 retry guidance, 5xx/network retry. Never retry ambiguous mutation automatically; reconcile server state first. Disable duplicate submits; idempotency key only when supported; backend authority over status/discount/margin/payment/VM state. No frontend role escalation, impersonation, raw SQL, direct DB access from browser, arbitrary URLs, cross-role prefetch. Never expose provider margins, transcripts, audit/internal notes to customer. Sensitive mutations require explicit confirmation and reason per contract. Money decimal precision and currency preserve; no aggregation across currencies without server conversion. Distinguish order agreement, invoice issuance, simulated payment verification, provisioning and resource ready/access. No real payments, card data, cloud provisioning or SSH. All simulation marked. Never manufacture audit logs or notification events as evidence. Missing functionality: render supported read-only data + clear capability notice, document blocker, not a false success.

## 8. Screen-by-screen implementation contract
The following is the complete P01–P23 visual and functional contract; read corresponding PNG before coding. Each screen must include loading, error, empty, stale/partial, unauthorized and mutation states as applicable. Panel labels below describe visual hierarchy, not new DTO fields. Only render actionable controls with real contracts and permissions.

### P01 — Provider Control Center (Batch P-A)
- **Route:** `/provider`.
- **Reference:** [visuals/P01.png](visuals/P01.png).
- **Visual composition:** Platform health, commerce and operations in one workspace. Main layout: dashboard pattern. Use the shared shell and page heading, then arrange Total customers, Active VMs, Monthly revenue, Current usage, Pending deals, Failed jobs, Overdue invoices, Average discount in the hierarchy shown by the reference. Keep primary action prominent only if supported; secondary actions outline or text. On mobile stack panels and preserve labels and focus.
- **Interactions and data:** Exception strip first; date and currency filters; eight KPI drilldowns; revenue trend, VM distribution, utilization, conversion, discount and billing charts; lazy chart panels; recent activity links.
- **Endpoint candidates from inspected inventory:** GET /provider/dashboard; /provider/activity; /provider/analytics/overview, /revenue, /vms, /discounts, /deals, /billing (each under /provider/analytics). Verify methods/DTOs/role/organization against local source before wiring; unavailable capabilities remain visibly unavailable.
- **GSAP / visual feedback:** Stagger KPI entrance; reveal revenue path and donut arcs on actual data; subtle hero artwork reveal.
- **Acceptance gate:** Reconcile each metric with server definition; hide ungranted sections; no mixed-currency totals; partial errors independent. Capture actual screenshot and record read/mutation test evidence or exact blocker.

### P02 — Customers (Batch P-A)
- **Route:** `/provider/customers`.
- **Reference:** [visuals/P02.png](visuals/P02.png).
- **Visual composition:** Understand your customer base and account health. Main layout: table pattern. Use the shared shell and page heading, then arrange Customer, Organization, Status, Active VMs, Balance, Created in the hierarchy shown by the reference. Keep primary action prominent only if supported; secondary actions outline or text. On mobile stack panels and preserve labels and focus.
- **Interactions and data:** Counts, authorized search by name/email/ID, status/date/billing filters where supported; avatar initials; row detail links; pagination; no bulk mutation.
- **Endpoint candidates from inspected inventory:** GET /provider/customers. Verify methods/DTOs/role/organization against local source before wiring; unavailable capabilities remain visibly unavailable.
- **GSAP / visual feedback:** Filter drawer, row hover/focus, short list entrance.
- **Acceptance gate:** No credential fields; permission-safe data; server pagination; empty search distinct from empty organization. Capture actual screenshot and record read/mutation test evidence or exact blocker.

### P03 — Customer details (Batch P-A)
- **Route:** `/provider/customers/:customerId`.
- **Reference:** [visuals/P03.png](visuals/P03.png).
- **Visual composition:** Account context, resources and commercial history. Main layout: detail pattern. Use the shared shell and page heading, then arrange Profile, Orders & VMs, Negotiations, Billing, Support, Activity in the hierarchy shown by the reference. Keep primary action prominent only if supported; secondary actions outline or text. On mobile stack panels and preserve labels and focus.
- **Interactions and data:** Identity header and status; four metric cards (VMs, orders, balance, deals); tabs with persisted data; links retain provider context; suspend/reactivate only if dedicated authorized endpoint exists; reason and impact confirmation.
- **Endpoint candidates from inspected inventory:** GET /provider/customers/{id}; scoped linked resources only if supported. Verify methods/DTOs/role/organization against local source before wiring; unavailable capabilities remain visibly unavailable.
- **GSAP / visual feedback:** Tab transition and status-card reveal; no replay on polling.
- **Acceptance gate:** No impersonation, password access or cross-tenant detail; unsupported actions shown as unavailable, not simulated. Capture actual screenshot and record read/mutation test evidence or exact blocker.

### P04 — VM templates (Batch P-B)
- **Route:** `/provider/templates`.
- **Reference:** [visuals/P04.png](visuals/P04.png).
- **Visual composition:** Manage the published cloud resource catalog. Main layout: table pattern. Use the shared shell and page heading, then arrange Template, vCPU / RAM, Storage, OS / Region, Availability, Status in the hierarchy shown by the reference. Keep primary action prominent only if supported; secondary actions outline or text. On mobile stack panels and preserve labels and focus.
- **Interactions and data:** Create template CTA; list/grid toggle if useful; compact infrastructure thumbnails, filters, capacity and rate reference only from server; edit links; confirm state transitions; optional capacity drawer only if contract permits.
- **Endpoint candidates from inspected inventory:** GET /provider/vm-templates; GET /provider/capacity-pools; GET /provider/capacity-pools/{id}/availability; POST /provider/vm-templates/{id}/activate, /deactivate, /retire. Verify methods/DTOs/role/organization against local source before wiring; unavailable capabilities remain visibly unavailable.
- **GSAP / visual feedback:** Image/card reveal; capacity bars animate to actual values; filter transitions.
- **Acceptance gate:** Inactive template not orderable; historical references preserved; no guessed capacity. Capture actual screenshot and record read/mutation test evidence or exact blocker.

### P05 — Create VM template (Batch P-B)
- **Route:** `/provider/templates/new`.
- **Reference:** [visuals/P05.png](visuals/P05.png).
- **Visual composition:** Configure a new resource offering. Main layout: form pattern. Use the shared shell and page heading, then arrange Identity, Compute, Environment, Availability, Pricing reference, Review in the hierarchy shown by the reference. Keep primary action prominent only if supported; secondary actions outline or text. On mobile stack panels and preserve labels and focus.
- **Interactions and data:** Sectioned form with name/description/intended use, CPU/RAM/storage/type, OS/bandwidth/region, maximum quantity/status/custom ranges, pricing reference only per DTO; sticky visual configuration summary; validate ranges; show server field errors; explicit create.
- **Endpoint candidates from inspected inventory:** POST /provider/vm-templates; GET /provider/capacity-pools; GET /pricing/versions. Verify methods/DTOs/role/organization against local source before wiring; unavailable capabilities remain visibly unavailable.
- **GSAP / visual feedback:** Step/section transitions; animate preview resource indicators when input changes.
- **Acceptance gate:** Exact DTO only; no invented price or capacity; verify newly active available template appears in customer catalog. Capture actual screenshot and record read/mutation test evidence or exact blocker.

### P06 — Edit VM template (Batch P-B)
- **Route:** `/provider/templates/:templateId/edit`.
- **Reference:** [visuals/P06.png](visuals/P06.png).
- **Visual composition:** Refine configuration without rewriting history. Main layout: form pattern. Use the shared shell and page heading, then arrange Identity, Compute, Environment, Availability, Changes, Review in the hierarchy shown by the reference. Keep primary action prominent only if supported; secondary actions outline or text. On mobile stack panels and preserve labels and focus.
- **Interactions and data:** Reuse P05 form prefilled from server; show version/status; before/after diff; reason when required; dirty guard; future-availability warning; conflict refetch and explicit re-review.
- **Endpoint candidates from inspected inventory:** GET /provider/vm-templates/{id}; PATCH /provider/vm-templates/{id}; POST lifecycle endpoints if eligible. Verify methods/DTOs/role/organization against local source before wiring; unavailable capabilities remain visibly unavailable.
- **GSAP / visual feedback:** Animate changed-field highlights and comparison panel; preserve focus.
- **Acceptance gate:** Historical orders unchanged; concurrency and audit evidence; do not overwrite newer version. Capture actual screenshot and record read/mutation test evidence or exact blocker.

### P07 — Pricing configuration (Batch P-B)
- **Route:** `/provider/pricing; /provider/pricing/:versionId`.
- **Reference:** [visuals/P07.png](visuals/P07.png).
- **Visual composition:** Versioned pricing rules, transparent units and publishing. Main layout: editor pattern. Use the shared shell and page heading, then arrange Versions, Compute rules, Storage rules, Network rules, Other fees, Review changes in the hierarchy shown by the reference. Keep primary action prominent only if supported; secondary actions outline or text. On mobile stack panels and preserve labels and focus.
- **Interactions and data:** Active version header; version history; editable draft rules grouped by actual DTO; unit/currency labels; backend preview only if provider-authorized; compare current vs proposed; publish with confirmation/reason if required.
- **Endpoint candidates from inspected inventory:** GET/POST /pricing/versions; GET/PATCH /pricing/versions/{id}; POST /pricing/versions/{id}/activate, /retire; POST/PATCH/DELETE rules under /pricing/versions/{id}/rules; GET /provider/pricing/history. Verify methods/DTOs/role/organization against local source before wiring; unavailable capabilities remain visibly unavailable.
- **GSAP / visual feedback:** Version selection transition; diff highlights; reveal only authoritative preview.
- **Acceptance gate:** Admin-only mutations per guards; historical versions read-only; no client-side authoritative margin or quote; snapshot integrity. Capture actual screenshot and record read/mutation test evidence or exact blocker.

### P08 — Negotiation policies (Batch P-B)
- **Route:** `/provider/policies`.
- **Reference:** [visuals/P08.png](visuals/P08.png).
- **Visual composition:** Define the rules that constrain future negotiations. Main layout: editor pattern. Use the shared shell and page heading, then arrange Discount rules, Attempts & duration, Eligibility, Approval thresholds, Restrictions, Review in the hierarchy shown by the reference. Keep primary action prominent only if supported; secondary actions outline or text. On mobile stack panels and preserve labels and focus.
- **Interactions and data:** Active policy/version and draft form; display limits, eligibility, promotion and escalation only if DTO supports; explain precedence from service; policy evaluator with actual response; changed rules summary; save/publish separate.
- **Endpoint candidates from inspected inventory:** GET/POST /provider/negotiation-policies; GET/PATCH /provider/negotiation-policies/{id}; POST /provider/negotiation-policies/{id}/activate, /deactivate; POST /provider/negotiation-policies/evaluate. Verify methods/DTOs/role/organization against local source before wiring; unavailable capabilities remain visibly unavailable.
- **GSAP / visual feedback:** Threshold visual guides tied to inputs; reveal evaluation output; no decorative fake result.
- **Acceptance gate:** Reject contradictory values; admin-only mutation; future offers constrained, accepted offers untouched. Capture actual screenshot and record read/mutation test evidence or exact blocker.

### P09 — Deals & approvals (Batch P-C)
- **Route:** `/provider/deals`.
- **Reference:** [visuals/P09.png](visuals/P09.png).
- **Visual composition:** Prioritize negotiated offers that need review. Main layout: table pattern. Use the shared shell and page heading, then arrange Deal, Customer, Configuration, Final price, Discount, Expiry / Status in the hierarchy shown by the reference. Keep primary action prominent only if supported; secondary actions outline or text. On mobile stack panels and preserve labels and focus.
- **Interactions and data:** Queue counts; filters; expiry priority only from actual timestamp; review CTA for eligible records; inspect deal links; no automatic approval.
- **Endpoint candidates from inspected inventory:** GET /provider/deals; GET /provider/offers/pending-review. Verify methods/DTOs/role/organization against local source before wiring; unavailable capabilities remain visibly unavailable.
- **GSAP / visual feedback:** Queue-card stagger; focus-safe expiry emphasis; filter transition.
- **Acceptance gate:** Counts reconcile; pending state only from API; no invented discounts. Capture actual screenshot and record read/mutation test evidence or exact blocker.

### P10 — Deal details (Batch P-C)
- **Route:** `/provider/deals/:dealId`.
- **Reference:** [visuals/P10.png](visuals/P10.png).
- **Visual composition:** Inspect requirements, transcript and accepted pricing context. Main layout: deal pattern. Use the shared shell and page heading, then arrange Requirements, Conversation, Price breakdown, Policy, History, Decision in the hierarchy shown by the reference. Keep primary action prominent only if supported; secondary actions outline or text. On mobile stack panels and preserve labels and focus.
- **Interactions and data:** Two-column transcript and structured requirements; original/final price, discount, policy version, margin only authorized; internal notes distinct; review CTA only eligible; show exact expiry and persisted events.
- **Endpoint candidates from inspected inventory:** GET /provider/deals/{id}; other provider-authorized resources only. Verify methods/DTOs/role/organization against local source before wiring; unavailable capabilities remain visibly unavailable.
- **GSAP / visual feedback:** Transcript reveal in batches; comparison expansion; do not animate every historical message.
- **Acceptance gate:** No internal prompts/secrets; provider-only data never enters customer cache; map deal ID vs offer ID explicitly. Capture actual screenshot and record read/mutation test evidence or exact blocker.

### P11 — Manual deal review (Batch P-C)
- **Route:** `/provider/deals/:dealId/review`.
- **Reference:** [visuals/P11.png](visuals/P11.png).
- **Visual composition:** Review an exception with explicit accountability. Main layout: compare pattern. Use the shared shell and page heading, then arrange Requested offer, Policy constraints, Decision, Reason, Impact, Confirm in the hierarchy shown by the reference. Keep primary action prominent only if supported; secondary actions outline or text. On mobile stack panels and preserve labels and focus.
- **Interactions and data:** Side-by-side requested terms and policy constraints; approve/reject/override only if eligible and granted; required reason, explicit old/new diff; confirm outcome and refetch; reject stale state; new offer needs customer confirmation.
- **Endpoint candidates from inspected inventory:** GET /provider/deals/{id}; POST /provider/deals/{id}/override; POST /provider/offers/{id}/approve, /reject. Verify methods/DTOs/role/organization against local source before wiring; unavailable capabilities remain visibly unavailable.
- **GSAP / visual feedback:** Decision panel expansion; change highlights; restrained confirmation transition.
- **Acceptance gate:** Provider approval never equals customer acceptance; no arbitrary price; actual DTO/permission reason requirements and audit. Capture actual screenshot and record read/mutation test evidence or exact blocker.

### P12 — Order management (Batch P-D)
- **Route:** `/provider/orders; /provider/orders/:orderId`.
- **Reference:** [visuals/P12.png](visuals/P12.png).
- **Visual composition:** Track agreement, payment and provisioning separately. Main layout: table pattern. Use the shared shell and page heading, then arrange Order, Customer, Configuration, Agreed rate, Payment, Provisioning in the hierarchy shown by the reference. Keep primary action prominent only if supported; secondary actions outline or text. On mobile stack panels and preserve labels and focus.
- **Interactions and data:** List and refresh-safe detail; status/customer/date/cycle filters; agreement snapshot; payment/invoice/VM links; persisted job timeline, safe failure reason; retry/cancel only when real endpoint and policy permit, never assume createJob is retry.
- **Endpoint candidates from inspected inventory:** GET /provider/orders; GET /provisioning/orders/{orderId}; GET /provisioning/jobs/{id}; POST /provisioning/jobs only if exact contract permits intended operation. Verify methods/DTOs/role/organization against local source before wiring; unavailable capabilities remain visibly unavailable.
- **GSAP / visual feedback:** Timeline reveal from persisted events; orbit only during real pending job.
- **Acceptance gate:** One intended order/VM; no direct arbitrary state editing; no claim that paid means provisioned; no customer-only endpoint fallback. Capture actual screenshot and record read/mutation test evidence or exact blocker.

### P13 — Virtual machine management (Batch P-D)
- **Route:** `/provider/vms`.
- **Reference:** [visuals/P13.png](visuals/P13.png).
- **Visual composition:** Observe infrastructure states across your organization. Main layout: table pattern. Use the shared shell and page heading, then arrange VM, Customer, Configuration, State, Health, Last event in the hierarchy shown by the reference. Keep primary action prominent only if supported; secondary actions outline or text. On mobile stack panels and preserve labels and focus.
- **Interactions and data:** Status count cards; filters customer/state/template/region/health as supported; compact VM icon; grid/table if justified; exceptions link; detail navigation; no bulk write.
- **Endpoint candidates from inspected inventory:** GET /provider/vms; GET /provider/analytics/vms. Verify methods/DTOs/role/organization against local source before wiring; unavailable capabilities remain visibly unavailable.
- **GSAP / visual feedback:** Metric entrance; real utilization bars; status transition only on actual change.
- **Acceptance gate:** Scoped records; persisted status; no fabricated IP, uptime or health. Capture actual screenshot and record read/mutation test evidence or exact blocker.

### P14 — Provider VM details (Batch P-D)
- **Route:** `/provider/vms/:vmId`.
- **Reference:** [visuals/P14.png](visuals/P14.png).
- **Visual composition:** Inspect simulated infrastructure and operational events. Main layout: detail pattern. Use the shared shell and page heading, then arrange Overview, Configuration, Usage, Lifecycle events, Billing, Job in the hierarchy shown by the reference. Keep primary action prominent only if supported; secondary actions outline or text. On mobile stack panels and preserve labels and focus.
- **Interactions and data:** Infrastructure summary with simulation badge, customer/order links, specs, actual health/time, usage and event panels; lifecycle actions only explicit provider grant; reason/impact confirmation; failed job links to P12.
- **Endpoint candidates from inspected inventory:** GET /provider/vms; GET /provisioning/orders/{orderId} where authorized; verify detail/usage/action endpoints in local controllers. Verify methods/DTOs/role/organization against local source before wiring; unavailable capabilities remain visibly unavailable.
- **GSAP / visual feedback:** Server artwork reveal; actual resource chart and timeline animation.
- **Acceptance gate:** No real shell or unauthorized resource edits; if list contains only summary, say detail unavailable rather than call customer-only VM endpoints. Capture actual screenshot and record read/mutation test evidence or exact blocker.

### P15 — Billing management (Batch P-E)
- **Route:** `/provider/billing`.
- **Reference:** [visuals/P15.png](visuals/P15.png).
- **Visual composition:** Reconcile issued, paid and outstanding amounts. Main layout: finance pattern. Use the shared shell and page heading, then arrange Issued, Recorded paid, Outstanding, Credits, Charge breakdown, Recent invoices in the hierarchy shown by the reference. Keep primary action prominent only if supported; secondary actions outline or text. On mobile stack panels and preserve labels and focus.
- **Interactions and data:** Period/currency filters; distinguish estimates, issued, recorded-paid and outstanding; per-currency KPI cards and charge breakdown; reconciliation/job failure state only if reported; linked invoices; adjustment/credit only real authorized endpoint.
- **Endpoint candidates from inspected inventory:** GET /provider/analytics/billing; GET /provider/invoices; verify additional provider billing contracts. Verify methods/DTOs/role/organization against local source before wiring; unavailable capabilities remain visibly unavailable.
- **GSAP / visual feedback:** Chart reveal and currency/filter transitions; no animated fabricated totals.
- **Acceptance gate:** No currency mixing; no real payment fields; ledger values authoritative; unavailable mutations read-only. Capture actual screenshot and record read/mutation test evidence or exact blocker.

### P16 — Invoice management (Batch P-E)
- **Route:** `/provider/invoices; /provider/invoices/:invoiceId`.
- **Reference:** [visuals/P16.png](visuals/P16.png).
- **Visual composition:** Review historical invoices and recorded payment status. Main layout: table pattern. Use the shared shell and page heading, then arrange Invoice, Customer, Period, Issued / Due, Total / Balance, Status in the hierarchy shown by the reference. Keep primary action prominent only if supported; secondary actions outline or text. On mobile stack panels and preserve labels and focus.
- **Interactions and data:** Filterable list and refresh-safe detail from permitted records; itemized historical snapshot if returned; payment/credit/adjustment history; download/issue/cancel/refund only supported grants; no total editing.
- **Endpoint candidates from inspected inventory:** GET /provider/invoices; verify provider detail/download/mutation routes; do not use customer-only /invoices/{id}. Verify methods/DTOs/role/organization against local source before wiring; unavailable capabilities remain visibly unavailable.
- **GSAP / visual feedback:** Detail drawer/page transition; subtle line-item entrance.
- **Acceptance gate:** Immutable snapshot and metered usage; protect download; unsupported line details explicit. Capture actual screenshot and record read/mutation test evidence or exact blocker.

### P17 — Revenue analytics (Batch P-F)
- **Route:** `/provider/analytics/revenue`.
- **Reference:** [visuals/P17.png](visuals/P17.png).
- **Visual composition:** Understand revenue, discount and conversion trends. Main layout: analytics pattern. Use the shared shell and page heading, then arrange Issued revenue, Recorded payments, Overdue, Conversion, Discount distribution, Revenue trend in the hierarchy shown by the reference. Keep primary action prominent only if supported; secondary actions outline or text. On mobile stack panels and preserve labels and focus.
- **Interactions and data:** Date/granularity/currency controls per contract; line/bar/donut and funnel when data available; chart legend toggle and keyboard table alternative; definitions, freshness; export only if supported.
- **Endpoint candidates from inspected inventory:** GET /provider/analytics/revenue, /billing, /discounts, /deals. Verify methods/DTOs/role/organization against local source before wiring; unavailable capabilities remain visibly unavailable.
- **GSAP / visual feedback:** Animate path/arc from real samples; preserve axes and avoid reanimate on polling.
- **Acceptance gate:** Reconcile ledger definitions; gaps not zero; no mixed currency; no invented series. Capture actual screenshot and record read/mutation test evidence or exact blocker.

### P18 — Usage analytics (Batch P-F)
- **Route:** `/provider/analytics/usage`.
- **Reference:** [visuals/P18.png](visuals/P18.png).
- **Visual composition:** Monitor simulated fleet utilization and capacity. Main layout: analytics pattern. Use the shared shell and page heading, then arrange Runtime, Billable units, VM creation, State distribution, Utilization, Capacity in the hierarchy shown by the reference. Keep primary action prominent only if supported; secondary actions outline or text. On mobile stack panels and preserve labels and focus.
- **Interactions and data:** Date/template/customer/status controls only as supported; runtime and unit labels; VM creation trend and state distribution; CPU/RAM/storage/network only actual samples; link filtered VM list; capacity per pool.
- **Endpoint candidates from inspected inventory:** GET /provider/analytics/vms; GET /provider/capacity-pools; GET /provider/capacity-pools/{id}/availability; verify dedicated usage aggregation. Verify methods/DTOs/role/organization against local source before wiring; unavailable capabilities remain visibly unavailable.
- **GSAP / visual feedback:** Reveal data series and capacity bars; accessible legend toggle.
- **Acceptance gate:** No fabricate CPU/network samples from VM count; gaps explicit; units and scope verified. Capture actual screenshot and record read/mutation test evidence or exact blocker.

### P19 — Support management (Batch P-G)
- **Route:** `/provider/support; /provider/support/:ticketId`.
- **Reference:** [visuals/P19.png](visuals/P19.png).
- **Visual composition:** Resolve customer requests in a scoped support workspace. Main layout: support pattern. Use the shared shell and page heading, then arrange Ticket queue, Conversation, Customer context, Assignee, Status, Related resources in the hierarchy shown by the reference. Keep primary action prominent only if supported; secondary actions outline or text. On mobile stack panels and preserve labels and focus.
- **Interactions and data:** Queue filters; detail split conversation/context; public reply vs internal note unmistakable only if backend supports; assign, reply, escalate/close per grants; preserve draft on failure.
- **Endpoint candidates from inspected inventory:** GET /support/tickets; GET /support/tickets/{id}; PATCH /support/tickets/{id}/assign, /status; POST /support/tickets/{id}/messages. Verify methods/DTOs/role/organization against local source before wiring; unavailable capabilities remain visibly unavailable.
- **GSAP / visual feedback:** Queue selection, drawer and new-reply entrance; no forced scroll.
- **Acceptance gate:** Internal notes never leak; staff only assigned/permitted records; no fake SLA or assignment. Capture actual screenshot and record read/mutation test evidence or exact blocker.

### P20 — Audit logs (Batch P-G)
- **Route:** `/provider/audit`.
- **Reference:** [visuals/P20.png](visuals/P20.png).
- **Visual composition:** Trace authorized events with immutable evidence. Main layout: table pattern. Use the shared shell and page heading, then arrange Timestamp, Actor, Action, Entity, Outcome, Request ID in the hierarchy shown by the reference. Keep primary action prominent only if supported; secondary actions outline or text. On mobile stack panels and preserve labels and focus.
- **Interactions and data:** Read-only chronological table; filters actor/action/entity/date/outcome/request ID per API; detail drawer before/after and reason, correlation, redacted metadata; related links scoped.
- **Endpoint candidates from inspected inventory:** GET /audit/logs; GET /audit/logs/entity/{entityType}/{entityId} (verify provider scope). Verify methods/DTOs/role/organization against local source before wiring; unavailable capabilities remain visibly unavailable.
- **GSAP / visual feedback:** Drawer transition and diff highlight; no animation implying mutation.
- **Acceptance gate:** No edit/delete/append control; redact sensitive metadata; actual events only; verify tenant scope. Capture actual screenshot and record read/mutation test evidence or exact blocker.

### P21 — Provider settings (Batch P-G)
- **Route:** `/provider/settings`.
- **Reference:** [visuals/P21.png](visuals/P21.png).
- **Visual composition:** Manage supported profile and workspace preferences. Main layout: form pattern. Use the shared shell and page heading, then arrange Profile, Organization, Notifications, Security, Announcements, Simulation settings in the hierarchy shown by the reference. Keep primary action prominent only if supported; secondary actions outline or text. On mobile stack panels and preserve labels and focus.
- **Interactions and data:** Sectioned profile/preferences form; read-only role/organization where not editable; save actual fields; local theme preference distinctly labeled; session security and sign out all; announcement/simulation editor only with verified endpoint.
- **Endpoint candidates from inspected inventory:** GET/PATCH /users/me; GET /auth/me; POST /auth/logout-all; verify provider settings/announcements contracts. Verify methods/DTOs/role/organization against local source before wiring; unavailable capabilities remain visibly unavailable.
- **GSAP / visual feedback:** Section reveal and saved-state feedback after response.
- **Acceptance gate:** No API keys, raw AI prompts, arbitrary system config or fake persistence; preserve simplified customer auth. Capture actual screenshot and record read/mutation test evidence or exact blocker.

### P22 — Team management (Batch P-G)
- **Route:** `/provider/team; /provider/team/:memberId`.
- **Reference:** [visuals/P22.png](visuals/P22.png).
- **Visual composition:** Manage organization access within granted permissions. Main layout: table pattern. Use the shared shell and page heading, then arrange Member, Role, Granted scope, Status, Last activity, Actions in the hierarchy shown by the reference. Keep primary action prominent only if supported; secondary actions outline or text. On mobile stack panels and preserve labels and focus.
- **Interactions and data:** Members/detail only if scoped data exists; invite/edit/revoke only dedicated authorized flow; otherwise design a polished capability-unavailable state and link to supported settings; never infer membership from customers or audit records.
- **Endpoint candidates from inspected inventory:** No dedicated team endpoint confirmed in retrieved inventory; inspect local controllers and grants. Verify methods/DTOs/role/organization against local source before wiring; unavailable capabilities remain visibly unavailable.
- **GSAP / visual feedback:** Role matrix/drawer transition if supported; static capability notice otherwise.
- **Acceptance gate:** No self-promotion or fabricated members; last-admin and revocation server enforced if supported; mark blocked where missing. Capture actual screenshot and record read/mutation test evidence or exact blocker.

### P23 — Provider notifications (Batch P-G)
- **Route:** `/provider/notifications`.
- **Reference:** [visuals/P23.png](visuals/P23.png).
- **Visual composition:** Stay informed about relevant platform events. Main layout: notifications pattern. Use the shared shell and page heading, then arrange Unread, All events, Deal review, Operations, Billing, Support in the hierarchy shown by the reference. Keep primary action prominent only if supported; secondary actions outline or text. On mobile stack panels and preserve labels and focus.
- **Interactions and data:** Read/unread tabs; grouped event list, icon by category, timestamp and scoped deep link; header bell count from API; mark read/all if permitted; safe stale link fallback.
- **Endpoint candidates from inspected inventory:** GET /notifications; GET /notifications/unread-count; PATCH /notifications/{id}/read; PATCH /notifications/read-all. Verify methods/DTOs/role/organization against local source before wiring; unavailable capabilities remain visibly unavailable.
- **GSAP / visual feedback:** New unread highlight, row transition and drawer; no fake notification.
- **Acceptance gate:** Correct audience, persisted read state, no customer feed leakage or unsafe URLs. Capture actual screenshot and record read/mutation test evidence or exact blocker.

## 9. Execution batches and checkpoints
| Batch | Screens | Gate |
|---|---|---|
| P-A | P01–P03 | Provider role shell, dashboard, customers, tenant isolation and customer regression |
| P-B | P04–P08 | Template create/edit/lifecycle, pricing version and policy evaluation; admin/staff grant tests; historical snapshots |
| P-C | P09–P11 | Review queue, persisted transcript, explicit decision/override, expiry/conflict and customer confirmation separation |
| P-D | P12–P14 | Orders, jobs, VMs, simulated boundaries and actual state evidence |
| P-E | P15–P16 | Billing reconciliation, invoice scope, currency and immutable history |
| P-F | P17–P18 | Analytics definitions, real chart series, filters, accessible tables |
| P-G | P19–P23 | Support, audit, settings, team capability, notification audience and session safety |

For each batch: review `visuals/Batch-P*.png` and individual references; implement shared pieces before composition; perform screen-level API wiring and verification; run web build and relevant tests; inspect actual browser screenshot 1440/1024/390, dark mode, keyboard and motion. Fix visual differences before proceeding. Use `visuals/P01-dark.png` and `visuals/P01-mobile.png` as responsive/theme guidance. Compare reference to rendered UI rather than declaring a matching design from source alone. Screenshot board is a design guide, not pixel-exact acceptance; adapt to actual data and approved customer aesthetic. Record any departure and reason. If browser tooling unavailable report blocker and give owner manual steps, do not claim visual pass. Continue independent screens even with a blocked endpoint; never weaken backend. Prioritize L1 then L2/L3 within dependency order; optional features missing backend should not hold essential workflow hostage.

## 10. Visual acceptance — prevent MP01 rework
At 1440px: sidebar ~248px, no oversized scrollbar, cards aligned, title and action balanced, hero readable with actual artwork, KPI numbers stable, no horizontal overflow, no accidental global yellow/dark-teal splash theme. At 390px: drawer operable, no clipped controls, readable labels, chart scroll contained, forms single column. Dark mode: consistent surface/text contrast, chart legend visible. At 320px and 200% zoom: actions remain reachable. Check computed styles and screenshot actual React routes, not HTML fixture alone. Inspect image natural sizes/network, GSAP animations on actual route change and async load, reduced-motion, focus retention, no console errors, no layout jump. Verify design coverage for all 23 references. Tables use actual semantic rows and accessible controls; don't insert giant hero on every screen. Meaningful artwork required on dashboard/catalog/deal/operations; status timelines and charts count as visual features on remaining pages. Never use illustrative sample numbers to fill empty data. Customer MP01.1 screenshots should remain visually unchanged. Preserve original splash/onboarding/auth files and hashes. No unapproved color palette.

## 11. Testing and safety gate
Run from root after each batch: `npm run build --workspace @cloudpilot/web`; inspect available test scripts and run targeted Vitest (`npm exec --workspace @cloudpilot/web -- vitest run <actual paths>`), existing auth/splash/customer regression tests. Final: web build, backend build/unit regression if available (`npm run build --workspace @cloudpilot/api`, `npm run test:unit` after inspecting scripts), docs checks where applicable, `git diff --check` (read-only). Do not claim passed without executing. Use existing framework; if browser automation installed, use it for live screenshots, keyboard and route/role tests. If unavailable, manual test instructions with clear pending state. Use isolated disposable test DB for integration/E2E; no destructive tests on owner's database. Report environment failures separately from code failures.

Required cases: valid admin and staff login, customer denied provider routes/API, provider denied customer-only routes, guest direct URL, expiry and logout/cache clear, unauthorized organization ID substitution, admin-only mutations blocked for staff, role-specific navigation, theme persistence without public regression, all P01–P23 routes refresh-safe, query pagination/filter error handling, stale/duplicate mutation, template active/inactive customer visibility, draft publish and historical invoice unchanged, policy evaluation, pending deal approve/reject/override with reason and expiry, no automatic customer acceptance, payment/provisioning separation, simulated job state after reload, currency isolation, no invented analytics, support internal-note privacy, audit read-only, team capability missing state, notification read persistence and safe deep links. Test 320/390/768/1024/1440, 200% zoom, light/dark, reduced motion, no overflow, no errors. Record actual sample inputs/outputs without secrets. If a backend endpoint is absent, status BLOCKED for affected behavior, not 100% functional.

## 12. Scope protection and final report
Do not modify `apps/api/`, `database/`, `compose.yaml`, original theme files, splash/onboarding/auth design, MP01.1 customer feature code unless a narrowly necessary shared adapter is justified and regression-tested. No real infrastructure/payment, no credential changes. Do not implement MP03 legal content or redesign customer portal. Record all modified paths and reasons. Check hashes of protected themes and compare baseline files/diffs. No GitHub operations and no commits. Maintain persistent tracker and endpoint ledger; update after every screen. If context limits interrupt, write exact next screen, outstanding tests and commands; next session reads this document and tracker rather than restarting.

Final report must include 23-row P-ID matrix: route, visual reference, implemented UI, endpoint verified, mutation result, screenshot, test outcome, blockers; completed batch count; file diff summary; theme hashes; image asset list and verified loads; actual GSAP behavior and reduced motion; build/test commands and results; live API/DB health; provider admin/staff/customer isolation evidence; customer regression; missing endpoints and minimal proposed separate backend changes (do not implement); startup instructions; no GitHub operations confirmation. Include only actual test outcomes; mark skipped/blocked. Owner will inspect output and manually commit/push/PR. Definition of done is approved UI + supported live functionality + explicit remaining blockers + successful build/regression, not number of route placeholders.

**Begin actual implementation immediately. Read references, build P-A first, integrate each screen, verify visuals before next batch, continue P-B through P-G. Preserve everything that works.**
