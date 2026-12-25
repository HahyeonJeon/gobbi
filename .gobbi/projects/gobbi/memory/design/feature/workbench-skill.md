# Workbench skill

## Intent

[Workbench](../../../skills/workbench/SKILL.md) is a cross-domain operation skill that compiles a session's
authoritative records under Cowork or Workflow into a self-contained, revision-scoped HTML, CSS, and TypeScript
drafting workspace across `coding`, `authoring`, and `design` work. It lets users inspect topics, product designs
and codebase structures, discussions, task graphs, checks, and reviews while capturing target-addressed change
requests for deterministic `r1 → r2` reconciliation.

## Shape

- **Normalized 26-unit Ontology:** [Workbench Schema](../../../skills/workbench/schema.md) defines six-field
  units covering the System, six optional page kinds (`overview`, `topic`, `design`, `discussion`, `plan`,
  `results`), five Shell Chrome units (always-fixed collapsible rail/drawer Navigation, Top Bar, `Cmd+K` Search,
  docked Inspector, and Feedback Drawer), three Drafting Framing Primitives (`Title Block`, `Summary Strip`,
  `Sheet`), six Sheet Views (`Index`, `Diagram`, `Codebase Structure`, `Comparison`, `Specimen Sheet`, `Register`),
  three Records (`Target`, `Provenance` with structured `AgentAttribution`, and `Feedback Request`), and two Assets
  (`Style System` and `Icon Sprite`).
- **Evidence-driven anti-cloning composition:** Authors assemble snapshots from *mode and scope → reader question →
  real evidence → view* (1-page direct Cowork request, multi-topic Cowork with `Topic` pages, or multi-area product
  showcase), omitting pages that lack real evidence rather than cloning the bundled example. Process references to
  Cowork or Workflow stay light.
- **Role-pure pages and views:** `Design` holds current architecture, `Codebase Structure` (Packages/Modules →
  Public Classes/Interfaces → Public Methods with typed signatures, visibility markers, cross-module dependencies,
  filtering, and clickable `file:line` Inspector anchors), behavior, or visual specimens with zero embedded
  `decision-gate` sections. `Discussion` holds all open (expanded) and decided (compact, with compared options
  collapsible and `Revisit if` shown only when recorded) choices. `Plan` is purely task-centric: a topological
  dependency-wave DAG ordered by `dependsOn` (optional `milestones`), live progress, active/blocked focus, and
  compact `type · model · effort` subagent attribution. `Results` separates commit-bound `Checks`
  (`variant: "verification"`, downgrading mismatched commits to `stale-needs-rerun`) from history-exempt `Reviews`
  (`variant: "reviews"`).
- **Ten-factor neutral drafting craft:** [Workbench Craft Contract](../../../skills/workbench/craft-contract.md)
  enforces a brighter pure neutral Black/White/Grey surface ladder (`#f6f6f6` ground, `#f7f7f7`–`#ffffff` layers),
  subtle layered SVG shadows, sharp `2–3px` corners, zero orange accents, pure-ink active focus (`#111111` light /
  `#f5f5f5` dark) paired with emerald green (`#16a34a` / `#22c55e`) and crimson (`#dc2626` / `#ef4444`) across a
  4-state opacity hierarchy (`active` `1.0`, `done` `0.78`, `planned` `0.50`, `blocked` `1.0`), semantic-only `4 3`
  dashed strokes, unstroked SVG text, overlap-free tall Figures with dedicated routing lanes, and restrained
  `prefers-reduced-motion`-safe motion.
- **Validated local icon sprites:** `assets/ui-icons-sprite.svg` provides 38 `0 0 24 24` inline SVG symbols (`34`
  monochrome `wb-ico-*` chrome glyphs plus `4` official agent runtime marks: `wb-rt-claude`, `wb-rt-antigravity`,
  `wb-rt-codex`, `wb-rt-grok`), with upstream provenance and MIT notices tracked in `assets/LICENSES.md`. Optional
  `brand-*` marks are strictly semantic on architecture nodes or specimens—never on `Index`, `Plan` tasks, or
  `Reviews` cards.
- **Disk-first runtime and feedback round-trip:** `engine/src/` compiles to a `file://`-safe classic JavaScript
  bundle (`engine/dist/workbench-engine.js`) paired with a minimal 15-line HTML skeleton and zero external network
  or font binary dependencies. Browser feedback persists in `localStorage` with Copy/Export fallback, stays
  non-binding until routed through Gobbi owners, and reconciles immutably on stable `targetId` anchors in `rev-N+1`.
- **Automated verification and plugin-distributable showcase:** `scripts/verify_workbench.py` and `tests/workbench/`
  validate schema integrity, SVG sprite invariants, classic bundle safety, unique `targetId` bindings, and feedback
  reconciliation. [Analytics Platform Example](../../../skills/workbench/examples/analytics-platform/README.md)
  ships inside the skill linking canonical `../../assets/workbench.css` and `../../engine/dist/workbench-engine.js`
  with system `Inter`/`JetBrains Mono` fallbacks, projected identically into `plugins/gobbi/` and
  `plugins/antigravity/gobbi/` via `guard.py sync`.

## Related designs

- [Ontology skill](ontology-skill.md)
- [Discussion](../process/discussion.md)
- [Review](../process/evaluation.md)
- [Cowork implementation commits](../process/cowork.md)
- [Repository guard and skill checker](../architecture/repository-guard.md)
