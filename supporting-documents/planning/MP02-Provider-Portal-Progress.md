# MP02 Provider Portal Progress

Durable implementation tracker for Provider Portal screens P01-P23. Runtime values must come from provider-scoped CloudPilot APIs; supplied images are visual references only.

## Baseline

- Worktree: existing MP01 customer portal and F03.1 auth preserved.
- Branch: `Ayan`; no Git mutations are authorized for MP02.
- Provider routes will use `/provider`; `/provider/dashboard` remains a compatibility entry point.
- Backend, migrations, seeds and theme source files are read-only for this phase.
- Provider authorization requires `provider_admin` or `provider_staff` plus organization membership. Admin-only mutations remain gated by the API.
- Missing capability screens must remain visibly unavailable rather than simulate success.

## Screen tracker

| ID | Batch | Route | Visual reference | UI status | API status | Screenshot | Tests / blocker |
|---|---|---|---|---|---|---|---|
| P01 | P-A | `/provider` | `visuals/P01.png`, dark/mobile variants | IMPLEMENTED | IMPLEMENTED | pending | dashboard, currency-separated analytics and recent activity; organization UUID may require explicit scope selection because provider profile has no organization field |
| P02 | P-A | `/provider/customers` | `visuals/P02.png` | IMPLEMENTED | IMPLEMENTED | pending | scoped customer list and bounded pagination |
| P03 | P-A | `/provider/customers/:customerId` | `visuals/P03.png` | IMPLEMENTED | IMPLEMENTED | pending | scoped detail with linked summary records |
| P04 | P-B | `/provider/templates`, `/provider/capacity` | `visuals/P04.png` | IMPLEMENTED | IMPLEMENTED | pending | provider catalog and persisted capacity-pool inventory |
| P05 | P-B | `/provider/templates/new` | `visuals/P05.png` | IMPLEMENTED | IMPLEMENTED | pending | create form; backend enforces provider-admin ownership and DTO resource bounds |
| P06 | P-B | `/provider/templates/:templateId/edit` | `visuals/P06.png` | IMPLEMENTED | IMPLEMENTED | pending | update form is provider-scoped |
| P07 | P-B | `/provider/pricing` | `visuals/P07.png` | IMPLEMENTED | IMPLEMENTED | pending | historical versions/rules and admin draft creation; selected detail remains in the same page because no separate frontend detail is required |
| P08 | P-B | `/provider/policies` | `visuals/P08.png` | IMPLEMENTED | IMPLEMENTED | pending | policy list and persisted evaluator |
| P09 | P-C | `/provider/deals` | `visuals/P09.png` | IMPLEMENTED | IMPLEMENTED | pending | provider-scoped deal list and status filter |
| P10 | P-C | `/provider/deals/:dealId` | `visuals/P10.png` | IMPLEMENTED | IMPLEMENTED | pending | transcript/evidence is returned by the provider detail API |
| P11 | P-C | `/provider/deals/:dealId` | `visuals/P11.png` | IMPLEMENTED | IMPLEMENTED | pending | approve/reject/override controls are embedded in detail; reason, CSRF and idempotency are delegated to backend contracts |
| P12 | P-D | `/provider/orders` | `visuals/P12.png` | IMPLEMENTED | IMPLEMENTED | pending | provider order list with payment/provisioning evidence; no invented order-detail endpoint |
| P13 | P-D | `/provider/vms` | `visuals/P13.png` | IMPLEMENTED | IMPLEMENTED | pending | provider VM list and state filter |
| P14 | P-D | `/provider/vms/:vmId` | `visuals/P14.png` | IMPLEMENTED | PARTIAL | pending | detail is safely composed from scoped list because no provider VM-detail route exists |
| P15 | P-E | `/provider/billing` | `visuals/P15.png` | IMPLEMENTED | IMPLEMENTED | pending | grouped financial facts and independent invoice status aggregates |
| P16 | P-E | `/provider/invoices` | `visuals/P16.png` | IMPLEMENTED | IMPLEMENTED | pending | provider-attributed invoice allocation list; no provider detail/download route confirmed |
| P17 | P-F | `/provider/revenue` | `visuals/P17.png` | IMPLEMENTED | IMPLEMENTED | pending | persisted revenue trend and conversion/discount facts only |
| P18 | P-F | `/provider/usage` | `visuals/P18.png` | IMPLEMENTED | IMPLEMENTED | pending | VM state and usage trend evidence; no fabricated capacity series |
| P19 | P-G | `/provider/support`, `/provider/support/:ticketId` | `visuals/P19.png` | IMPLEMENTED | PARTIAL | pending | legacy actor-role API; page visibly documents missing organization filter |
| P20 | P-G | `/provider/audit` | `visuals/P20.png` | IMPLEMENTED | PARTIAL | pending | legacy audit query has no organization filter; read-only limitation disclosed |
| P21 | P-G | `/provider/settings` | `visuals/P21.png` | IMPLEMENTED | IMPLEMENTED | pending | users/me profile and logout-all; provider organization settings absent |
| P22 | P-G | `/provider/team` | `visuals/P22.png` | BLOCKED | BLOCKED | pending | no dedicated team/member API; explicit capability notice instead of global directory inference |
| P23 | P-G | `/provider/notifications` | `visuals/P23.png` | IMPLEMENTED | PARTIAL | pending | authenticated user notification contract; no organization-wide notification API |

## Batch checkpoints

| Batch | Screens | Status | Verification |
|---|---|---|---|
| P-A | P01-P03 | IMPLEMENTED | Web build passed; browser screenshot pending |
| P-B | P04-P08 | IMPLEMENTED | Web build passed; capacity sub-panel and browser screenshot remain follow-up verification |
| P-C | P09-P11 | IMPLEMENTED | Web build passed; live provider mutation verification pending |
| P-D | P12-P14 | IMPLEMENTED | Web build passed; P14 explicitly partial because backend lacks provider detail route |
| P-E | P15-P16 | IMPLEMENTED | Web build passed; live financial reconciliation pending |
| P-F | P17-P18 | IMPLEMENTED | Web build passed; analytics require live PostgreSQL data for populated verification |
| P-G | P19-P23 | IMPLEMENTED WITH LIMITATIONS | Web build passed; P19/P20/P23 backend contract limitations and P22 blocked |

## Verification log

- Discovery and backend contract review: complete.
- MP02 visual references: key P01, Batch-PA, P09 and P15 references inspected; remaining individual references are not claimed as browser acceptance evidence.
- Protected theme hashes: baseline recorded in implementation notes; recheck before final report.
- Web build: `npm run build --workspace @cloudpilot/web` passed after MP02 routes/components were added.
- Provider API smoke: pending local API/database availability.
- Browser screenshots: pending browser automation capability.

## Resume point

Provider shell, API adapter and P01-P23 screen surfaces are implemented. Next verification checkpoint is a live authenticated provider session with an explicit organization UUID, followed by responsive browser screenshots and live API checks. Do not mark screenshot fields ACCEPTED without that evidence.
