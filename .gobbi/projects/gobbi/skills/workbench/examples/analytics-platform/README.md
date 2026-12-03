# Analytics Platform — Workbench v3 Reference Showcase

Analytics Platform is the self-contained, figure-first reference Workbench bundled inside the
Workbench skill. It spans seven pages across five page kinds, containing 23 numbered sheets
(`01–03` on `Overview` plus 20 across `Design`, `Discussion`, `Plan`, and `Results`) across both
`r1` and `r2`.

## Pages Included

- **Overview (`overview` · `Index`):** Ruled Title Block, 4-cluster neutral summary strip, 3-column
  Sheet Index with brand icon badges, visual `r1` to `r2` reconciliation flow, and Revision Changes.
- **Data Platform (`design-platform` · `D1`):** 11-runtime containerized lakehouse architecture with
  official full-color brand icons, 6-step opt-in trace, `C2` decision jump chip, and Ontology table.
- **Event Sync (`design-eventsync` · `D2`):** Operations-console `window-recount` flow with scenario
  tabs and step strip, rate-budget Source Scope diagram, and syntax-highlighted `test_recount.py:172`
  Caption Parity diff linked to `C3`.
- **UI Kit (`design-uikit` · `D3`):** Three-tier specimen grid (`light`, `dark`, `checker`, `2D/2.5D`),
  multi-runtime comparison (`Claude`, `Codex`, `Antigravity`), and live-parameter `SurfaceCard.tsx`
  code parity with editorial syntax colors linked to `C4`.
- **Discussion (`discussion` · `C`):** Dedicated decision workspace with `C1 Decision Map`, open
  decision `C2 Catalog Boundary`, locked decisions `C3 Mismatch Policy` and `C4 Surface Rim`
  (complete with criterion comparison matrices, rationale, and Design jump chips), plus `C5 Decision Log`.
- **Plan (`plan` · `P`):** Four-milestone acyclic 9-task graph with brand icons on every task,
  synchronized with the keyboard delivery matrix and docked Inspector.
- **Results (`results` · `R`):** Consolidated deliverables (`R1`), 8-tier proportional Verification
  Pipeline with brand icons (`R2`), structured Test Tiers (`R3`: `576` executed, `1` live tier
  `not run`), Source-to-Test Mirrors (`R3b`), Review Verdicts (`R4`), and Open Risks (`R5`).

## Opening the Workbench

### Option 1 — Direct `file://`

Open [index.html](index.html) directly in any modern browser. It links the canonical stylesheet
(`../../assets/workbench.css`) and classic runtime bundle (`../../engine/dist/workbench-engine.js`),
inlines the canonical UI and brand SVG sprites, and embeds `data/analytics-platform-snapshot.json`
verbatim with zero external network requests and zero bundled font binaries.

### Option 2 — Local Web Server

Serve the Workbench skill directory and open `/examples/analytics-platform/`:

```bash
python3 -m http.server 4040 --bind 0.0.0.0 \
  --directory .gobbi/projects/gobbi/skills/workbench
```

Then visit `http://127.0.0.1:4040/examples/analytics-platform/`.

## Verification

Run the standard-library Workbench verifier from the repository root:

```bash
python3 -B .gobbi/projects/gobbi/skills/workbench/scripts/verify_workbench.py \
  .gobbi/projects/gobbi/skills/workbench/examples/analytics-platform/index.html
```

## File Layout

- [index.html](index.html) — Self-contained HTML shell with inlined sprites and embedded snapshot.
- [data/analytics-platform-snapshot.json](data/analytics-platform-snapshot.json) — Standalone `r1`
  and `r2` snapshot JSON.
- [assets/brand-icons-sprite.svg](assets/brand-icons-sprite.svg) — 11 official open-source marks.
- [`LICENSES.md`](LICENSES.md) — Provenance, typography note, and open-source mark attribution.
