# Strata 0.4.2 — Flagship Multi-Domain Workbench Showcase

**Strata** is a self-contained, zero-CDN interactive Workbench reference showcase spanning three coordinated engineering, visual design, and technical authoring domains:

1. **Platform Architecture (`design-platform` — Coding):** Containerized lakehouse and UI topology (`strata-core`, `strata-platform` CLI `strata 0.4.2`, `strata-vizkit`, `strata-web`) featuring all 11 official open-source icons (`Apache Airflow`, `Python`, `TypeScript`, `Docker`, `Apache Spark`, `Apache Arrow`, `Trino`, `Apache Polaris`, `Apache Iceberg`, `PostgreSQL`, `MinIO`), multi-level `.wb-el-1`..`.wb-el-4` surface regions, ISO 128 wire grammar, a 6-step opt-in causal flow (`schedule → extract → ingest → normalize → quality gate → query`), a 6-field Ontology table, a Before-vs-Target module map, and an open Architecture Decision Gate.
2. **Match Telemetry Pipeline (`design-telemetry` — Coding + Authoring):** Interactive `c3-e-recount` reconciliation flow for `championship-2026` (`bronze.match_archive`, `bronze.live_feed`, `silver.match_telemetry`) proving the full **`r1 → c3-e-recount → r2`** revision round-trip, paired with an Authoring Decision Gate and a `prose-diff` Spec & Code Parity panel anchored to `packages/strata-platform/tests/unit/domains/match_telemetry/test_recount.py:172`.
3. **Strata VizKit Studio (`design-vizkit` — Design + Coding):** 3-tier Asset Specimen Grid (Level-0 Atomic Units → Component Composition Tree → In-Content Showcase) with `light | dark | checker` ground switching and `2D / 2.5D` projection toggle, Multi-Runtime Comparison (`Claude | Codex | Antigravity`) with launcher-verified Provenance Stamps and one-click **Harvest Gap** feedback, and a live-parameter `SurfaceCard.tsx` Spec & Code Parity panel.
4. **Plan (`plan`):** Goal progress bar, 4 coarse milestones, an acyclic 9-task SVG DAG synchronized with a keyboard-accessible delivery matrix, select-to-view implementation specs, and an `as-of` commit receipt stamp.
5. **Verification (`verification`):** Ready vs. unready summary, 8 test tiers (`static` [3], `unit` [476], `packaging` [3], `spark` [3], `iceberg` [48], `airflow` [1], `service` [42], and `live` [1 — explicitly marked `not run`]), structured per-tier and summary counts (`576` executed + `1` not run), test-to-source mirror coverage, and independent Reviewer Verdict cards (`reviewer` + `codex`, upgrading `r1` `REVISE` → `r2` `ACCEPT`).
6. **Issues (`issues`):** Full 82-row client-side filterable, searchable, sortable typed Gap Ledger spanning `Defect` (`R1..R51`, including open High Go-Live Blockers `R10` and `R11`), `Domain Coupling` (`N1..N18`), and `Documentation` (`D1..D13`).

## Opening the Workbench

### Option 1 — Direct `file://` (Zero Server Required)
Open `index.html` directly in any modern browser. All fonts (`Inter`, `JetBrains Mono`), UI/brand SVG sprites, CSS (`assets/workbench.css`), classic runtime bundle (`assets/workbench-engine.js`), and the complete `r1` + `r2` snapshot JSON are local and self-contained with zero `<script type="module">` or external network dependencies.

### Option 2 — Local HTTP Server (`0.0.0.0:<port>`)
```bash
python3 -m http.server 8765 --bind 0.0.0.0 --directory examples/workbench/strata
```
Then visit `http://127.0.0.1:8765/index.html`.

## Verifying the `r1 → c3-e-recount → r2` Round-Trip
1. Open `#rev=r1&page=design-telemetry&target=c3-e-recount` to inspect the `r1` draft where a second recount mismatch routes to an unspecified path, `test_recount.py:172` fails, reviewers return `REVISE`, and `fb-recount-01` is recorded as `received`.
2. Switch to `r2` in the Utility Bar (or open `#rev=r2&page=design-telemetry&target=c3-e-recount`) to verify that `c3-e-recount` now routes second mismatches to `4b. Hold Unit as due` with a `recount_exhausted` event in `bronze.recount_audit`, `test_recount.py:172` passes (476/476 unit checks), reviewers return `ACCEPT`, and the Feedback Drawer **Reconciled Dispositions** tab marks `fb-recount-01` as `resolved` in `r2`.

## Automated Verification
From the repository root, run the standard-library verifier:
```bash
python3 .gobbi/projects/gobbi/skills/workbench/scripts/verify_workbench.py \
  examples/workbench/strata/index.html
```

## File Layout
- `index.html` — Self-contained HTML shell with inlined UI + brand SVG sprites and embedded `#wb-snapshot-data` JSON.
- `data/strata-snapshot.json` — Standalone copy of the embedded `r1` + `r2` snapshot JSON.
- `assets/fonts.css` — Self-hosted `@font-face` declarations for local `Inter` and `JetBrains Mono` variable fonts.
- `assets/workbench.css` — Canonical Workbench design system stylesheet (zero external/local `url()` dependencies).
- `assets/workbench-engine.js` — Precompiled classic browser runtime bundle.
- `assets/brand-icons-sprite.svg` — 11 official open-source technology marks.
- `assets/fonts/` — Self-hosted hinted `Inter` and `JetBrains Mono` variable fonts.
- `LICENSES.md` — Font and open-source brand mark attribution and licensing notices.
