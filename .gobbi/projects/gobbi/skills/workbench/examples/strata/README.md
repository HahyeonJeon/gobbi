# Strata 0.4.2 — Flagship Workbench Showcase

Strata is the self-contained, figure-first reference Workbench bundled inside the Workbench skill.
It spans seven pages across five page kinds, containing 20 numbered sheets across coding, authoring,
and visual design in both `r1` and `r2`.

## Sheets Included

- **Index (`overview`):** Ruled Title Block, 4-cluster monochrome summary strip, 3-column Sheet Index,
  and visual `r1` to `r2` reconciliation flow (`fb-recount-01`, `fb-vizkit-02`, `fb-arch-03`).
- **Platform (`design-platform` · `D1`):** 11-runtime containerized lakehouse figure with numbered step
  balloons `(1)..(6)`, inline `R10`/`R11` blocker chips, visual Catalog Boundary gate, and Ontology table.
- **Telemetry (`design-telemetry` · `D2`):** Operations-console `c3-e-recount` flow with scenario tabs
  and horizontal step strip, rate-budget Source Scope diagram, Recount Branch Gate, and `test_recount.py:172`
  prose diff.
- **VizKit (`design-vizkit` · `D3`):** Three-tier specimen grid (`light`, `dark`, `checker`, `2D/2.5D`),
  multi-runtime comparison (`Claude`, `Codex`, `Antigravity`) with Harvest Gap capture, and live-parameter
  `SurfaceCard.tsx` code parity.
- **Plan (`plan` · `P`):** Four-milestone acyclic 9-task graph synchronized with the keyboard delivery
  matrix and docked Inspector.
- **Verification (`verification` · `V`):** Four-cluster verification strip, 8-tier proportional Coverage
  Pipeline with Cutover Gate pin, structured Test Tiers ledger (`576` executed, `1` live tier `not run`),
  source-to-test mirrors, and independent review verdicts (`REVISE` in `r1` to `ACCEPT` in `r2`).
- **Issues (`issues` · `I`):** Clickable 4-cluster monochrome summary strip wired to filter the 82-row
  typed register (`R1..R51`, `N1..N18`, `D1..D13`) plus stacked Severity by Layer bars.

## Opening the Workbench

### Option 1 — Direct `file://`

Open [index.html](index.html) directly in any modern browser. It links the canonical stylesheet
(`../../assets/workbench.css`) and classic runtime bundle (`../../engine/dist/workbench-engine.js`),
inlines the canonical UI and brand SVG sprites, and embeds `data/strata-snapshot.json` verbatim with
zero external network requests and zero bundled font binaries.

### Option 2 — Local Web Server

Serve the Workbench skill directory and open `/examples/strata/`:

```bash
python3 -m http.server 4040 --bind 0.0.0.0 \
  --directory .gobbi/projects/gobbi/skills/workbench
```

Then visit `http://127.0.0.1:4040/examples/strata/`.

## Verification

Run the standard-library Workbench verifier from the repository root:

```bash
python3 -B .gobbi/projects/gobbi/skills/workbench/scripts/verify_workbench.py \
  .gobbi/projects/gobbi/skills/workbench/examples/strata/index.html
```

## File Layout

- [index.html](index.html) — Self-contained HTML shell with inlined sprites and embedded snapshot JSON.
- [data/strata-snapshot.json](data/strata-snapshot.json) — Standalone copy of the `r1` + `r2` snapshot.
- [assets/brand-icons-sprite.svg](assets/brand-icons-sprite.svg) — 11 official open-source technology marks.
- [`LICENSES.md`](LICENSES.md) — Provenance, typography note, and open-source mark attribution.
