# MP04.10 Owner Manual Browser Acceptance

## Safety preconditions

- [ ] Branch `Ayan` deployed locally; record commit.
- [ ] Use only the isolated `cloudpilot_mp04_test` database on localhost:55432 and staging-only credentials.
- [ ] Verify DB name, host, port and test designation before migrations or fixtures.
- [ ] Do not use `.env` development DB credentials or reset any existing volume.
- [ ] Start API, frontend and provisioning worker using repository scripts; record process IDs/log paths.
- [ ] Capture customer/provider test account IDs in a secure local note, never in this report.
- [ ] Capture health endpoint results, DB identity check and baseline screenshot references.

## Customer acceptance

Record each as **PASS / FAIL / BLOCKED / NOT RUN**, with timestamp and evidence path.

| Check | Result | Evidence / notes |
|---|---|---|
| Login, `/auth/me`, logout, logout-all, expired/revoked session behavior | NOT RUN | |
| C01 dashboard empty and populated values; navigation and refresh | NOT RUN | |
| C02 setup validation, step save, resume, stale token conflict and retry | NOT RUN | |
| C03 catalog paging, Linux/Windows mapping, availability/search filters | NOT RUN | |
| C04 valid template/custom quote and invalid UUID/resource handling | NOT RUN | |
| C05 chat session/message persistence; formal negotiation and counter policy | NOT RUN | |
| C06/C07 offers, nested pricing, expiry, decline and approval eligibility | NOT RUN | |
| C08 explicit confirmation; timeout/retry with same logical idempotency key | NOT RUN | |
| C09 order snapshot, invoice reference and event history after refresh | NOT RUN | |
| C10 no-job, queued, running, ready, failed and retry projections from worker state | NOT RUN | |
| C11 owned VM inventory and empty state | NOT RUN | |
| C12 start/stop/restart/terminate eligibility, persisted state/events and stop completion | NOT RUN | |
| C13 read-only console events; no command execution | NOT RUN | |
| C14 select two VMs, verify samples switch, no stale result, bounded sample wording | NOT RUN | |
| C15 billing totals remain separated by currency; charge values match backend | NOT RUN | |
| C16 invoice filters and all actual statuses | NOT RUN | |
| C17 invoice details/payment history, eligible simulated payment, same-attempt retry and refresh | NOT RUN | |
| C18/C19 remain fail-closed; no quote or resize is fabricated | NOT RUN | |
| C20 notification read/read-all persistence and unread count | NOT RUN | |
| C21 ticket create/list/detail/public reply/closed restrictions | NOT RUN | |
| C22 profile valid/invalid update and server-persisted response | NOT RUN | |
| C23 logout-all and session expiry; unsupported controls remain clearly unavailable | NOT RUN | |
| C24 account deactivation displays unavailable policy state and does not mutate account | NOT RUN | |
| C25 activity projection ordering, safe labels, payment link to invoices, no raw audit data | NOT RUN | |

## Provider acceptance

| Check | Result | Evidence / notes |
|---|---|---|
| Provider login and organization scope | NOT RUN | |
| Template, pricing version, availability and capacity setup | NOT RUN | |
| Negotiation policy and offer review queue | NOT RUN | |
| Approve/reject offer with authorized provider admin; provider staff restriction | NOT RUN | |
| Support assignment/reply and internal-note privacy | NOT RUN | |
| Provider orders/provisioning controls only where supported | NOT RUN | |
| Cross-organization provider isolation | NOT RUN | |

## Cross-account and CSRF checks

- [ ] Customer A cannot access Customer B chat, offer, order, invoice, payment, VM, support ticket, notification or activity.
- [ ] Customer cannot spoof user/customer/actor/role/organization IDs.
- [ ] Provider A cannot access Provider B organization data.
- [ ] Mutation without CSRF, invalid/stale token, wrong session token and untrusted origin fail.
- [ ] Expired/revoked session is rejected on a second tab.
- [ ] Errors do not disclose private records or internal diagnostic data.

## Worker and database checks

- [ ] Verified payment event is consumed once; job is durable and unique by order.
- [ ] Worker interruption/restart safely retries; no duplicate VM.
- [ ] Failed capacity/provisioning is truthful and recoverable.
- [ ] Stop completion is durable and emits one lifecycle event.
- [ ] Payment/invoice allocations reconcile; no duplicate charge or payment credit.
- [ ] Migration status is recorded; no migration/reset against a non-test DB.

## Visual/browser checks

- [ ] Desktop, tablet and narrow mobile.
- [ ] Light and dark themes, theme persistence.
- [ ] Keyboard/focus order, reduced motion.
- [ ] Forms, menus, tables, charts, dialogs, deep links and refresh.
- [ ] No browser console/page errors; explain every failed request.
- [ ] Capture screenshots for affected screens and compare against accepted baseline; obtain owner review for any visual difference.

## Capability-gated expectations

- C18/C19 provider-authoritative resource-change pricing and execution are not approved; expect fail-closed behavior.
- C24 account deactivation has no approved policy/endpoint; expect truthful unavailable state.
- Additional C23 device listing, individual revocation and authenticated password change are not approved/currently supported.
- C14 usage is bounded recent monitoring data, not complete billing history.
- In-app notification event production is partial beyond provisioning outcomes.

## Owner sign-off

- Tester / date:
- Tested branch and commit:
- Staging DB identity evidence path:
- Browser/version and viewport/theme matrix:
- Open failures and owner:
- Final decision: **PASS / CONDITIONAL / FAIL**
- Owner approval for merge: **NOT GRANTED / GRANTED**
