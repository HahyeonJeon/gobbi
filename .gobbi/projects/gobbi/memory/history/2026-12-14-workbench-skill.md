# Workbench operation skill added

**Completed at:** 2026-12-14T07:10:00Z

## Changes

- Added the cross-domain `workbench` operation skill under `.gobbi/projects/gobbi/skills/workbench/` (`SKILL.md`,
  `schema.md`, `craft-contract.md`), encoding a normalized 26-unit Ontology, six optional page kinds (`overview`,
  `topic`, `design`, `discussion`, `plan`, `results`), six Sheet Views (including `Codebase Structure`),
  evidence-driven anti-cloning composition, structured `AgentAttribution` (`type`, `runtime`, `model`, `effort`),
  pure topological task-centric `Plan` graphs, and target-addressed feedback reconciliation.
- Added the zero-dependency drafting-sheet CSS system (`assets/workbench.css`), 38-symbol `24x24` SVG sprite
  (`assets/ui-icons-sprite.svg` with 34 chrome glyphs plus official Claude, Antigravity, Codex, and Grok runtime
  marks), license provenance (`assets/LICENSES.md`), TypeScript source (`engine/src/`), and `file://`-safe classic
  JavaScript bundle (`engine/dist/workbench-engine.js`) with brighter neutral B/W/G layers, subtle layered shadows,
  sharp `2–3px` corners, zero-orange pure-ink + green/red 4-state opacity hierarchy, semantic-only `4 3` dashed
  strokes, and overlap-free tall Figures.
- Added automated snapshot verification (`scripts/verify_workbench.py`), 55 unit tests (`tests/workbench/`), and
  the plugin-distributable multi-domain reference showcase (`examples/analytics-platform/`) with `r1 → r2`
  feedback round-trip proof and system font fallbacks.
- Registered `Skill(gobbi:workbench)` in `.claude/settings.json`, updated `README.md` and `CHANGELOG.md`, and
  synced identical plugin projections into `plugins/gobbi/` and `plugins/antigravity/gobbi/`.

Work account: [Workbench operation skill and showcase](../reports/note/2026-12-14-workbench-skill.md).
