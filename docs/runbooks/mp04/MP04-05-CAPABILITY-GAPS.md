# MP04.5 Capability and Integrity Gaps

These gaps were verified from source during MP04.5. No live database or HTTP environment was used.

## MP04-CG-05A — VM stop transition has no system completion path

- **Affected screen:** C12.
- **Observed state contract:** customer stop transitions `RUNNING` to `STOPPING`; the state-machine comment says the system later sets `STOPPED`.
- **Missing capability:** no worker/service/provider adapter method that completes the stop transition was found. The adapter exposes capacity check, provision and resize only.
- **Closest implementation:** `VmsService.applyAction()` and `vm-state-machine.ts`.
- **Security:** completion must be system-owned; customers must not submit a fake `STOPPED` transition.
- **Required correction:** define a simulated lifecycle completion using the established backend architecture, atomically persist state and event, preserve billing cutoff semantics, and make retries idempotent. Do not mark a VM stopped from the UI.
- **Tests:** valid stop and completion; duplicate completion; operation race; event ordering; owner isolation; billing boundary; failure/retry.
- **Owner:** MP04.7 or a specifically authorized lifecycle follow-up; retest in MP04.9/MP04.10.
- **Status:** SOURCE-VERIFIED GAP.

## MP04-CG-05B — Resource-change price is not provider-authoritative

- **Affected screens:** C18–C19.
- **Previous implementation:** `apps/api/src/modules/upgrades/pricing-calculator.ts` used fixed USD per-resource rates and JavaScript floating-point rounding; repository responses derived monthly prices from that calculator.
- **Current disposition:** new C18 requests fail closed with HTTP 409 before persistence, and the response adapter no longer derives monthly prices from the fixed rate card. Existing history is preserved.
- **Why insufficient:** no active provider pricing version, provider organization, currency, exact money utility, or billing/charge consequence participates in a valid customer change. Existing C18 is a financial workflow, so no customer request can be certified until the pricing contract is implemented.
- **Required contract:** derive provider context from the owned VM/order; calculate old and new configuration using an approved active pricing version and exact money arithmetic; persist immutable pricing version/currency/amount snapshots; revalidate capacity and quote eligibility on confirmation; preserve original order/invoice snapshots.
- **Security:** never accept client organization or provider IDs as authority. Preserve provider approval and explicit customer confirmation.
- **Tests:** supported currencies/cycles; exact arithmetic; pricing-version change after request; missing rule; capacity shortfall; unauthorized customer/provider; repeated/concurrent approval/confirmation; historical snapshot stability.
- **Owner:** MP04.7 unless the accepted roadmap identifies an existing resource-change pricing contract that can be used without schema change. Do not enable a fabricated fixed-rate result as authoritative.
- **Status:** SOURCE-VERIFIED FINANCIAL INTEGRITY GAP; unsafe new quote path fail-closed.

## MP04-CG-05C — Customer usage aggregate is bounded

- **Affected screen:** C14.
- **Current behavior:** all-owned-VM selection requests each owned VM's existing latest-48-record endpoint and combines those returned samples.
- **Limitation:** this is not a complete-history or paginated aggregate; no all-VM usage endpoint or paging contract was found. The UI copy identifies that it shows latest samples per VM.
- **Required decision:** retain the documented bounded view or add a customer-owned, paginated aggregate through existing backend conventions. Any aggregate must preserve ownership and deterministic ordering. Do not infer billable totals from monitoring samples.
- **Tests:** more than 48 samples per VM, pagination boundaries, multiple VM ownership, stale response cancellation, empty records, and no cross-customer leakage.
- **Owner:** MP04.7 if complete aggregate reporting is required by the roadmap; otherwise close with accepted bounded contract plus browser evidence.
- **Status:** SOURCE-VERIFIED CONTRACT LIMITATION.

## MP04-CG-05D — Upgrade transitions need race-safe persistence evidence

- **Affected screens:** C18–C19.
- **Current behavior:** request/approval/confirmation/status and simulated resize involve separate repository operations. Existing source did not establish an atomic claim protecting two concurrent approval or confirmation attempts from running resize twice.
- **Required correction:** use conditional state transitions or a row-locked transaction/claimed job consistent with current architecture; do not hold a DB transaction open over a provider call. Persist an idempotent execution claim and make recovery explicit.
- **Tests:** concurrent approval, concurrent customer confirmation, provider approval vs customer confirmation, duplicate worker/action, interruption, and exactly one resize application against isolated PostgreSQL/provider simulation.
- **Owner:** MP04.7 or targeted C18 follow-up before final acceptance.
- **Status:** SOURCE-VERIFIED RACE RISK; runtime reproduction BLOCKED.
