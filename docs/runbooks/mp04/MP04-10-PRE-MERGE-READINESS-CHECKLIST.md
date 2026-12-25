# MP04.10 Pre-Merge Readiness Checklist

## Gate A — source and automated code audit

- [x] Current branch is `Ayan`; existing local changes and roadmap preserved.
- [x] API TypeScript build passes in this environment.
- [x] Web production build passes in this environment (existing chunk-size warning remains).
- [x] Web Vitest: 73 tests across 10 files; final full run passed.
- [x] API unit tests: 54 passed, 0 failed, 0 skipped.
- [x] `docs:check` passes (126 routes and documented operations).
- [x] C01–C25 source/contract audit matrix produced.
- [x] Confirmed C25 payment activity navigation defect fixed and rendered regression test added.
- [x] Integration-test database fallback removed; unit guard rejects the development DB target.
- [ ] Rendered interaction tests for all 25 screens (only C10, C14, C24, C25 currently represented).
- [ ] Provider-authoritative C18/C19 pricing and safe resize execution (policy blocked).
- [ ] Complete approved notification producer families.
- [ ] PostgreSQL persistence/concurrency and authenticated HTTP/CSRF verification.
- [ ] Docker/Redis/Bloom/NGINX runtime tests.

**Gate A result: PARTIAL.** This is not a merge recommendation. Do not merge while P0 commercial policy and staging evidence blockers remain unresolved.

## Gate B — live owner certification

- [ ] Isolated database identity and migrations verified.
- [ ] API, frontend and worker running against isolated staging only.
- [ ] Authenticated customer/provider workflows pass.
- [ ] Cross-account and CSRF negatives pass.
- [ ] PostgreSQL persistence, worker retry and concurrency pass.
- [ ] Browser screenshots, console and network review complete.
- [ ] Responsive light/dark and accessibility review complete.

**Gate B: DEFERRED — NOT CERTIFIED.** Use `MP04-10-OWNER-MANUAL-BROWSER-ACCEPTANCE.md`.
