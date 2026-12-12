# CloudPilot — Frontend Master Architecture & Development Roadmap

**Version:** 1.0 | **Date:** 12 December 2026 | **Status:** implementation specification, subject to live backend contract verification

**Product:** AI-Powered Cloud Negotiation and Provisioning Portal  
**Tagline:** Negotiate. Provision. Scale.  
**Target:** `supporting-documents/planning/CloudPilot-Frontend-Architecture-Roadmap.md`

## 0. Authority and coding-agent instructions

Read this file alongside `CloudPilot-Architecture.md` (A), `CloudPilot-Master-Development-Roadmap.md` (R), the existing backend development roadmap in the repository, actual API controllers/DTOs/OpenAPI, and finalized diagrams. This specification derives product scope from A §§1–25 and implementation constraints from R §§0–19. The supplied theme archive contains three real CSS files, not React components. Latest user startup instructions govern navigation. R supersedes A's historical Next.js and navy/cyan recommendations: React SPA, TypeScript, TSX, CSS, NestJS REST, PostgreSQL, Docker and GitHub. Do not rename `apps/web/`, `apps/api/`, or `database/`. Do not regenerate the backend or database to suit a frontend assumption.

**Verified inputs:** both supplied Markdown sources and all three CSS files. **Not verified:** live repository, installed package versions, completed backend endpoints, database migrations, separate backend roadmap and final UML/ERD. The upload does not contain those. All routes in this document are proposed browser routes; API paths are candidates from R §8, not claims of implemented endpoints. Before coding each slice, reconcile with actual contracts and record differences. If a required endpoint is absent, document the gap and seek an explicit backend change; do not invent successful responses or ship fake data. Mock adapters are allowed only in isolated tests or clearly labeled demo mode.

**Scope priorities:** L1 essential MVP; L2 strong academic project; L3 advanced/optional. All source features are represented below; optional features must not hold the core lifecycle hostage. Real cloud provisioning, real SSH, physical infrastructure, real payment settlement, actual OS installation, multi-region infrastructure and enterprise identity federation are out of semester scope. Display simulation labels prominently.

## 1. Product experience and information architecture

CloudPilot is a cloud commerce and operations platform, combining guided AI sales, deterministic negotiation, infrastructure lifecycle, metering, billing, and administration. The user must always know what they own, what they agreed to pay, what is happening now, and what action is possible next. Provider administrators need evidence, controls and exceptions rather than a second customer chatbot.

### 1.1 Startup and role flow (mandatory)

```mermaid
flowchart TD
  A[Fresh public launch: branded splash] --> B[Public onboarding / marketing information desk]
  B --> C[Login or signup]
  C --> D[Server session and verification check]
  D -->|Customer| E[Customer Home]
  D -->|Provider administrator| F[Provider Home]
  D -->|Optional staff| G[Scoped support workspace]
  E --> H[First-visit guided setup inside Home]
  H --> I[AI negotiation or catalog]
  I --> J[Offer review]
  J --> K[Explicit order confirmation]
  K --> L[Provisioning]
  L --> M[My VM]
  M --> N[Usage and billing]
  M --> O[Upgrade or termination]
  F --> P[Catalog pricing policies and deal review]
  P --> J
  F --> Q[Operations analytics and audit]
```

Public onboarding is one rich scrolling screen, not a multi-slide tutorial. A §6 module 3 also requires personalized onboarding after registration: reconcile by placing a resumable guided setup on the first authenticated Home screen; `/app/setup` is an optional resume/deep-link surface within the customer shell, not a mandatory pre-Home redirect. If backend requires email verification, it is an authentication gate before the successful-login definition. Returning authenticated users and protected deep links restore the intended authorized destination without replaying marketing. Fresh public root launches show splash once per browser session; no forced delay, no splash on internal navigation. On signout clear sensitive cache and return to public landing. Preserve safe local return paths only; never redirect to arbitrary external URLs.

### 1.2 Navigation hierarchy

Public header: logo, How it works, Features, Pricing, For customers, For providers, FAQ, Contact; right-aligned Log in and Sign up always discoverable, including mobile menu. Footer: same anchor links plus Terms, Privacy, contact and simulation disclosure. Public links point to sections of `/`; standalone URLs can redirect to matching anchors if existing links require them.

Customer sidebar: **Overview**; **Acquire** (AI Negotiation, Catalog, Offers, Orders); **Operate** (My VMs, Usage); **Finance** (Billing, Invoices); **Help** (Support); **Account** (Notifications, Profile, Security, Activity). Keep AI Negotiation a prominent primary action; do not create duplicate destinations for the same resource. Customer header: breadcrumb, optional scoped search, notification bell/unread count, theme switch, avatar menu/logout. Active route and parent group indicated with token-based highlight and `aria-current`.

Provider sidebar: **Overview**; **Commerce** (Customers, VM Templates, Pricing, Negotiation Policies, Deals); **Operations** (Orders, Virtual Machines); **Finance** (Billing, Invoices); **Insights** (Revenue, Usage Analytics); **Governance** (Support, Audit Logs, Settings, Team when enabled). Pending review and failure counts come from server. Provider header shows role label; never offer public registration as administrator. Staff sees only explicitly granted support routes; backend is final authorization authority.

Mobile: collapsible drawer with focus management, top bar and contextual page action; tables scroll within their own region or use equivalent labeled cards. Keep actions reachable without horizontal page scroll. Chat uses history and summary drawers/tabs rather than three squeezed columns. Back navigation restores filters and scroll; detail pages use stable IDs and breadcrumbs. No global search if a scoped search contract is missing; local table filters remain usable.

### 1.3 Layout rules (proposed)

- Desktop ≥1200 CSS px: 248px sidebar, 64px header, fluid main area, optional contextual rail ~320px; customer dashboard 12-column grid; provider tables full canvas. Use these as layout constants, not theme replacements.
- Tablet 768–1199: collapsible sidebar, two-column cards when readable, context rail drawer. Mobile 320–767: one column, menu drawer, sticky action area where needed, no obscured content.
- Page hierarchy: breadcrumb → title and one primary CTA → context/status → decision-critical content → supporting data → history. Destructive actions in separate lower-priority area. Every screen has a meaningful heading, landmarks and keyboard navigation.
- Use short labels, concise explanation, explicit action verbs. Display monetary amount with currency and unit, metric with unit and sample time, local date plus timezone when consequential. Never silently show an unknown value as zero.

## 2. Theme: non-negotiable source files

Place the unmodified supplied files at:

```text
apps/web/src/theme/app_colors.css
apps/web/src/theme/app_sizes.css
apps/web/src/theme/app_theme.css
```

The original theme archive already has `src/theme/`; extract it **into `apps/web/`**, not into `apps/web/src/`. The theme entry includes Google Fonts Inter 400/500/600, then imports the other two CSS files. Import it once from the existing Vite entry (if `src/main.tsx`):

```tsx
import './theme/app_theme.css';
```

Keep CSS Modules for feature styles. `design-system/` is for shared components and semantic recipes, not a duplicate token store. Apply `data-theme="light"` or `data-theme="dark"` on the root HTML element; default to system preference unless user selected a mode; persist non-sensitive preference, initialize before paint, respond to system changes in system mode. No hardcoded brand colors in component CSS. No Tailwind default palette, gradients or external UI kit defaults. Use semantic roles instead of raw colors for light/dark compatibility.

| Token | Value / role |
|---|---|
| `--cp-color-primary` | #43632E forest green |
| `--cp-color-primary-light` | #3D6358 |
| `--cp-color-primary-lighter` | #4E7B6E |
| `--cp-color-secondary` | #8E9B82 sage |
| `--cp-color-tertiary` | #D97B66 terracotta |
| `--cp-color-neutral-background` | #F7F5F0 |
| `--cp-color-card-background` | #F2EFE9 |
| `--cp-color-dark-card` | #222926 |
| `--cp-color-dark-on-surface` | #E8E4DE |
| `--cp-color-success` | #4A7C59 |
| `--cp-color-warning` | #D97B66 |
| `--cp-color-error` | #7A2E1E |
| `--cp-color-info` | #3D6358 |
| `--cp-gradient-hero` | supplied diagonal #3A5728 → primary → #5A7A3E |

Use `--cp-background`, `--cp-surface`, `--cp-on-surface`, `--cp-primary`, `--cp-on-primary`, `--cp-outline`, `--cp-divider`, `--cp-muted-text` for semantic mapping. Dark mode uses dark card for both background and surface per supplied file; differentiate with spacing, borders and hierarchy rather than inventing a new palette. Raw warning/secondary fills with light text may fail contrast: test all pairs and choose existing darker foreground or outline treatment; if no supplied pairing passes, record a design exception for owner approval, do not silently edit original CSS. Same check for dark error and focus rings.

Typography: Inter via `--cp-font-family`; use shipped `.cp-text-*` classes or the corresponding four token properties. Display sizes 57/45/36, headline 32/28/24, title 22/16/14, body 16/14/12, label 14/12/11, button 14 weight 600. Use smaller existing heading styles on mobile, not an unrelated scale. Use tabular numerals for money and metrics. Spacing 2,4,8,12,16,20,24,32,40,48,64; card radius 16 and padding 16/24; buttons 32/40/48 high, inputs 44; icons 12–32 and icon buttons 36/44/52; borders 1/1.5/2/3; elevations 0/1/2/4/8/16; durations 150/250/400/600ms. Reference variables instead of repeating literals. Prefer 44px touch targets even if compact visual button is smaller. Elevation tokens are lengths, not ready-made box shadows: compose consistent shadows using supplied neutral colors if needed.

```css
.card {
  background: var(--cp-surface);
  color: var(--cp-on-surface);
  padding: var(--cp-card-default-padding);
  border: var(--cp-card-border-width) solid var(--cp-outline);
  border-radius: var(--cp-card-border-radius);
}
.primaryButton {
  min-height: var(--cp-button-lg-height);
  padding-inline: var(--cp-button-lg-padding-h);
  background: var(--cp-primary);
  color: var(--cp-on-primary);
  border-radius: var(--cp-radius-md);
}
```

Brand: CloudPilot Orbit concept (A §14): central intelligence node, cloud contour, orbit and forward navigation arrow. Full wordmark, compact mark, loading/AI/provisioning and role variants. Use SVG with accessible label; no final artwork supplied. Splash draws orbit then cloud/arrow; AI processing restrained pulse; provisioning uses semantic warning/info/success rather than original cyan; error stops orbit. Respect shipped reduced-motion rule and implement a static mark/progress label. Do not use motion as the only status cue. Marketing images: create original branded infrastructure illustrations, example chat/configuration mockups and dashboard previews; use optimized SVG/WebP, responsive dimensions, alt text for meaningful content; label examples as illustrative. No fabricated customer logos, endorsements or performance statistics. External Inter import is an existing dependency; consider approved local hosting for offline demo/CSP/privacy, without altering visual metrics. Do not redistribute font files in this delivery.

## 3. Code architecture

```text
apps/web/
  public/brand/                       # approved logo, favicon, illustrations
  src/
    main.tsx                         # existing entry, global theme import once
    app/                             # App, router, providers, guards, config
    theme/                           # three original CSS files ONLY
    design-system/                   # Button, Input, Card, Dialog, Table, etc.
    layouts/                         # PublicLayout, CustomerLayout, ProviderLayout
    pages/                           # route composition; no domain logic
    features/
      splash/ marketing/ auth/ onboarding/ dashboard/
      catalog/ chat/ offers/ orders/ provisioning/ vms/ usage/
      billing/ invoices/ upgrades/ notifications/ support/ profile/
      provider-customers/ provider-catalog/ pricing/ policies/ deals/
      provider-operations/ provider-finance/ analytics/ audit/ settings/
    api/                             # HTTP client, generated types, error handling
    hooks/                           # reusable cross-feature hooks
    assets/                          # imported visual assets
    tests/                           # shared fixtures/helpers
```

These are target responsibilities, not a demand to reorganize existing working files. Inspect current tree and adapt names without moving established modules gratuitously. Features own `components/`, `hooks/`, `api.ts`, `types.ts` (only view types), `validation.ts`, `*.module.css`, tests as needed. Dependency direction: pages/layouts → features → design-system/API/shared utilities; no design-system imports from features, no circular imports. Reuse shared contract package if present. Generate DTO types from actual OpenAPI, keep generation deterministic and validate CI drift. Keep server data in TanStack Query (recommended if compatible), transient local state in React, URL search params for filters, React Hook Form + Zod for form UX if already compatible; don't mirror server entities into global state. No new global state library unless a demonstrated need. Lazy load route groups and charts; error boundary per shell, route-level loading.

Shared components: AppShell, Sidebar, TopBar, Breadcrumbs, PageHeader, SectionHeader, Button/IconButton, Card, MetricCard, StatusBadge, TextInput, Select, PasswordInput, Checkbox, FieldError, Alert, Toast, EmptyState, Skeleton, ErrorState, ConfirmDialog, Drawer, Tabs, DataTable, Pagination, FilterBar, DateRange, CurrencyAmount, MetricChart, EventTimeline, ProgressSteps, Logo, ThemeToggle, PermissionGate, SimulationBadge. Domain-specific components stay in features: OfferCard, VMCard, RequirementsSummary, PricingBreakdown, InvoiceLines, ProvisioningTimeline, DealReviewPanel. Accessibility: native semantics, visible labels, focus trap/restore in dialog, Escape when safe, screen reader status announcements, table captions, chart text/table alternatives, WCAG AA contrast, keyboard and reduced motion checks. Never convey status through color alone.

## 4. API, session and state contract

Browser → typed client → NestJS guard/DTO → domain service → PostgreSQL/worker → response → query cache. API base from validated public runtime/build configuration; no secret in Vite env. Prefer same-origin proxy or documented CORS with credentials. Use actual backend session mechanism (R recommends HttpOnly secure cookie + CSRF); do not introduce localStorage access/refresh tokens or trust role values from frontend. On boot use server session/me, handle pending separately from guest, role mapping based on returned claims; deny unauthorized routes and direct deep links. 401 clears/refreshes session according to actual API, 403 shows access denied, 404 scoped not found, 409 refetches stale entity, 422/400 maps validation, 429 respects retry guidance, 5xx/network provides retry. Keep requestId for support without leaking raw internals. Never auto-retry an ambiguous destructive mutation without backend idempotency/reconciliation. Cancel stale reads; disable duplicate actions while pending; reconcile success from server. Query keys include identity/scope, resource ID, page/filter; clear all user cache on logout/account switch. Store no sensitive chat/transcript or invoice data in persistent browser caches. Render AI text as sanitized text/Markdown, never executable HTML or arbitrary client tools.

All following API families are candidates relative to `/api/v1` (R §8); exact controller names, methods, DTOs, status enums and grants need live verification:

| Domain | Candidate contracts |
|---|---|
| Health/auth | GET `/health`, `/ready`, `/auth/me`; POST `/auth/register`, `/auth/login`, `/auth/logout`, `/auth/refresh-or-session`, `/auth/forgot-password`, `/auth/reset-password`, `/auth/verify-email` |
| Profile/setup | GET/PATCH `/me/profile`, `/me/security`, `/onboarding`; POST `/onboarding/complete` |
| Catalog/pricing/policy | GET `/vm-templates`, `/vm-templates/:id`; provider CRUD; POST `/pricing/quotes`, GET/POST `/pricing/versions`; GET/PUT `/provider/negotiation-policies` |
| Chat | GET/POST `/chat/sessions`; GET/POST `/chat/sessions/:id/messages` |
| Offers/orders | GET `/offers`, `/offers/:id`, `/orders`, `/orders/:id`; POST `/offers/:id/decline`, `/offers/:id/confirm`, `/orders/:id/cancel` |
| VM/provisioning | GET `/orders/:id/provisioning`, `/vms`, `/vms/:id`; PATCH `/vms/:id`; POST VM `start`, `stop`, `restart`, `terminate`; guarded provisioning retry |
| Usage/finance | GET `/vms/:id/usage`, `/vms/:id/events`, `/billing/summary`, `/invoices`, `/invoices/:id`, `/invoices/:id/download` |
| Changes | POST `/vms/:id/upgrade-requests`, GET `/upgrade-requests/:id`, confirm endpoint |
| Provider | `/provider/dashboard`, `/provider/customers`, `/provider/deals`, `/provider/orders`, `/provider/vms`, `/provider/analytics`, `/provider/audit-logs` |
| Notifications/support | GET `/notifications`, PATCH `/notifications/:id/read`; GET/POST `/support/tickets`, GET `/support/tickets/:id`, reply/assignment endpoints |

Provider pricing/template/policy edits, approval/override, billing adjustment, suspension, announcements, security actions, contact, preferences, search, account deletion, team and dashboard aggregation may require additional or differently named contracts. Treat these as verification items, not permission to fabricate endpoints. Pagination/filter/sort must use supported server parameters. No fetch-all workaround for sensitive datasets. Money uses backend decimal/minor-unit amounts and currency; formatting only on frontend. UTC transport/local display; expiry derived from server time where available; server validates final expiry. Poll persisted job/VM/offer state with bounded interval (proposed 2–5s active jobs, slower idle), stop terminal/hidden/unmounted, backoff errors; SSE only if already supported. No progress by fabricated timers. Metrics use backend-generated samples with freshness timestamp. Never calculate authoritative discount, balance, invoice or transition client-side.

## 5. Screen specifications — implementation contract

Each entry below defines route, module/priority, information hierarchy (top to bottom), interactive behavior, data/permission boundary and acceptance. All screens inherit shared loading/empty/error/unauthorized/success states and responsive/theme/accessibility rules. List screens use server pagination, search/filter/sort where supported, URL-persisted filters, refresh and row-level action grants. Detail routes fetch by ID, not only navigation state. Every mutation has validation, pending, success and failure states; confirmations for sensitive operations. L1/L2/L3 denote scope, not delivery order. Public section anchors are not mandatory separate pages.

### 5.1 Public experience and authentication

#### S01 — Splash (`/`, boot overlay; M1, L1; R P3)
- Full viewport hero gradient; centered Orbit logo, CloudPilot wordmark, tagline, understated loading indicator and accessible status text. No secondary menus or signup buttons here.
- Render a static fallback immediately; animate node → orbit → cloud → arrow → settled mark. Do not hold users after initialization. If session check fails, show retry or continue to public marketing without claiming authenticated status. Never display a private route behind splash before authorization.
- Acceptance: fresh unauthenticated entry shows splash then S02, no replay on navigation, static reduced-motion equivalent, session restoration and direct-link tests.

#### S02 — Public onboarding / information desk (`/`; M1, L1)
This is the principal marketing experience. Content order is deliberate: identity → problem/solution → proof of workflow → functionality → role value → cost/control → conversion. Use a spacious editorial layout and actual supplied colors, not a SaaS template with unrelated colors.

| Section / anchor | Exact content hierarchy and proposed copy | Visual asset and interaction |
|---|---|---|
| Header | CloudPilot logo; How it works, Features, Pricing, Customer benefits, Provider benefits, FAQ, Contact; Log in, Sign up | Sticky or accessible persistent header; menu drawer on mobile |
| Hero `#home` | Eyebrow: AI-powered cloud commerce; H1: Negotiate. Provision. Scale.; supporting text: Describe your workload, negotiate within provider policies, and manage your simulated cloud resources in one place. | Hero gradient, cloud/orbit illustration plus example chat and VM card; Start Negotiating → signup; Explore Provider Control Center → provider benefits |
| Mission `#mission` | Replace manual rental negotiation with transparent, validated and guided cloud commerce; bring customer and provider into one workflow | Diagram of conversation → validated agreement → infrastructure → billing; no unsubstantiated speed claims |
| AI preview `#preview` | Example request for a Linux web server for 30 days, AI clarification, suggested configuration, example offer, explicit review | Read-only or locally scripted preview labeled Example; never creates a real offer anonymously; CTA to signup |
| How it works `#how-it-works` | 1. Describe requirements. 2. Review and confirm a policy-validated deal. 3. Provision and manage simulated VMs, usage and invoices. | Three illustrated steps; links to corresponding feature explanations |
| Features `#features` | AI guidance; policy-constrained negotiation; configurable VM catalog; offer/order tracking; simulated provisioning and lifecycle; usage metering; transparent invoicing; scaling; provider controls and audit | Feature grid with small icon/illustration, benefit and capability; do not advertise optional unimplemented features as available |
| Customer benefits `#customers` | Clear offers, choice of billing cycle, resource visibility, usage and cost monitoring, upgrade without starting over | Customer dashboard illustrative preview; Start Negotiating → signup |
| Provider benefits `#providers` | Pricing/policy ownership, approval queues, templates/capacity, infrastructure operations, analytics, billing and traceability | Provider dashboard illustrative preview; Provider Login → login; no public provider-admin signup |
| VM preview `#infrastructure` | Explain CPU/RAM/storage/OS, provisioning stages, start/stop and simulated console | Example VM detail with simulation label; no real IP or credentials |
| Pricing `#pricing` | Hourly/daily/monthly concepts, base cost, validated discounts, usage/add-ons, estimates versus invoices; show current published rates only if public endpoint exists | Labeled illustrative example or public catalog values; no internal margin/policy exposure; Explore pricing → signup/catalog |
| Trust `#security` | Backend validation, role-scoped records, explicit confirmations, versioned prices and audit trail; simulation boundary and privacy | Architecture/control illustration; avoid claims of certifications or absolute security |
| FAQ `#faq` | What is CloudPilot? Are VMs real? Who sets prices? Can I change resources? How is billing calculated? What if provisioning fails? How do provider accounts work? | Accessible accordion, answer from architecture and implemented policy; no promised SLA |
| Contact `#contact` | Project contact/support information; name/email/topic/message only if real submission contract exists | Validated form or approved contact channel; never show fake submission success |
| Final CTA and footer | Ready to explore CloudPilot? Sign up / Log in; terms, privacy, links and simulation disclosure | Hero gradient CTA, compact logo; no fake testimonials, statistics or brands |

Asset brief: `public/brand/hero-cloud.svg`, `workflow.svg`, `customer-preview.webp`, `provider-preview.webp`, `vm-preview.webp` are proposed filenames; create original artwork or approved screenshots as implementation work. Do not pretend assets already exist. Hero text first on mobile, visuals below; reserve image aspect ratios, lazy-load below fold, do not lazy-load primary logo/hero unnecessarily. Use semantic section headings and anchor focus. Acceptance: all sections accessible in one page, top auth buttons always findable, keyboard/mobile checks, no backend-dependent fake content; anchor routes and browser history work.

#### S03 — Login (`/login`; M2, L1)
- Public auth layout: brand/return link, optional branded illustration, email and password, show/hide password, Log in, forgot-password link, create-account link. Optional remember-session only if backend supports it. Provider and customer share identity entry; role is determined by `/auth/me`, not a user-selected role.
- Validate fields; submit once; show generic invalid credentials, rate-limit feedback and verification-required state. Pending buttons and focus error summary. On success resolve role and navigate Home (or authorized preserved deep link). No password/token logging.
- Acceptance: customer/provider route split, rejected credentials, expired session, direct protected URL, no privilege escalation.

#### S04 — Registration (`/signup`; M2, L1)
- Brand, heading Create your CloudPilot account, full name, email, password/confirmation, optional company, intended use, preferred billing currency, terms acceptance with accessible links; show password rules from server. Customer-only sign-up, no role field.
- Client checks required/format/matching passwords and terms; server handles uniqueness, supported currency and password policy. Submit then verify if required; authenticated registration lands at customer Home with guided setup. If registration does not establish a session, show login next step rather than claiming login success.
- Acceptance: duplicate email, invalid fields, successful account creation, verification gate where applicable; no provider registration.

#### S05 — Forgot password (`/forgot-password`; M2, L2)
Email, explanatory text, Send reset instructions, neutral response that does not confirm account existence, return to login. Rate-limit and network failure handling. Verify recovery API before enabling; no simulated emails presented as delivered.

#### S06 — Reset password (`/reset-password`; M2, L2)
New password/confirmation, token validity state, submit and login link; token read from approved flow, scrub sensitive URL where practical, never log it. Expired/used token offers a new request. Acceptance: invalid/expired/reused token rejected server-side.

#### S07 — Email verification (`/verify-email`; M2, L2 or required gate)
Verification pending/success/failure, masked email if server provides it, resend with rate-limit state if supported, continue to role Home or login according to session. No bypass; verification token never persisted in browser storage.

#### S08 — Terms and privacy (`/terms`, `/privacy`; M1/M2, L1)
Readable versioned approved legal content, date, contact and return navigation; describe simulated service, data handling, responsibilities, cancellation policy and limitations only as actually approved. Do not invent legal policies. Registration must link the correct version; review copy with owner before release.

### 5.2 Customer portal

#### C01 — Home / overview (`/app`; M16, L1)
- Header: welcome name, account status, primary Start Negotiation and secondary Browse Catalog. First-visit guide (C02) appears within Home above operational content, dismiss/resume as allowed by backend. Suspension or pending approval alert precedes CTAs.
- KPI grid: active VMs, current usage (with unit), estimated bill and currency, next billing date, pending offers, account balance. Never sum different currencies without backend-supported conversion. Clicking a metric links to its scoped list.
- Main: AI quick-start prompt panel with examples; active VM cards (name/state/configuration/estimated cost/last updated); pending offer or provisioning status; usage and billing trend charts; recent invoices; recent activity; alerts and recommendations. Desktop two-column content, mobile priority is next action and active status. No entire screen consumed by chat.
- Data: customer dashboard endpoint if available, otherwise compose scoped resource queries with independent loading/error states. New account shows real empty data and useful CTA, not seeded fake VMs. Acceptance: first visit reaches Home, returning customer sees current records, all card links resolve, totals reconcile, partial endpoint failure leaves other panels usable.

#### C02 — Personalized setup (`/app/setup` or Home panel; M3, L1)
- Welcome and explanation of AI negotiation → workload category (web hosting, database, development, game server, file storage, AI/ML, testing, custom) → duration → billing preference → technical familiarity → example negotiation → recommendation → Start first negotiation. Use step indicator, back/next, inline validation, save/resume. Region/add-ons only when supported.
- Use existing registration/profile fields as prefill. Recommendations from supported catalog/backend, not invented price. Save progress through onboarding contracts; optional skip/dismiss only if permitted. Completion links to new AI conversation with verified context or catalog. Acceptance: refresh resumes, invalid data rejected, recommendation editable, no order created by setup.

#### C03 — VM catalog (`/app/catalog`; M6, L1)
- Heading and configuration CTA, filters workload/OS/CPU/RAM/storage/availability/billing cycle/region if supported, template grid/list and compare option. Cards: name, intended use, vCPU, GB RAM/storage, storage type, OS, bandwidth, region, available state, published rate/unit. Starter examples Nano 1/1/25, Starter 2/4/50, Growth 4/8/100, Performance 8/16/250 are source examples, not hardcoded live records.
- Template detail opens C04; inactive/unavailable cannot be ordered. Request custom configuration links to C04. Quote on backend; accept no arbitrary price. Acceptance: filters, availability refresh, empty list and changed template handling.

#### C04 — Template detail / custom configuration (`/app/catalog/:templateId`, `/app/catalog/custom`; M6, L1)
- Template overview and specs; editable supported CPU, RAM, storage, OS, bandwidth/region if supported; cycle, duration, backup/public IP options; quantity only if supported. Right summary: availability, quote with currency/unit and assumptions, primary Negotiate this configuration.
- Validate positive resources, supported ranges/OS, active template and constraints; backend rechecks capacity. Preserve draft through chat session creation or structured fallback. No order on selecting template. Acceptance: unsupported combinations, stale quote and unavailable state handled explicitly.

#### C05 — AI negotiation workspace (`/app/negotiation`, `/app/negotiation/:sessionId`; M4/M5, L1)
- Desktop three areas inside customer shell: history rail (new conversation, search, status, updated timestamp), main transcript (AI/user/system messages, stage label, suggestion chips, response progress, composer), right structured requirements summary (CPU, RAM, storage, OS, workload, duration, billing cycle, optional region/backup/IP, available config, backend quote and discount, missing fields, current offer/expiry). On narrow screens keep transcript primary, history and summary accessible via tabs/drawers. Avoid two permanently open sidebars on modest screens.
- New conversation empty prompts: need a website server; cheapest option; compare monthly/hourly; request discount; upgrade my VM; explain current bill. Display only context-authorized suggestions. Composer multiline, Send, Enter behavior documented, keyboard alternative; attachments optional L3 only with approved API/security. Persist messages on server; render stable IDs, preserve draft on transient failure, show retry/reconcile before duplicate message. Auto-scroll only if already near bottom; new-message indicator otherwise.
- AI response types: question, recommendation card, configuration comparison, server price breakdown, policy-approved counteroffer, escalation notice, formal offer card, error. Action cards reference persisted IDs and server grants; AI text alone never triggers mutation. Explain missing requirements and tradeoffs in plain language. Customer may review/decline, request another quote or open confirmation; a chat message saying yes is not final confirmation.
- State labels from backend: NEW, REQUIREMENTS_COLLECTION, CONFIGURATION_RECOMMENDATION, PRICE_CALCULATION, NEGOTIATION, OFFER_READY, CUSTOMER_REVIEW, ACCEPTED, ORDER_CREATED, PROVISIONING, ACTIVE; REJECTED, EXPIRED, ESCALATED, CANCELLED. Do not simulate advancement client-side. Unknown state: safe informational label and refetch; no action presumed permitted.
- Security: no internal prompts, margins, raw tool traces or policy thresholds; AI cannot perform VM commands, authorize discounts or claim payment/provisioning succeeded. AI outage retains history and offers C04 fallback, where backend supports deterministic offer creation. Acceptance: resume chat on refresh, missing fields clear, server-validated discount only, error recovery, mobile composer and summary, no duplicate messages/orders.

#### C06 — Offers list (`/app/offers`; M5/M7, L1)
- Header, status/date/session filters; rows: offer reference, configuration, final rate/unit/currency, expiry, status, updated time; Open offer, resume negotiation or decline if allowed. Pending provider review prominent. Empty CTA Start Negotiation. Distinguish draft/presented/accepted/declined/expired/provider review; list latest authoritative status. Acceptance: expired action disabled, persisted history remains available.

#### C07 — Offer review (`/app/offers/:offerId`; M5/M7, L1)
- Status and expiry; selected config and workload; base price, discount amount/percent, final unit rate, billing cycle/duration, estimate with assumptions, conditions and approval requirement; previous offer comparison if server supports; link to transcript and pricing explanation. Primary Review and confirm → C08, secondary Decline or Return to negotiation.
- Countdown informational only; show exact expiry timezone; server rechecks. Provider review locks acceptance. Decline confirmed if irreversible. On changed/expired offer show latest terms and ask user to review again. Acceptance: no order from opening offer or chat acceptance; no hidden provider margin.

#### C08 — Order confirmation (`/app/offers/:offerId/confirm`; M7, L1)
- Final agreement header, config/quantity, base price, discount, final rate, billing cycle, estimated total and usage assumptions, start/end dates, renewal/cancellation policy, payment simulation disclosure, provisioning next steps. Explicit button **Confirm Deal and Provision VM**; optional agreement checkbox only where backend/legal policy requires it.
- Re-fetch offer before confirmation, validate eligibility, use backend-supported idempotency key for intended action and disable duplicate click; do not calculate final totals locally. On timeout reconcile order/offer before retry. On success use returned order ID → C10; if PENDING_PAYMENT is actual backend state, show simulated payment/recording gate instead of claiming active. Acceptance: two tabs/double click only one order, expired or suspended account no order, no silently accepted changed rate.

#### C09 — Orders list/detail (`/app/orders`, `/app/orders/:orderId`; M7, L1)
- List: reference, date, configuration, agreed rate, cycle, status, VM reference; status/date filters. Detail: order summary, original offer and accepted pricing snapshot, agreement timestamp, expected period, cancellation/renewal, balance if available, provisioning status, events and related invoices. Primary View provisioning or View VM based on server state; Cancel only if authorized and policy permits, confirm consequence. Show PENDING_PAYMENT, CONFIRMED, PROVISIONING, ACTIVE, SUSPENDED, STOPPED, TERMINATED, FAILED as mapped to actual backend enums. Acceptance: historical terms remain unchanged after provider updates, links scoped and refresh-safe.

#### C10 — Provisioning progress (`/app/orders/:orderId/provisioning`; M8, L1)
- Order/configuration and status; Orbit progress; vertical steps Queued → Allocating resources → Preparing OS → Assigning network → Booting → Health checks → Ready; timestamped event log, honest message about simulated infrastructure, optional backend estimate only if returned. Exit to Orders while worker continues; no client interval increments progress. Ready → Open VM. Failure: safe reason, last completed stage, retry if authorized, otherwise contact support and provider review; cancel/refund/credit according to actual policy.
- Acceptance: refresh restores job, server state updates, background navigation does not stop job, bounded retries, no duplicate VM, never claim ready before persisted status.

#### C11 — My VMs (`/app/vms`; M8, L1)
- Header New VM → negotiation, status summary, search/filter by name/status/configuration; cards or table: name/ID, state, vCPU/RAM/storage, OS/region, health, last updated, estimated cost, usage shortcut. Context menu only valid actions. Empty → acquire first VM. Terminated records viewable with filter. Acceptance: per-owner isolation, state action eligibility, stale state refetch, no client-generated IP/metrics.

#### C12 — VM details (`/app/vms/:vmId`; M8/M9/M11, L1)
- Header name, state, health, ID, Simulation badge; primary eligible Start/Stop/Restart, secondary Rename/Resize. Tabs Overview, Usage, Activity, Console; overview shows CPU/RAM/storage/OS, simulated IP/hostname, region, order, created/started/stopped/terminated timestamps, current runtime/status duration, estimated monthly cost. Resource mini-charts and related billing/upgrade history. Termination in separate danger section with explicit irreversible warning and name/ID confirmation if appropriate.
- State map from source: CREATING, BOOTING, RUNNING, STOPPING, STOPPED, RESTARTING, RESIZING, SUSPENDED, TERMINATING, TERMINATED, FAILED. Proposed affordances: running → stop/restart/resize if allowed; stopped → start/resize if allowed; transitional → progress, disable conflicting writes; suspended → support; terminated → read-only. Actual backend state/permissions govern rename, terminate and all transitions. Confirm state-changing operations and show server events; no optimistic final state. Acceptance: invalid action 409 reconciles; failed action retains actual state; termination halts future charges per backend rule.

#### C13 — Simulated console (`/app/vms/:vmId/console`; M8, L2)
- Clearly labeled Simulated read-only console; status log, boot/health messages and configuration; refresh and copy non-sensitive visible output. No SSH, real shell, credentials or executable commands; do not invent command results. If no console endpoint, compose read-only server state/event view. Acceptance: cannot execute real commands, accessible text output, unavailable state for failed/terminated VM.

#### C14 — Usage analytics (`/app/usage`, `/app/vms/:vmId/usage`; M9, L1 basic/L2 charts)
- VM selector/all-owned scope, date range and data freshness; total runtime, current status duration, uptime, billable units; CPU%, memory, storage, network charts and start/stop timeline; current and end-of-period estimated bill with assumptions. Display sampled simulated metrics separately from billing ledger. Chart units, timezone, missing sample gaps and accessible table alternative; no interpolated charges. Acceptance: stop/restart changes compute usage per backend policy, no data labeled zero, date filters and currency correct.

#### C15 — Billing overview (`/app/billing`; M10, L1)
- Balance, current estimate, next bill date, overdue/due amounts by currency, account status; billing period and cycle selector, cost breakdown by VM/compute/storage/network/add-on/discount/adjustment, usage-linked line items, payment/credit history if supported, recent invoices, upcoming charges and policy explanation. CTA View invoices; simulated payment recording only if enabled, with no real card/bank entry. Label estimates versus issued amounts. Acceptance: totals from backend, stopped storage behavior and termination policy explained only after confirmed, failed payment record no false success.

#### C16 — Invoice list (`/app/invoices`; M10, L2)
- Filter status, period, currency and VM if supported; rows invoice number, issue/due date, period, total, paid/balance and state. Open details; download where implemented. States DRAFT, ISSUED, PAID, PARTIALLY_PAID, OVERDUE, CANCELLED, REFUNDED (actual enum map). Acceptance: empty/new user, overdue state, pagination and protected download.

#### C17 — Invoice detail (`/app/invoices/:invoiceId`; M10, L2)
- Invoice reference, issuer/customer billing identity, issue/due dates, period/currency/status, itemized quantities/rates/discount/add-ons/tax/credits, totals and payment history, related orders/VMs and adjustments. Download PDF optional L3 per source, print view as alternative if appropriate; simulated payment action only supported contract. Server-authorized file download, no arbitrary URL injection. Historical rates immutable; support dispute link. Acceptance: displayed line totals equal server record, no hidden recalculation, unauthorized download rejected.

#### C18 — Upgrade/downgrade/extension (`/app/vms/:vmId/change`; M11, L2)
- Current VM snapshot; choose resource change CPU/RAM/storage/OS if supported, backup, cycle or duration; availability check; compare current/new configuration and rate, effective date, prorated charge/credit, restart/maintenance implications; optional Negotiate with AI using owned VM context. Confirmation only after backend quote. Show downgrade restrictions: storage cannot go below used, RAM/CPU may require restart/maintenance, next-cycle scheduling, provider may disable. No promise of migration or OS change unsupported by simulator.
- Actions: validate → request change → quote → review → confirm → progress C19. Acceptance: no change until confirmation, stale quote/refusal handling, provider rules applied.

#### C19 — Change status (`/app/changes/:requestId`; M11, L2)
- Requested/previous/new configuration, price and effective date, state timeline, related VM/order; display RESIZING when backend reports; success refreshes VM and billing; failure retains last accepted state and shows retry/support only where allowed. Scheduled change shows actual effective date. Acceptance: failed resize does not partially update billing/config; duplicate confirmation idempotent.

#### C20 — Notifications (`/app/notifications`; cross-cutting A §15, L2)
- Read/unread/all filters; event rows type, title, concise context, timestamp, read state, authorized deep link; mark read and mark all only if supported. Customer events: offer ready/expiring, provisioning started/ready/failed, VM stopped, invoice issued/payment due, upgrade completed, ticket update, unusual usage. Bell uses server count; no invented event. Notification preference management if API exists. Acceptance: read state persisted, stale/deleted link safe, no other tenant data.

#### C21 — Support tickets (`/app/support`, `/app/support/new`, `/app/support/:ticketId`; M16, L3)
- List with status/date/subject, create CTA; creation fields proposed subject/category/description, related owned VM/order/invoice, priority only if allowed; detail chronological replies, status, relevant references, reply/close if supported. Show public replies only; provider internal notes never customer-visible. No real SLA claims. Acceptance: validation, access isolation, reply persistence and notifications. If deferred, hide unavailable feature or provide approved help contact, not nonfunctional button.

#### C22 — Profile and organization (`/app/profile`; M2, L1)
- Identity/account status; editable full name, optional company/organization, intended use, preferred billing currency, contact details where supported; read-only email or verified change flow; save/cancel and dirty-form warning. Currency preference does not change accepted invoice currency. Link to security and setup. Acceptance: server field validation, refresh reflects saved values, no role modification.

#### C23 — Security settings (`/app/security`; M2, L2)
- Password change (current/new/confirm if actual contract), verified email status, session/device list if supported, logout all devices, account security activity. Re-authentication for sensitive operations if required. No passwords/session secrets displayed. Acceptance: revoke sessions as supported, wrong password errors, no success on unsupported features.

#### C24 — Account deactivation/deletion (`/app/security/deactivate`; M2, L2)
- Explain consequence, active VM/unpaid balance restrictions and retention policy based on server; explicit confirmation and reason if required. Distinguish deactivation from permanent deletion; do not promise deletion of audit/financial records. On success clear cache/session and follow server-directed outcome. Acceptance: blocked if policy requires, confirmation guarded, no cross-account action.

#### C25 — Activity (`/app/activity`; M16/A §19, L2)
- Customer-visible timeline of own offer/order/VM/billing/upgrade/account events; filters by type/date/resource, timestamp and related link. Not provider internal audit; no sensitive notes or prompts. Acceptance: correct ownership and event chronology; hide if no customer-safe endpoint and use resource timelines.

### 5.3 Provider portal

All provider screens require backend administrator or explicitly scoped staff grants. Provider-only prices, margins, policies, transcripts and audit metadata must never enter customer responses or caches. Each table supports server-provided pagination/filter/sort, access-checked detail navigation and per-row permission-aware actions. No bulk mutation unless backend explicitly supports it and returns item-level outcomes.

#### P01 — Provider Home (`/provider`; M12, L1)
- Header: Provider Control Center, date range, data freshness, quick links Create template / Review pending deals. Exception strip for failed provisioning, approval queue and overdue invoices.
- Eight KPIs: total customers, active VMs, monthly revenue, current usage, pending deals, provisioning failures, overdue invoices, average negotiation discount; definitions/period/currency from API. KPI clicks deep-link to filtered lists.
- Charts: revenue over time, VM creation trend, active vs stopped, utilization, discount distribution, conversion funnel, billing status breakdown. Progressive loading: exceptions and KPIs first, heavy charts lazy. Recent activity: registrations, accepted offers, provisioned VMs, upgrade requests, failures, manual overrides, invoices issued. Separate estimates from recognized/recorded revenue; never aggregate currencies without explicit backend conversion.
- Acceptance: data matches scoped source records, actionable exceptions, useful empty state with template/policy setup links, no staff overexposure.

#### P02 — Customers (`/provider/customers`; M12, L1)
- Summary counts, search name/email/ID (authorized), filters status/registration period/billing state; table identity, organization, status, active VMs, balance/overdue, created time, open details. No plaintext password or secret fields. Suspension only through detail/confirmed action. Acceptance: pagination, permission checks, empty results, no hidden customer data exported.

#### P03 — Customer detail (`/provider/customers/:customerId`; M12, L1/L2)
- Header account identity/status, organization and contact; summary VMs, orders, outstanding balance, deal count; tabs Profile, Orders/VMs, Negotiations, Billing, Support, Activity. All links retain provider context, not customer impersonation. Suspend/reactivate if supported with reason and effect on provisioning clearly explained; review server state after mutation. No password reset on behalf unless expressly authorized. Acceptance: audit reason and before/after status, suspended account restrictions enforced backend-side.

#### P04 — VM templates (`/provider/templates`; M6/M12, L1)
- Create Template CTA; filters active/inactive, availability, OS/region; table name, CPU/RAM/storage/type, OS, bandwidth, region, capacity/max quantity, hourly/daily/monthly rate reference, status/version, edit link. Show used/available capacity only if backend reports. Inactivate rather than delete historical references; permanent deletion only supported safe operation. Acceptance: inactive template not orderable and old orders remain valid historical records.

#### P05 — Create template (`/provider/templates/new`; M6, L1)
- Form sections Identity (name/description/intended use); Compute (CPU/RAM/storage/type); Environment (OS/bandwidth/region); Availability (maximum quantity/status/custom ranges if supported); Pricing (base hourly/daily/monthly rates or pricing-version reference); review and Create. Required ranges and constraints from API; decimal currency input parsed without float authority; field errors and server collision handling. Acceptance: valid template appears in customer catalog only when active and available; unsupported combinations rejected.

#### P06 — Edit template (`/provider/templates/:templateId/edit`; M6, L1)
- Same form prefilled from server, current status/version, affected future availability warning, changed-fields summary, reason where required, Save changes. Guard unsaved changes, version conflict refetch/diff, no rewriting accepted orders. Acceptance: concurrency, audit and deactivation verified.

#### P07 — Pricing configuration (`/provider/pricing`, `/provider/pricing/:versionId`; M13, L1)
- Header active version/effective date and Create new version; version history table (version, actor, date, status, reason). Editor grouped CPU, RAM, storage, bandwidth, OS surcharge, hourly/daily/monthly, minimum order amount/duration, setup/cancellation/backup/public IP fees. Units and currency explicit; preview representative configuration using backend quote, compare current/proposed values. Confirm publication with reason and warning that existing accepted orders retain snapshots. Read-only historical versions; no frontend computation of margin. Acceptance: valid new version, stale publish conflict, old invoice/order unchanged, audit entry recorded.

#### P08 — Negotiation policies (`/provider/policies`; M14/M5, L2; required baseline rules L1)
- Active policy/version summary; sections discount ceiling/minimum price or margin (authorized), max negotiation attempts, minimum duration, customer eligibility, promotional periods, approval/auto-accept thresholds, restricted configurations, blacklisted requests, escalation messages. If advanced rules unsupported, keep unavailable rather than silently accepting inputs. Explain rule precedence from backend, not a frontend inference. Example quote/simulation uses approved backend preview if available. Review changed rules and reason, save/publish, display validation of contradictory thresholds. Acceptance: policy change constrains future offers; provider-only visibility, audited changes; no mutation of existing accepted terms.

#### P09 — Deals list (`/provider/deals`; M15, L2)
- Queue summary pending review/accepted/rejected/expired, filter status/customer/date/discount/approval requirement; table deal/offer ID, customer, configuration, original/final price, discount, policy/version, expiry, status, reviewer if available. Prioritize approaching expiry using server time. Row opens deal detail; Review CTA for authorized pending cases. Acceptance: server status and counts match; no automatic approval by viewing row.

#### P10 — Deal detail (`/provider/deals/:dealId`; M15, L2)
- Header status, customer link and expiry; extracted requirements, full persisted negotiation transcript with timestamps, original price/discount/final price, policy rules used, margin estimate (authorized only), customer history, previous offers, decision and audit history. Internal notes visibly marked and separate from customer communication. Primary Review deal if eligible; otherwise read-only. Acceptance: transcript and snapshot exact; internal prompts/secrets still not exposed.

#### P11 — Manual deal review (`/provider/deals/:dealId/review`; M15, L2)
- Side-by-side requested offer and policy constraints; Approve, Reject, Edit offer/counteroffer, Add internal note. Every override requires reason, old/new values, authorized actor, timestamp, related offer/order. Backend validates allowable overrides and expiry; if edit produces a new offer, customer must review/confirm new terms. Provider approval does not equal customer acceptance. Confirm action and show resulting status; 409 reloads concurrent review. Acceptance: missing reason/permission blocked, audit and customer notification, no stale acceptance or arbitrary discount.

#### P12 — Order management (`/provider/orders`, `/provider/orders/:orderId`; M7/M12, L1)
- List filters status/customer/date/cycle/provisioning outcome; rows order ID, customer, config, accepted rate, status, job/VM reference. Detail agreement snapshot, timeline, related offer/customer/VM/invoice, job events and failure reason. Guarded retry for failed provisioning and cancellation only allowed state/policy; reason, explicit confirmation, idempotency. No direct arbitrary status editing. Acceptance: one VM per intended order, retry resumes correct job, audit and notification available.

#### P13 — Virtual machine management (`/provider/vms`; M8/M12, L1)
- KPI counts running/stopped/suspended/failed, filters customer/status/health/template/region; table VM ID/name, customer, config, state, health, uptime, current usage, cost if authorized, last event. Open detail; exception queue links. Bulk read/filter only by default. Acceptance: status reflects persisted state, scope and permissions enforced.

#### P14 — Provider VM detail (`/provider/vms/:vmId`; M8/M9/M12, L1/L2)
- Header state/health/simulation, customer/order links, configuration and simulated IP/hostname, job status, lifecycle/usage events, metrics and billing references; authorized suspend/reactivate or other lifecycle actions as actual contract allows, reason and impact confirmation. Failed job links to P12 retry. No real shell access; no arbitrary resource edits bypassing resize agreement. Acceptance: audit actor/reason and actual transition, customer notification, no unauthorized state change.

#### P15 — Billing management (`/provider/billing`; M10/M12, L2)
- Period/currency filters; totals issued/paid/overdue/credits, outstanding accounts, billing job failures and reconciliation status; charge breakdown and customer/VM links. Manual adjustment or credit only explicit authorized backend operation, reason, before/after and reference; show adjustment as separate record not historical rewrite. Simulated payment recording with no actual card or bank details. Acceptance: ledger reconciles, duplicate issuance/payment recording prevented, permissions and audit.

#### P16 — Invoice management (`/provider/invoices`, `/provider/invoices/:invoiceId`; M10/M12, L2)
- List customer, number, cycle, period, issue/due date, total, balance, status; filters customer/status/period/currency. Detail itemized historical invoice, accepted rate, payment/credit/adjustment records and related order; download where implemented. Issue/cancel/refund/record simulated payment only for valid states and authorized roles, reason/confirmation, no direct total edit. Acceptance: historical snapshots retained, immutable metered usage after invoicing, authorized access only.

#### P17 — Revenue analytics (`/provider/analytics/revenue`; M12, L2)
- Date range, granularity and currency; revenue trend, issued vs recorded-paid distinction, overdue amounts, billing status distribution, discount distribution, conversion funnel, breakdown by template/customer where authorized. Show definitions and last refresh; table alternative. Export only supported endpoint and appropriate grants. Acceptance: totals match ledger definitions, empty periods and no currency mixing.

#### P18 — Usage analytics (`/provider/analytics/usage`; M9/M12, L2)
- Date range, template/customer/status filters, total runtime/billable units, VM creation trend, running/stopped proportions, simulated resource utilization (CPU/memory/storage/network), capacity and limits if supported. Show sample gaps, definitions, timestamp; link to filtered VM management. Acceptance: scoped data and units, no fabricated metrics, consistent aggregation.

#### P19 — Support management (`/provider/support`, `/provider/support/:ticketId`; M12, L3)
- Queue status/category/priority/assignee/date, customer and resource reference; detail public conversation vs clearly separated internal notes, assigned agent, status, linked order/VM/invoice and authorized transcript. Assign/reply/escalate/close under backend grants; staff only assigned/permitted records, no pricing override. Acceptance: internal note never appears in customer view, assignments and notifications persist, staff cannot access ungranted resources.

#### P20 — Audit logs (`/provider/audit`; A §19, L2)
- Filters actor/action/entity/date/outcome/requestId; table timestamp, actor, action, target, outcome; detail before/after values, reason, related offer/order/VM, pricing/policy version, correlation ID, permission-safe metadata. Read-only; no edit/delete UI. Redact secrets and sensitive values server-side. Trace who created offer, which rules, customer acceptance, overrides, VM events, billing start and pricing changes. Acceptance: records from actual transactions, chronological pagination, no leakage, no client-created audit evidence.

#### P21 — Provider settings (`/provider/settings`; M12/M2, L2)
- Provider profile/organization, system announcements editor (if supported), notification preferences, configured simulation/business settings only when actual contract exists, security/session links. Announcement fields proposed title/body/audience/effective window; preview and confirm publication. No raw AI system prompt/API secret editing in browser; permitted AI behavior settings must map to validated policy. Acceptance: authorized settings changes audited, announcement visibility scoped, no fake persistence.

#### P22 — Team management (`/provider/team`, `/provider/team/:memberId`; M12, L3)
- Members, role/grants, status, invite/create via approved flow, edit grants/revoke access with reauthentication and confirmation if required. Prevent last-admin removal according to backend; never allow arbitrary privilege escalation. Staff support view uses same shell with restricted routes, not a duplicated admin app. Acceptance: revoked session/grants enforced server-side, role changes audited, public users cannot self-promote.

#### P23 — Provider notifications (`/provider/notifications`; A §15, L2)
- Same shared notification UI with provider-specific event types: new customer/deal, approval required, provisioning/billing failure, unpaid invoice, unusual discount request, capacity limit, support escalation. Deep-link to scoped queue or detail, mark read where supported. No unrestricted cross-role feed. Acceptance: correct audience and count, stale link safe, no internal secrets in notification text.

### 5.4 System screens and shared state inventory

| ID | Surface | Content and recovery |
|---|---|---|
| X01 | `/403` / denied | Permission explanation without disclosing resource existence; Back/Home; no role override controls |
| X02 | `*` / not found | Missing page/resource, relevant role Home link and safe back navigation |
| X03 | Error boundary | Plain-language error, retry/reload, request reference if safe; preserve unaffected shell; no stack traces |
| X04 | Maintenance | Only when explicit service/deployment signal; status and approved contact, retry; no fake ETA |
| X05 | Network failure | Offline/unreachable alert, last successful data time, retry, no mutation success claim |
| X06 | Session expired | Explain sign-in required, preserve safe return path, clear protected cache; no automatic submission after login |
| X07 | Empty dashboard/list/chat | Explanation, relevant icon/illustration, next action; distinguish filtered empty from genuinely new account |
| X08 | Loading | Layout-preserving skeleton, descriptive live status for operations, no indefinite spinner without recovery |
| X09 | AI unavailable | Preserve transcript and draft, retry/reconcile, structured form fallback if API supports it |
| X10 | Offer expired | Exact expiry date/time; no confirm; return to negotiation/new quote |
| X11 | Provisioning or resize failed | Persisted stage/reason, retry only with grants, support/order link; no fake ready state |
| X12 | Validation/conflict | Inline field errors, focus first invalid field; stale entity refresh and explicit re-review |
| X13 | Confirmation dialog | Specific entity/action, consequences, irreversible warning when applicable, cancel default for destructive actions, pending state |
| X14 | Billing calculation failure | Last valid estimate timestamp or unavailable, retry/support; never substitute zero or pretend invoice issued |
| X15 | Suspended account | Clear restriction and permitted recovery/billing/support links; no new provisioning if blocked |

## 6. Module-to-screen traceability

This matrix accounts for all 16 product modules from A §6. Phase labels refer to R §6; cross-cutting requirements are explicitly included rather than treated as a seventeenth core module.

| Module | Primary frontend ownership | Dependency / source phase | Acceptance evidence |
|---|---|---|---|
| 1 Public marketing | S01–S02, S08 | R P2–P3 | Splash, all marketing sections and top auth CTA |
| 2 Authentication/account | S03–S08, C22–C24, P21–P22 | P4 | Role redirect, session recovery, profile, security |
| 3 Customer onboarding | C01–C02 | P4 | Home-first, persistent guided setup |
| 4 AI agent | C05, C04, C18 | P6 | Structured requirements and fallback, persisted chat |
| 5 Negotiation engine | C05–C08, P08–P11 | P5/P7 | Backend-constrained discount and expiry/approval |
| 6 VM catalog/config | C03–C04, P04–P06 | P5 | Valid templates and custom resource validation |
| 7 Offers/orders | C06–C10, P09–P12 | P7–P8 | Separate offer/order and idempotent confirmation |
| 8 Simulated provisioning | C10–C13, P12–P14 | P8–P9 | Real persisted job state and permitted lifecycle |
| 9 Usage | C12/C14, P14/P18 | P9 | Metered events and simulated metrics |
| 10 Billing/invoicing | C15–C17, P15–P17 | P10 | Reconciled totals and historical snapshot |
| 11 Scaling | C18–C19, C05/C12, P12/P14 | P11 | Validated change and effective billing rate |
| 12 Provider dashboard | P01–P23 | P12–P13 | Control center and operational/finance visibility |
| 13 Pricing | P07, C04/C07/C08 | P5 | Versioned changes, no historical rewrite |
| 14 Policies | P08, C05/C07, P11 | P5/P7 | Rules and escalation enforced server-side |
| 15 Deal review | P09–P11, C06/C07 | P7/P12 | Authorized decision and mandatory override reason |
| 16 Customer dashboard | C01–C25 | P4–P13 | Complete acquire/operate/finance/account journey |
| Notifications, support, audit, branding, error states | C20/C21/C25, P19/P20/P23, S01/S02, X01–X15 | P2/P3/P13/P14 | Persisted events, scoped history, failure recovery |

## 7. Workflow and mutation orchestration

1. New rental: C01 → C02 optional setup → C05/C04 → C07 → C08 → C10 → C12 → C14/C15/C17. Create session, persist requirements, backend quote/offer, explicit atomic confirmation, durable job, server event, billing start. Invalidate offers, orders, dashboard after confirmation; VM and billing after ready. Do not use frontend timers as worker substitute.
2. Discount: customer request in C05 → backend eligibility, margin/price, attempt and duration checks → persisted counteroffer or escalation → C07. Escalated deal appears P09 → P11 → customer notification → C07 updated review. Approval is not order creation. Expiry during review requires new quote according to actual policy.
3. Upgrade: C12 → C18 or C05 with VM context → validated quote → explicit confirm → C19 → C12/C15. Invalidate VM/config/billing only after server reports effective change; preserve previous accepted config on failure. Support scheduled downgrade/extension if contract supports it.
4. Stop/restart/terminate: C12 confirmation → guard → transitional status → persisted final state/event → refresh usage and billing. Compute stops when stopped per recommended policy only after backend confirmation; storage may continue; termination ends future charges. Never claim that closing browser stops server job.
5. Provider pricing: P07 edit → backend validation/new version → audit P20 → future quotes use new version. Existing orders and invoices show original snapshot. Invalidate active catalog/quote cache; stale open offer revalidated on confirm.
6. Failure: C10/P12 persisted failure → alerts C20/P23 → authorized retry with same job/order correlation, bounded idempotent recovery → ready or failure; cancellation/credit handled per actual billing policy.
7. Support/dispute: C17/C12 → C21 owned resource → P19 assigned queue → reply/notes/escalation → C20; no internal note exposure. Optional scope.

### 7.1 Permission and control matrix

| Operation | Guest | Customer | Provider admin | Optional support staff |
|---|---|---|---|---|
| Public info/login | Yes | Yes | Yes | Yes |
| Customer registration | Yes (customer only) | No role change | No admin signup | No admin signup |
| Customer records/VMs/orders | No | Own only | Authorized provider scope | Explicit support scope only |
| Negotiate/confirm offer | No | Own eligible offer | Review only, not customer acceptance | No |
| VM lifecycle | No | Own, allowed state | Authorized admin controls | Read only unless explicit grant |
| Pricing/policy/template changes | No | No | Explicit grants | No by default |
| Billing/invoice | No | Own read, supported simulated payment | Scoped records, authorized adjustments | Dispute-related read if granted |
| Support | No | Own tickets | Authorized queue | Assigned/permitted tickets |
| Audit/team/settings | No | Own public activity/preferences | Explicit admin grants | No by default |

Backend role names and granular grants must be reconciled. Route guards are UX controls, not security enforcement. Test direct API calls and object ID substitution. Avoid storing provider data in customer-prefetch routes.

## 8. Detailed delivery roadmap

Work in dependency order with vertical integration. Backend is reported previously worked on, not verified by this package; do not mark backend ready without actual health, auth, DB and API smoke tests. Each phase has PR-sized tasks and acceptance; no static-only completion.

| Frontend phase | Source phase | Tasks / screens | Gate and proof |
|---|---|---|---|
| F00 Contract audit | P0–P1 | Inspect existing web/API/database tree, package scripts, OpenAPI, diagrams, session/currency/state models; create endpoint-to-screen ledger and ADRs | API smoke test, role accounts, schema/seed evidence, unresolved contracts logged; no unnecessary reinitialization |
| F01 UI foundation | P2 | Copy exact theme, import once, theme provider, responsive shells, reusable primitives, gallery, logo asset brief | Byte-identical theme files, visual snapshots, keyboard/contrast/reduced motion, build/lint/typecheck |
| F02 Public launch | P3 | S01–S02/S08 and X01–X05; marketing copy/images, header/footer, splash and anchor navigation | Fresh splash → public onboarding → auth links; mobile/desktop and approved copy |
| F03 Identity/Home | P4 | S03–S07, C01 scaffold, C02/C22, provider Home shell, protected routes, profile/security as contracts permit | Register/login → role Home, refresh/session expiry, onboarding persistence, denied cross-role routes |
| F04 Catalog/provider commerce | P5 | C03–C04, P04–P08 baseline pricing/policies; live data and forms | Active templates, valid quote, version history, unauthorized edit rejected |
| F05 AI workspace | P6 | C05, structured summary, message state/fallback | Persisted conversation, validated requirements, unavailable AI recovery, no invented quotes |
| F06 Offers and review | P7 | C06–C08, P09–P11 | Discount/expiry/approval and explicit confirmation; no duplicate acceptance |
| F07 Orders/provisioning | P8 | C09–C10, P12, job state hooks | Confirm → one order → durable progress → ready/fail; reload/retry |
| F08 VM lifecycle/usage | P9 | C11–C14, P13–P14, console L2 | Start/stop/restart/terminate state and usage reconciliation; simulated-only console |
| F09 Billing/invoices | P10 | C15–C17, P15–P16 | Rate snapshots, correct ledger totals, invoice status, simulated payments if supported |
| F10 Scaling | P11 | C18–C19, AI change entry | Quote/confirm/resize/effective rate; failure preserves old config |
| F11 Dashboard/analytics completeness | P12 | C01 full, P01 full, P02–P03, P17–P18 | KPI definitions and drilldowns reconcile with live backend, filters and accessible charts |
| F12 Notifications/governance | P13 | C20–C25, P19–P23, all system states; optional support/team only after core | Read states, audited changes, role restrictions and support privacy |
| F13 Release hardening | P14 | E2E, security, browser/device/contrast, performance, deployment, demo reset/runbook | Green CI, staging smoke, no critical defects, verified full lifecycle |
| F14 Optional extensions | P15 | Attachments, promotions, advanced availability/recommendations, multi-org, real email, payment sandbox, PDF/SSE where approved | Independent ADR and acceptance; no real settlement or infrastructure |

### 8.1 Coding-agent execution protocol

For every phase: (a) read source references and inspect repository, (b) list affected files and exact endpoint contracts, (c) identify blocked scope and propose minimal changes, (d) implement reusable components before composition where appropriate, (e) connect live server data, (f) test success/empty/error/permission/conflict, (g) run existing scripts for typecheck/lint/unit/build and targeted E2E, (h) record screenshots and results in PR, (i) commit focused changes per existing branch policy. Never overwrite unrelated code or migrations. Do not introduce a new dependency if an existing compatible tool serves the purpose. Record actual installed versions and lockfile. Every feature PR must identify screen IDs, source module, API contract, route, permission, state handling, tests, known limitations, and rollback. Use feature flags for incomplete optional slices, no dead end links or placeholders claiming functionality.

## 9. Testing, quality and release criteria

### 9.1 Required test matrix

| Area | Required proof |
|---|---|
| Theme | Exact original files; computed token checks; light/dark snapshots at 320, 390, 768, 1024, 1440px; all interactive states, contrast and reduced motion |
| Navigation | Splash once, public sections, top auth CTA, customer/provider Home, authorized deep links, browser back, refresh, 403/404, session expiry |
| Auth | Register, duplicate/invalid fields, login/logout, verification/reset if supported, role tampering, expired cookie, CSRF/CORS as applicable |
| Chat | Persisted history, retry/timeout, invalid AI schema, unsupported VM, fake discount rejected, no raw prompt exposure |
| Offer | Expiry during review, policy change, concurrent acceptance, double-click, suspension, approval/decline, stale version |
| Provisioning | Worker failure/restart, persisted stage after reload, bounded retry, one order/VM, safe notification |
| VM/usage | Invalid state, competing actions, stop/restart across billing boundary, resize/terminate, ownership, metric gaps and units |
| Billing | Mid-cycle creation, storage while stopped, discount period, resize/early termination, multiple VMs/currencies, failure/credits, duplicate invoice job, historical pricing |
| Provider | Pricing version and audit, override without reason, concurrent reviewer, restricted staff, customer suspension, unauthorized ID substitution |
| UI accessibility | Native labels, keyboard-only flow, focus order/dialog restore, screen reader status, chart table, zoom 200%, no horizontal document overflow |
| Reliability | Slow/offline network, retry/reconcile, stale cache, timezone/DST, pagination, partial dashboard failure, no sensitive console logs |
| Deployment | Static host SPA fallback for deep links, HTTPS, cookie/CORS, runtime config, health, worker/DB readiness, migration/rollback and staging demo |

Use Vitest/React Testing Library and Playwright if compatible with repository; use existing backend integration suite for business invariants. Mock network in component tests, not production. Browser E2E against isolated seeded PostgreSQL/API/worker; never reset production DB. Test real role accounts with secure disposable credentials. Capture screenshot regression per phase. Accessibility target WCAG 2.2 AA as proposed acceptance standard; no compliance claim without evaluation. Performance targets proposed: LCP ≤2.5s, INP ≤200ms, CLS ≤0.1 on representative tested conditions, not guaranteed deployment results. Budget route bundles after baseline; lazy charts and optional provider code, optimize image payloads. Log request correlation without PII, track error rate and job freshness, not chat content.

### 9.2 Definition of done per screen

- [ ] Route and navigation label match specification; deep link and refresh work.
- [ ] Actual backend endpoint and DTO verified; role/ownership enforced; no fake data.
- [ ] All content hierarchy and permitted actions implemented; optional gaps explicitly marked.
- [ ] Original tokens used; light/dark, responsive and reduced-motion behavior validated.
- [ ] Loading, empty, error, permission, success, stale and pending states implemented as applicable.
- [ ] Inputs validated; sensitive actions explicit, idempotent where required, reconciled after uncertainty.
- [ ] Keyboard and screen reader flow checked; contrast and chart alternatives validated.
- [ ] Appropriate component/contract/E2E tests pass; screenshots reviewed.
- [ ] Lint/typecheck/build pass; no secrets, cross-scope cache leakage or unrelated changes.
- [ ] Documentation/PR links source module, screen ID, API, evidence and remaining issues.

### 9.3 Demonstration and milestone gates

Use R §14 milestone tags only after existing Git conventions verified: v0.1 foundation, v0.2 identity, v0.3 negotiation, v0.4 provisioning, v0.5 billing, v0.9 release candidate, v1.0 semester demo. Seed source template examples and authorized demo accounts, with hypothetical prices labeled. Demonstrate splash → public onboarding → customer signup → Home setup → Linux server for small web app for 30 days → clarification → Starter recommendation if available → discount within policy → offer review → explicit confirm → simulated provisioning → VM details → stop/restart → usage/bill → RAM upgrade → provider dashboard → transcript/policy/pricing/analytics/audit → controlled failure/retry. Verify each step live before presentation. Keep approved screenshot backup and deterministic labeled demo AI adapter; do not claim fallback is live provider inference. Reset procedure isolated to demo environment.

## 10. Decisions and unresolved dependencies

| Item | Proposed decision / required verification | Owner / gate |
|---|---|---|
| Startup vs original post-registration wizard | Home first, guided setup inside Home; verification gate if required | Product owner / F03 |
| Theme placement | `apps/web/src/theme/` verbatim; import global file once | Frontend / F01 |
| Logo/images | Original Orbit concept; create approved illustrations; no supplied final assets | Product + frontend / F02 |
| Router/state/forms/charts | React Router, TanStack Query, RHF/Zod, Recharts recommended only if compatible with repo | Frontend / F00 |
| Backend status | Actual controllers, health, migrations, worker and seeded accounts not included; verify before live wiring | Backend / F00 |
| Role/session | Exact role enums, cookie/token contract, CSRF, verification and session revoke | Backend / F03 |
| API paths | R candidate paths must map to actual controllers; record missing endpoints | Backend + frontend / per phase |
| Final diagrams | ERD/UML and separate backend roadmap absent from archive | Project owner / F00 |
| Billing | Stopped storage charges, taxes, currency, payment simulation gate, cancellation/credits and effective resize dates | Backend + product / F07–F10 |
| Offers | Expiry/version behavior and approval thresholds, counteroffer and override semantics | Backend / F06 |
| Infrastructure | Actual state enums, action grants, retry contract and worker event shape | Backend / F07–F08 |
| Legal/contact | Approved terms/privacy, contact destination and real form contract | Product / F02 |
| Optional features | Staff, support, promotions, multi-org, real email, PDF, SSE, sandbox/attachments enabled only after core and contract approval | Product / F12–F14 |
| Deployment | Hosting, DNS/SSL, SPA rewrite, CORS and runtime config | DevOps / F13 |

## 11. Installation and handoff

From PowerShell, after downloading the Markdown and original nested theme ZIP to Downloads, run (adjust Downloads paths if needed):

```powershell
$root = 'C:\Users\DELL\Desktop\CloudPilot'
$planning = Join-Path $root 'supporting-documents\planning'
$web = Join-Path $root 'apps\web'
New-Item -ItemType Directory -Force -Path $planning | Out-Null
Copy-Item "$HOME\Downloads\CloudPilot-Frontend-Architecture-Roadmap.md" $planning
# Inspect existing theme files before copying; do not blindly overwrite.
$stage = Join-Path $env:TEMP ('CloudPilotTheme-' + [guid]::NewGuid())
Expand-Archive -LiteralPath "$HOME\Downloads\CloudPilot-React-Theme.zip" -DestinationPath $stage
$targetTheme = Join-Path $web 'src\theme'
New-Item -ItemType Directory -Force -Path $targetTheme | Out-Null
Get-ChildItem (Join-Path $stage 'src\theme') -File | ForEach-Object {
  $dest = Join-Path $targetTheme $_.Name
  if (Test-Path $dest) {
    if ((Get-FileHash $_.FullName).Hash -ne (Get-FileHash $dest).Hash) {
      Write-Warning "Existing file differs; review before replacing: $dest"
    }
  } else { Copy-Item $_.FullName $dest }
}
Get-ChildItem $targetTheme -File | Get-FileHash -Algorithm SHA256
```

Then inspect existing entry and add `import './theme/app_theme.css';` exactly once if missing. Do not duplicate imports or place files under `src/src/theme`. The coding agent starts with F00, then F01–F02; no repository renaming. The planning document is not proof that screens or endpoints are already implemented.

**Final invariant:** Provider rules → AI negotiation → validated offer → explicit customer confirmation → order → simulated provisioning → lifecycle → metering → billing → scaling/termination → audit and analytics. Every screen must serve this connected product lifecycle.
