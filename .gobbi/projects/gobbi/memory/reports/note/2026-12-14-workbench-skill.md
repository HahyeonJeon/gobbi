# Workbench operation skill and showcase

**Completed at:** 2026-12-14T07:10:00Z

## Result

Added the project-agnostic cross-domain `workbench` operation skill at `.gobbi/projects/gobbi/skills/workbench/`
together with its TypeScript drafting engine, CSS design system, 38-symbol icon sprite (including official Claude,
Antigravity, Codex, and Grok runtime marks), automated verifier, unit test suite at `tests/workbench/`, and
plugin-distributable reference showcase at `.gobbi/projects/gobbi/skills/workbench/examples/analytics-platform/`,
projected identically to `plugins/gobbi/` and `plugins/antigravity/gobbi/`. All accepted architecture, visual
craft, anti-cloning composition, `Codebase Structure` view, and verification decisions are recorded in
[Workbench skill](../../design/feature/workbench-skill.md).

## Evidence

- **Delivered artifacts:** `.gobbi/projects/gobbi/skills/workbench/{SKILL.md,schema.md,craft-contract.md}`,
  `assets/{workbench.css,ui-icons-sprite.svg,LICENSES.md}`, `engine/src/` + compiled classic bundle
  `engine/dist/workbench-engine.js`, `scripts/verify_workbench.py`, `examples/analytics-platform/`,
  `tests/workbench/`, `.claude/settings.json`, `README.md`, `CHANGELOG.md`, and synced plugin mirrors under
  `plugins/gobbi/` and `plugins/antigravity/gobbi/`.
- **Automated checks:** `guard.py sync` 3-way mirror parity identical; `guard.py check` 0 errors across all 12
  checks; `check_skills.py` 0 errors across 19 skills; `167/167` unit tests passing (`tests/guard` 48,
  `tests/entry` 8, `tests/skill_checks` 56, `tests/workbench` 55); `verify_workbench.py` PASS across canonical and
  both plugin copies of `examples/analytics-platform/index.html`; `tsc --noEmit` and
  `node --input-type=commonjs --check` clean; `agy plugin validate --strict ./plugins/antigravity/gobbi` passed.
- **Visual and independent review verification:** Live headless Chromium proofs on `file://` and HTTP across
  `1440px`, `768px`, and `390px` in light and dark themes confirmed `0` runtime errors, `0px` horizontal overflow,
  `0` SVG text stroke offenders, and `0` wire/label/node collisions. Seven independent review checkpoints
  (`review-01` through `review-07`) across internal reviewers and Codex partner runs closed with `PASS` (`0`
  findings on final `review-07` Iteration 3).

## Remaining limits

- `tests/workbench/` is not yet invoked by `.github/workflows/guard.yml` or listed under `README.md`
  (`## Develop Gobbi`); this non-blocking follow-up from `review-02` is tracked in
  [Project Backlog](../../backlogs/project.md#wire-testsworkbench-into-guard-ci-workflow).

Net change: [Workbench operation skill added](../../history/2026-12-14-workbench-skill.md).
