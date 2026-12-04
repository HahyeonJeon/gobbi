---
name: workbench
description: "Workbench compiles session records into revision-scoped HTML drafting workspaces for visual review and target-addressed feedback. Use it when a session's designs, discussions, plans, or results need figure-first inspection and round-trip change requests."
allowed-tools: Read, Grep, Glob, Bash, Write, Edit
skill-type: operation
---

# Workbench

Workbench transforms a session's authoritative records into a self-contained, revision-scoped HTML, CSS, and
TypeScript drafting workspace across `coding`, `authoring`, and `design` sessions under
[Cowork](../cowork/SKILL.md) or [Workflow](../workflow/SKILL.md). Use it to inspect product designs, session
discussions and locked decisions, delivery plans, and verified results, and to capture target-addressed change
requests for round-trip reconciliation.

## Principles

### Organize by product, never by process

Present session work around what the user owns—goal readiness, product designs, recorded discussions, delivery
dependencies, and frozen-revision results—rather than session rounds, raw tool logs, or internal task numbers.

### Separate current design from decision debates

Keep `Design` pages strictly devoted to the current architecture, behavior, or visual system, and place every
open or locked option comparison exclusively on `Discussion`. Connect the two through lightweight `decisionRefs`
and `affectedRefs` chips so neither page blurs its role.

### Lead with figures and concise titles

Open every page with a ruled `Title Block` and a visual `Sheet Index`, `Diagram`, `Summary Strip`, or `Register`
instead of prose walls. Keep page and numbered `Sheet` titles `1–3` word noun phrases, storing status, date,
commit, and revision metadata in the `Title Block`.

### Preserve stable target identity and honest evidence

Bind every inspectable node, sheet, decision, task, check, specimen, and register row to a deterministic
`targetId` and source anchor so `r1` feedback re-anchors cleanly in `r2`. Surface verified provenance and exact
execution states directly from session records, and hand choices, domain edits, and verdicts to their Gobbi
owners.

## Rules

- **NEVER fabricate missing goals, provenance, or passing check results.** Emit explicit `goal-unrecorded`,
  `unverified`, `unavailable`, `not run`, or `stale-needs-rerun` states so reviewers never act on invented
  evidence.
- **NEVER treat a browser click or Feedback draft as binding approval.** Route every user-owned direction choice
  through [Discussion](../discussion/SKILL.md) and every artifact edit through its owning domain workflow.
- **MUST bind caller-supplied session and topic identifiers, revision IDs, and exact source paths before
  reading.** Directory scanning without explicit paths can pull the wrong Cowork topic or miss Workflow receipts.
- **NEVER embed `decision-gate` sections on `Design` pages.** Route all open and locked option comparisons to
  `Discussion` and link back from `Design` using clickable `decisionRefs` chips.
- **Compile active TypeScript to a `file://`-safe classic bundle with neutral monochrome chrome and four
  disciplined color scopes.** Classic scripts avoid `CORS` failures on disk snapshots while keeping outer chrome
  pure black, white, and grey.
- **Keep primary navigation viewport-fixed and reconcile every returned `commentId`, `targetId`, and `rev` in the
  next revision.** Collapsible rails from `768px` upward and narrow drawers below `768px` keep navigation
  reachable, while immutable reconciliation preserves original quotes and records `received`, `resolved`, or
  `deferred`.

## Procedure

### Phase 1 — Assemble Snapshot

Bind the session's authoritative records into one typed, revision-scoped snapshot manifest with stable
addressable targets, figure-first sheets, and verified provenance. Done when the snapshot JSON validates against
[Workbench Schema](schema.md), maps every applicable canonical page without placing decisions on `Design`, and
marks every missing or stale input explicitly.

#### 1.1 Bind caller inputs and scope

- Accept `sessionId`, `topicId`, `revId`, subject commit or timestamp, output directory (default
  `<session-or-topic>/tmp/workbench/rev-NN/`), and exact source paths from the manager. Stop and request missing
  identifiers instead of scanning unrelated trees.
- Identify active session domains (`coding`, `authoring`, `design`) and mode (`cowork` or `workflow`) to apply
  the [Page and Domain Mapping](#page-and-domain-mapping) below. For small Cowork work without Planning, project
  the Topic Contract onto `Plan` and mark planning skipped.
- Verify `Provenance` (`runtime`, `model`, `effort`, `commit`, `generatedAt`) against launcher or session
  records. Mark unconfirmed fields `unverified` or `unavailable`, and emit `goal-unrecorded` when no goal exists.

#### 1.2 Extract pages, targets, and execution status

- Populate the five canonical page kinds (`overview`, `design`, `discussion`, `plan`, `results`) per
  [Workbench Schema](schema.md), using `1–3` word noun-phrase page titles and boxed `sheetNo` plus `1–3` word
  noun-phrase `Sheet` titles. Put `decision-gate` sheets exclusively on `Discussion` (open choices first, locked
  choices second with `selectedOptionId` and `rationale`) and attach `decisionRefs` chips on `Design`.
- Register every inspectable element and page root in `revisions[].targets` with required fields (`targetId`,
  `pageId`, `artifactId`, `kind`, `label`) plus optional anchors, ontology, and relations. Reuse prior `targetId`
  values across revisions so deep links and feedback anchors survive edits or sheet renumbering.
- Bind `Results` verification rows to the frozen commit hash with strict `passed`, `failed`, `not run`, or
  `inconclusive` states, never marking discovered-but-unrun checks as `passed`. Downgrade stale checks or review
  verdicts to `stale-needs-rerun` without invalidating non-verification delivered outputs on `Results`.

### Phase 2 — Build and Verify Workbench

Emit the self-contained HTML, CSS, and TypeScript drafting workspace and prove its visual craft, asset integrity,
and interactive contracts on the delivered files. Done when the disk snapshot runs cleanly over `file://` and
static servers, `verify_workbench.py` exits with zero errors, and desktop and narrow viewports confirm fixed
navigation and target inspection.

#### 2.1 Render drafting shell, style system, and icon sprite

- Emit `Shell` chrome (`.wb-shell`, `.wb-topbar`, `.wb-rail`, `.wb-stage`, `.wb-inspector`, `.wb-feedback`) and
  drafting frames (`.wb-tb`, `.wb-sheet`, `.wb-sno`, `.wb-strip`) linked to [Style System](assets/workbench.css)
  and classic [Workbench Engine](engine/dist/workbench-engine.js), with inlined
  [Icon Sprite](assets/ui-icons-sprite.svg) and full-color `<symbol id="brand-<slug>">` marks across pages.
  Generated snapshots copy CSS and JavaScript locally (optionally adding `fonts.css`), whereas the bundled
  [Analytics Platform Example](examples/analytics-platform/README.md) links canonical `../../assets/workbench.css`
  and `../../engine/dist/workbench-engine.js` with system `Inter` and `JetBrains Mono` fallbacks.
- Embed the validated snapshot payload in `<script id="wb-snapshot-data" type="application/json">` and set root
  state attributes (`data-theme`, `data-rail-collapsed`, `data-inspector-open`, `data-feedback-open`, `data-rev`)
  as defined in [Workbench Schema](schema.md).
- Enforce all ten factors in [Workbench Craft Contract](craft-contract.md), including the brighter pure neutral
  black/white/grey surface ladder, four disciplined color scopes with perimeter `1.5px` `stroke`/`border` status
  cues (zero left-side bars), unstroked SVG typography, restrained reduced-motion-safe figure micro-motion,
  filleted `5px` quadratic orthogonal routing, and paired [Asset Licenses](assets/LICENSES.md) provenance.

#### 2.2 Verify structure, assets, and viewports

- Run `python3 <workbench-skill-dir>/scripts/verify_workbench.py <output-dir>` after the final edit to confirm
  snapshot schema validity, zero broken assets, exact `0 0 24 24` SVG symbols (`wb-ico-`/`brand-`), classic
  script syntax, unique `targetId` bindings, and immutable feedback reconciliation.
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

## Page and Domain Mapping

Each canonical page serves all three domains without inventing separate shells; see [Workbench Schema](schema.md)
for the six-field [Ontology](../ontology/SKILL.md) definitions across the System, five Pages, five Shell Chrome
units, three Drafting Framing Primitives, five Sheet Views, three Records, and two Assets.

| Page | Coding | Authoring | Design |
|---|---|---|---|
| **Overview** (`overview`) | `Title Block`, `Summary Strip`, `Sheet Index` readiness map, `r1 -> r2` delta `Diagram` | `Title Block`, `Summary Strip`, section readiness `Sheet Index`, amendment delta `Diagram` | `Title Block`, `Summary Strip`, component readiness `Sheet Index`, visual diff delta `Diagram` |
| **Design** (`design-*`) | Current architecture or operations `Diagram`, ontology table, source `Comparison`, `decisionRefs` chips | Information architecture `Diagram`, prose `Comparison`, ontology table, `decisionRefs` chips | Three-tier `Specimen Sheet`, multi-runtime variants with `Provenance`, live `Comparison`, `decisionRefs` chips |
| **Discussion** (`discussion`) | `C1 Decision Map`, open then locked architecture `Decision` sheets (`criteriaMatrix`, `affectedRefs`), `Decision Log` | `C1 Decision Map`, open then locked wording or structure `Decision` sheets, `Decision Log` | `C1 Decision Map`, open then locked visual direction `Decision` sheets, `Decision Log` |
| **Plan** (`plan`) | Acyclic milestone dependency `Diagram` with perimeter point-color status borders, keyboard delivery matrix, receipts | Coverage matrix, milestone dependency `Diagram`, planned vs. completed batch status | Component stage matrix (reference, concept, native build, in-content), dependency `Diagram` |
| **Results** (`results`) | `Summary Strip`, deliverables `Register`, coverage pipeline `Diagram`, test tiers, mirrors, Coding verdicts, open risks | `Summary Strip`, delivered docs `Register`, before/after prose `Comparison`, checks, Authoring verdicts, open risks | `Summary Strip`, delivered assets `Register`, light/dark render `Comparison`, asset checks, Design verdicts, open risks |

## References

| Name | Description |
|---|---|
| [Workbench Craft Contract](craft-contract.md) | Ten-factor drafting-sheet visual craft standard, brighter pure neutral black/white/grey surface ladder, four disciplined color scopes with perimeter `stroke`/`border` status cues, restrained figure micro-motion, unstroked SVG typography, concise title rules, and fixed-navigation geometry. |
| [Workbench Schema](schema.md) | Normalized 24-unit six-field Ontology for System, Pages (`overview`, `design`, `discussion`, `plan`, `results`), Shell Chrome, Drafting Primitives, Sheet Views, Records, and Assets, plus snapshot JSON, `Target`, and `Feedback Request` contracts. |
| [Analytics Platform Example](examples/analytics-platform/README.md) | In-skill plugin-distributable reference snapshot linking canonical `../../assets/workbench.css` and `../../engine/dist/workbench-engine.js` with system `Inter` and `JetBrains Mono` fallbacks (zero font binaries inside the plugin), whereas generated session snapshots copy CSS and JavaScript locally and optionally add `fonts.css`. |
| [Style System](assets/workbench.css) | Zero-dependency drafting-sheet stylesheet implementing the pure neutral black/white/grey surface ladder, four disciplined color scopes, depth stack, system font fallbacks, and fixed navigation geometry. |
| [Icon Sprite](assets/ui-icons-sprite.svg) | Build-validated `24x24` inline SVG symbol sprite for monochrome interface chrome (`wb-ico-*`). |
| [Asset Licenses](assets/LICENSES.md) | Provenance, upstream versions, and license records for bundled UI icons, brand marks, and optional self-hosted fonts. |
| [Workbench Engine](engine/dist/workbench-engine.js) | Precompiled `file://`-safe classic JavaScript bundle driving navigation, search, inspector, sheets, figures, registers, and feedback drafts. |
| [Workbench Verifier](scripts/verify_workbench.py) | Automated verifier checking snapshot JSON, local links, SVG sprite invariants, classic bundle safety, target uniqueness, and immutable feedback reconciliation. |
| [Cowork](../cowork/SKILL.md) | User-led session mode whose Topic Contract and worktree records Workbench projects. |
| [Workflow](../workflow/SKILL.md) | Checkpointed session mode whose stage records and receipts Workbench projects. |
| [Discussion](../discussion/SKILL.md) | Owns recording user-owned direction choices surfaced on `Discussion` pages and `Feedback` drafts. |
| [Review](../review/SKILL.md) | Supplies independent verdicts shown on the `Results` page and verifies resolved changes. |
| [Ontology](../ontology/SKILL.md) | Defines the six-field unit model used across Workbench specifications and the `Inspector` panel. |
