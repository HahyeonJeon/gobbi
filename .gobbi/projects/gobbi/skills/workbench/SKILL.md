---
name: workbench
description: "Workbench compiles session records into revision-scoped HTML drafting workspaces for visual review and target-addressed feedback. Use it when a session's topics, designs, discussions, tasks, or results need figure-first inspection and round-trip change requests."
allowed-tools: Read, Grep, Glob, Bash, Write, Edit
skill-type: operation
---

# Workbench

Workbench transforms a session's authoritative records into a self-contained, revision-scoped HTML, CSS, and
TypeScript drafting workspace across `coding`, `authoring`, and `design` sessions under
[Cowork](../cowork/SKILL.md) or [Workflow](../workflow/SKILL.md). Use it to inspect topics, product designs and
codebase structures, discussions, task graphs, checks, and reviews, and to capture target-addressed change
requests for round-trip reconciliation.

## Principles

### Compose from session evidence, never from a template

Choose pages and views from what the session actually produced—mode and scope, reader question, real evidence,
then view—rather than cloning the reference showcase or inventing empty placeholder pages.

### Separate current design from decision debates

Keep `Design` pages strictly devoted to the current architecture, codebase structure, behavior, or visual system,
and place every open or locked option comparison exclusively on `Discussion`. Link the two with lightweight
`decisionRefs` and `affectedRefs` chips so neither page blurs its role.

### Lead with spacious architectural figures and plain language

Open every page with a ruled `Title Block` and a visual `Index`, `Diagram`, `Codebase Structure`, `Summary Strip`,
or `Register` using natural wording (`Index`, `Changes since r1`, `Tasks`, `Checks`, `Reviews`, `Revisit if`).
Give figures generous unconstrained height and dedicated routing lanes so wires never overlap boxes or each other.

### Preserve stable target identity and honest attribution

Bind every inspectable node, module, symbol, sheet, decision, task, check, specimen, and register row to a
deterministic `targetId` and source anchor so `r1` feedback re-anchors cleanly in `r2`. Surface verified
provenance and structured subagent attribution (`type`, `model`, `effort`) with official runtime marks honestly,
and hand choices, edits, and verdicts back to their Gobbi owners.

## Rules

- **NEVER fabricate missing goals, provenance, attribution, or passing check results.** Emit explicit
  `goal-unrecorded`, `unverified`, `unavailable`, `not run`, or `stale-needs-rerun` states so reviewers never act
  on invented evidence.
- **NEVER treat a browser click or Feedback draft as binding approval.** Route every user-owned direction choice
  through [Discussion](../discussion/SKILL.md) and every artifact edit through its owning domain workflow.
- **MUST bind caller-supplied session and topic identifiers, revision IDs, and exact source paths before
  reading.** Directory scanning without explicit paths can pull the wrong topic or miss session receipts.
- **NEVER embed `decision-gate` sections on `Design` pages or clone the reference showcase blindly.** Place all
  open and decided option comparisons on `Discussion`, omit pages lacking real evidence, and keep brand icons
  optional and strictly semantic.
- **Compile active TypeScript to a `file://`-safe classic bundle with pure neutral chrome, zero orange, and
  validated local sprites.** Classic scripts avoid `CORS` failures on disk snapshots while pure-ink active focus,
  emerald green, crimson red, and 4-state opacity hierarchy keep status unmistakable.
- **Keep primary navigation viewport-fixed and reconcile every returned `commentId`, `targetId`, and `rev` in the
  next revision.** Collapsible desktop rails and narrow drawers keep navigation reachable, while immutable
  reconciliation preserves original quotes and records `received`, `resolved`, or `deferred`.

## Procedure

### Phase 1 — Assemble Snapshot

Compose a typed, revision-scoped snapshot manifest directly from the session's real records following
*mode and scope → reader question → evidence → view*. Done when the snapshot JSON validates against
[Workbench Schema](schema.md), includes only pages backed by real evidence without decisions on `Design`, and
marks every missing or stale input explicitly.

#### 1.1 Bind caller inputs and choose composition shape

- Accept `sessionId`, `topicId`, `revId`, subject commit or timestamp, output directory (default
  `<session-or-topic>/tmp/workbench/rev-NN/`), and exact source paths from the manager. Stop and request missing
  identifiers instead of scanning unrelated trees.
- Select the smallest shape from [Evidence-Driven Composition](#evidence-driven-composition) that fits the
  session's real records—never cloning [Analytics Platform Example](examples/analytics-platform/README.md) or
  forcing heavy Cowork or Workflow ceremony. Use session `Overview` plus optional `Topic` (`kind: "topic"`) pages
  when a Cowork session spans multiple topics, or omit pages that lack real evidence.
- Verify `Provenance` and subagent `AgentAttribution` (`type`, `runtime`, `model`, `effort`) against launcher or
  session records. Mark unconfirmed fields quietly as `unverified` or `unavailable`, and emit `goal-unrecorded`
  when no goal exists.

#### 1.2 Extract pages, targets, and execution status

- Populate only applicable pages (`overview`, `topic`, `design`, `discussion`, `plan`, `results`) per
  [Workbench Schema](schema.md) with `1–3` word noun-phrase titles and plain labels (`Index`, `Changes since r1`,
  `Commit history`, `Tasks`, `Checks`, `Reviews`). On Coding `Design` pages, add a `Codebase Structure`
  (`codebase-structure`) sheet exposing packages/modules, public classes/interfaces, methods, `file:line` anchors,
  and cross-module dependencies; keep `Discussion` open choices expanded and locked choices compact, and keep
  `Plan` a pure topological task graph (`dependsOn`, optional `milestones`).
- Register every inspectable element—including codebase modules, symbols, and page roots—in `revisions[].targets`
  with required fields (`targetId`, `pageId`, `artifactId`, `kind`, `label`) plus concise relative `sourcePath`
  anchors, ontology, and attribution. Reuse prior `targetId` values across revisions so deep links survive edits.
- Bind `Checks` (`variant: "verification"`) and latest `review-verdicts` to the frozen commit hash with strict
  `passed`, `failed`, `not run`, or `inconclusive` states, downgrading commit mismatches to `stale-needs-rerun`
  without invalidating non-verification deliverables. Keep historical `Reviews` (`variant: "reviews"`) and
  `coverage` rows exempt from stale auto-downgrade.

### Phase 2 — Build and Verify Workbench

Emit the self-contained HTML, CSS, and TypeScript drafting workspace and prove its visual craft, asset integrity,
and interactive contracts on the delivered files. Done when the disk snapshot runs cleanly over `file://` and
static servers, `verify_workbench.py` exits with zero errors, and desktop and narrow viewports confirm fixed
navigation and target inspection.

#### 2.1 Render shell, style system, and minimal HTML

- Generate `data/snapshot.json` and `index.html` using a small scratch Python script in `tmp/` rather than
  hand-editing raw JSON inside HTML, following the
  [Minimal Standalone HTML Skeleton](#minimal-standalone-html-skeleton) below. Copy
  [Style System](assets/workbench.css) and [Workbench Engine](engine/dist/workbench-engine.js) into local
  `assets/` for session snapshots (optionally adding `fonts.css`), whereas the bundled
  [Analytics Platform Example](examples/analytics-platform/README.md) links canonical `../../assets/workbench.css`
  and `../../engine/dist/workbench-engine.js` with system `Inter` and `JetBrains Mono` fallbacks.
- Inline the 38-symbol [Icon Sprite](assets/ui-icons-sprite.svg) (`34` `wb-ico-*` UI glyphs plus `4` official
  runtime icons: `wb-rt-claude`, `wb-rt-antigravity`, `wb-rt-codex`, `wb-rt-grok`) and any optional semantic
  `<symbol id="brand-<slug>">` marks (architecture nodes or specimens only—never `Index`, `Plan` tasks, or
  `Reviews` cards). Set root state attributes (`data-theme`, `data-rail-collapsed`, `data-inspector-open`,
  `data-feedback-open`, `data-rev`) and let the classic bundle auto-boot from `#wb-snapshot-data`.
- Enforce all ten factors in [Workbench Craft Contract](craft-contract.md), including the brighter near-white
  surface ladder (`#f6f6f6` ground, `#f7f7f7`–`#ffffff` layers), subtle layered SVG shadows, sharp `rx=2..3`
  rectangles, semantic-only dashed strokes, pure-ink active plus emerald/crimson 4-state opacity hierarchy (zero
  orange), overlap-free tall figures (`>= 56px` / `>= 72px` lanes), unstroked SVG text, and
  [Asset Licenses](assets/LICENSES.md) provenance.

#### 2.2 Verify structure, assets, and viewports

- Run `python3 <workbench-skill-dir>/scripts/verify_workbench.py <output-dir>` after the final edit to confirm
  snapshot schema validity, zero broken assets, exact `0 0 24 24` SVG symbols (`wb-ico-`/`wb-rt-`/`brand-`),
  classic script syntax, unique `targetId` bindings, and immutable feedback reconciliation.
- Confirm keyboard reachability, `Cmd+K` search, docked `Inspector` target inspection, `Feedback` reload-safe
  draft storage and selectable export fallback, and light/dark/system theme switching.
- Verify viewport-fixed `Navigation` at desktop (`>= 768px`, collapsible rail plus `44px` `Top Bar`) and narrow
  (`< 768px`, fixed bar and drawer) breakpoints, and fix every failure at its root before returning the snapshot
  path.

### Phase 3 — Reconcile Feedback

Ingest returned target-addressed feedback, route each item to its Gobbi owner, and record its disposition in the
next revision. Done when every returned `commentId` is anchored, routed to its owner, and rendered with a
verified disposition in `rev-N+1`.

#### 3.1 Parse and re-anchor feedback payloads

- Parse each returned `Feedback Request` payload (`commentId`, `sessionId`, `topicId`, `rev`, `artifactId`,
  `targetId`, `quote`, `intent`, `requestText`, `createdAt`) and confirm `sessionId`, `topicId`, and `rev` match
  the session record.
- Resolve `targetId` against current sources; if the target moved or changed line numbers, re-anchor via
  `sourcePath`, `sourceLine`, and `quote`, flag `reAnchorNeeded` or `source-moved`, and preserve the original
  quote unmodified.

#### 3.2 Route requests to Gobbi owners

- Route consequential direction choices, option selections, and scope changes to
  [Discussion](../discussion/SKILL.md) so the user's decision is recorded through the runtime structured-input
  tool.
- Hand accepted edits to the owning domain workflow (`coding`, `authoring`, or `design`) and route verification
  of finished work to [Review](../review/SKILL.md). Mark unscheduled items `deferred` with an explicit reason.

#### 3.3 Emit the next revision with dispositions

- Run Phases 1 and 2 for `rev-N+1`, populating `feedbackDispositions[]` with `received`, `resolved`, or
  `deferred` for each processed `commentId` alongside its updated `targetId` and evidence.
- Return the `rev-N+1` snapshot path and `#rev=<revId>&page=<pageId>&target=<targetId>` anchor links to the
  manager so the user can reopen directly at each changed target and verify closure.

## Evidence-Driven Composition

Never clone `examples/analytics-platform/` as a fixed page skeleton. Pick the smallest shape backed by actual
session evidence:

| Session Shape | Recommended Pages | Notes |
|---|---|---|
| **1-page direct Cowork request** | `Overview` (or single `Topic`) | One primary `Diagram`, `Codebase Structure`, or `Comparison` plus `Checks`; omit empty sibling pages. |
| **Multi-topic Cowork session** | `Overview` (`Topics`) + `Topic` (`T1..Tn`) | One `Topic` page per active topic; add `Discussion` or `Results` only when real debates or review receipts exist. |
| **Full multi-area product showcase** | `Overview`, `Design` (`D1..Dn`), `Discussion`, `Plan`, `Results` | Product-area `Design` pages with `Codebase Structure` and `decisionRefs`, open-first `Discussion`, pure topological `Tasks`, and `Results`. |

## Minimal Standalone HTML Skeleton

Generate `data/snapshot.json` and assemble `index.html` with a small scratch Python script in `tmp/` so JSON
escaping, sprite inlining, and target registration stay repeatable. Every standalone snapshot needs only this
15-line shell:

```html
<!doctype html>
<html lang="en" data-theme="light" data-rail-collapsed="false" data-inspector-open="false" data-feedback-open="false" data-rev="r1">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Session Workbench</title>
  <link rel="icon" href="data:," />
  <link rel="stylesheet" href="assets/workbench.css" />
  <script defer src="assets/workbench-engine.js"></script>
</head>
<body>
  <!-- Inline assets/ui-icons-sprite.svg (and optional semantic brand sprite) here -->
  <div class="wb-shell"></div>
  <script id="wb-snapshot-data" type="application/json">{ /* validated snapshot JSON */ }</script>
</body>
</html>
```

## Page and Domain Mapping

Each canonical page serves all three domains without inventing separate shells; include only pages backed by
session evidence. See [Workbench Schema](schema.md) for the six-field [Ontology](../ontology/SKILL.md)
definitions across the System, six Pages, five Shell Chrome units, three Drafting Framing Primitives, six Sheet
Views, three Records, and two Assets.

| Page | Coding | Authoring | Design |
|---|---|---|---|
| **Overview** (`overview`) | `Title Block`, `Summary Strip`, `Index` (`Topics` / `Pages`), `Changes since r1` `Diagram` | `Title Block`, `Summary Strip`, `Index`, amendment delta `Diagram` | `Title Block`, `Summary Strip`, `Index`, visual diff delta `Diagram` |
| **Topic** (`topic-*`) | Bounded Cowork topic goal, architecture `Diagram`, `Codebase Structure`, local `Tasks`, and `Checks` | Bounded topic goal, prose `Comparison`, and doc `Checks` | Bounded topic goal, `Specimen Sheet`, and render `Checks` |
| **Design** (`design-*`) | Current architecture `Diagram`, `Codebase Structure` (modules → classes → methods), source `Comparison`, `decisionRefs` chips, opt-in ontology table | Information architecture `Diagram`, prose `Comparison`, `decisionRefs` chips, opt-in ontology table | Three-tier `Specimen Sheet`, runtime variants with `Provenance`, live `Comparison`, `decisionRefs` chips |
| **Discussion** (`discussion`) | Optional `Decision Map`, expanded open then compact decided `Decision` sheets (`Revisit if` only when recorded) | Expanded open then compact decided wording or structure `Decision` sheets | Expanded open then compact decided visual direction `Decision` sheets |
| **Plan** (`plan`) | Pure topological `Tasks` graph (`dependsOn`, optional `milestones`), live progress, active/blocked tasks first | Pure topological `Tasks` graph, coverage matrix, planned vs. completed tasks | Pure topological `Tasks` graph, component stage matrix |
| **Results** (`results`) | `Summary Strip`, deliverables, `Commit history` / coverage pipeline, `Checks`, `Reviews` (verdicts + history), `Open Risks` | `Summary Strip`, delivered docs, prose `Comparison`, `Checks`, `Reviews`, `Open Risks` | `Summary Strip`, delivered assets, light/dark `Comparison`, `Checks`, `Reviews`, `Open Risks` |

## References

| Name | Description |
|---|---|
| [Workbench Craft Contract](craft-contract.md) | Ten-factor architectural craft standard: brighter near-white Figure ladder, subtle layered SVG shadows, sharp `rx=2..3` corners, semantic-only dashed strokes, pure-ink active + green/red 4-state opacity hierarchy (zero orange), official runtime marks, and overlap-free tall Figures. |
| [Workbench Schema](schema.md) | Normalized 26-unit six-field Ontology for System, Pages (`overview`, `topic`, `design`, `discussion`, `plan`, `results`), Shell Chrome, Framing Primitives, six Sheet Views (including `Codebase Structure`), Records, and Assets, plus v5 snapshot JSON and `AgentAttribution`. |
| [Analytics Platform Example](examples/analytics-platform/README.md) | Multi-domain plugin-distributable reference showcase (never a mandatory clone template) linking canonical `../../assets/workbench.css` and `../../engine/dist/workbench-engine.js` with system `Inter` and `JetBrains Mono` fallbacks. |
| [Style System](assets/workbench.css) | Zero-dependency drafting-sheet stylesheet implementing the brighter near-white Figure ladder, subtle layered SVG shadows, sharp corners, zero-orange pure-ink + green/red status hierarchy, system font fallbacks, and fixed navigation geometry. |
| [Icon Sprite](assets/ui-icons-sprite.svg) | Build-validated 38-symbol `24x24` inline SVG sprite (`34` monochrome `wb-ico-*` chrome glyphs plus `4` official runtime marks: `wb-rt-claude`, `wb-rt-antigravity`, `wb-rt-codex`, `wb-rt-grok`). |
| [Asset Licenses](assets/LICENSES.md) | Provenance, upstream versions, and license records for bundled UI icons, official agent runtime marks, brand marks, and optional self-hosted fonts. |
| [Workbench Engine](engine/dist/workbench-engine.js) | Precompiled `file://`-safe classic JavaScript bundle driving navigation, search, inspector, sheets, figures, codebase structure, registers, and feedback drafts. |
| [Workbench Verifier](scripts/verify_workbench.py) | Automated verifier checking snapshot JSON, local links, SVG sprite invariants (`wb-ico-`/`wb-rt-`/`brand-`), classic bundle safety, target uniqueness, and immutable feedback reconciliation. |
| [Cowork](../cowork/SKILL.md) | User-led session mode whose topics and worktree records Workbench projects lightly without heavy ceremony. |
| [Workflow](../workflow/SKILL.md) | Checkpointed session mode whose stage records and receipts Workbench projects. |
| [Discussion](../discussion/SKILL.md) | Owns recording user-owned direction choices surfaced on `Discussion` pages and `Feedback` drafts. |
| [Review](../review/SKILL.md) | Supplies independent verdicts and historical reviews shown on `Results` and verifies resolved changes. |
| [Ontology](../ontology/SKILL.md) | Defines the six-field unit model used across opt-in Workbench ontology tables and the `Inspector` panel. |
