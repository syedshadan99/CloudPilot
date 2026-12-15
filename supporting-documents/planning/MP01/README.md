# CloudPilot MP01 — Codex CLI handoff

This package is a **planning/implementation directive**, not a patch to the repository. No application source is modified by extracting it.

1. Extract `CloudPilot-MP01-Customer-Portal.zip` into `C:\Users\DELL\Desktop\CloudPilot\supporting-documents\planning` so the folder is `supporting-documents\planning\MP01\`.
2. Open a terminal in the CloudPilot repository root on branch Ayan. Start your existing Codex CLI session (`codex`).
3. Copy the full contents of `START-CODEX.txt` into the session. The agent must read `MP01-Customer-Portal.md` and the original roadmap/theme files before implementing. The master file includes visual links; the PNGs are local references. If the CLI does not automatically view images referenced from Markdown, attach the relevant PNGs through its installed image input capability (consult `codex --help` for that version) at the current batch. No need to attach all 35 images simultaneously.
4. Approve only necessary local operations within the scope. Keep GitHub actions manual. Inspect the tracker and build/test evidence after each batch, not just at the end.
5. If context ends, resume in the same repo with the same master document and updated tracker, requesting the next unfinished batch.

## Package contents
- `MP01-Customer-Portal.md`: full master directive, 25 screen specifications, visual/motion requirements, source contracts, safety rules, implementation/checkpoint and acceptance plan.
- `START-CODEX.txt`: short launch prompt pointing to the full master directive.
- `visuals/C01.png`…`C25.png`: one rendered, illustrative screen concept per roadmap ID.
- `visuals/C01-dark.png`, `visuals/C01-mobile.png`: two additional dashboard variants.
- `visuals/Batch-CA.png`…`Batch-CH.png`: eight contact sheets for fast batch reviews.

Visuals are original HTML/CSS concept renders using approximate theme surfaces, system Inter, a conceptual brand mark and existing CloudPilot cloud illustrations. They are not screenshots of implemented React screens, do not demonstrate working interactions or prove backend integration, and must not be shipped as application UI. The actual supplied theme, official brand components, verified local contracts, and accessibility checks govern implementation. C09 and C21 concept images combine list and detail/form patterns; the master prompt requires their individual routes where applicable. The documented lack of certain endpoints is based on the inspected Ayan endpoint inventory and must be rechecked locally; blocked features must not be faked. No changes to the actual CloudPilot repository have been performed by creating this package.
