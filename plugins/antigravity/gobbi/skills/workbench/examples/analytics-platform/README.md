# Analytics Platform — Workbench Reference Showcase

Analytics Platform is the self-contained, figure-first reference Workbench bundled inside the
Workbench skill (`schemaVersion: "5.0.0"`). It spans seven pages across five page kinds,
containing 21 numbered sheets (`01–02` on `Overview` plus 19 across `Design`, `Discussion`,
`Plan`, and `Results`) across both `r1` and `r2`.

## Pages Included

- **Overview (`overview` · `Index`):** Ruled Title Block leading with the `T8` release hold,
  4-cluster summary strip, clean `01 Index` without logo clutter, and `02 Changes since r1`
  (`02 Baseline` in `r1`).
- **Data Platform (`design-platform` · `D1`):** `S1 Architecture` with 11 full-color service marks
  and `C1` decision link, concise `S2 Components` register (full six-field Ontology in
  `Inspector`), and `S3 Codebase structure` mapping four modules, six public classes/interfaces,
  and 18 typed public methods.
- **Event Sync (`design-eventsync` · `D2`):** `F1 Recount and retry` across three mismatch
  scenarios, `F2 Request budgets` rate-scope diagram, and `F3 Runbook and test` prose diff paired
  with `test_recount.py:172`.
- **UI Kit (`design-uikit` · `D3`):** `U1 Card variants` in context across three explorations,
  `U2 Components` (`light`, `dark`, `checker`, `2D/2.5D`), and `U3 Card controls` synced live to
  `SurfaceCard.tsx`.
- **Discussion (`discussion` · `C`):** Open decision `C1 Catalog deployment` expanded first with
  its `R1` revisit condition, followed by decided `C2 Second mismatch` and `C3 Dark surface rim`
  with collapsible option comparisons and structured agent attribution.
- **Plan (`plan` · `P`):** `P1 Tasks` pure dependency-wave task graph across nine tasks with
  structured agent attribution and no milestone boxes or status-chip clutter.
- **Results (`results` · `R`):** `R1 Deliverables`, `R2 Verification Pipeline` with proportional
  service tiers, `R3 Checks` (`576` executed, `1` live smoke `not run`), `R4 Reviews`,
  `R5 Review history`, and `R6 Open risks` (`5 open (2 blockers)`).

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
