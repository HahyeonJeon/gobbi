---
name: workbench
description: "Workbench builds revision-scoped interactive HTML workspaces for inspecting session work and reconciling target-addressed feedback. Use it when a session's designs, plans, verification evidence, or issue ledgers need structured visual review and targeted change requests."
allowed-tools: Read, Grep, Glob, Bash, Write, Edit
skill-type: operation
---

# Workbench

Workbench transforms a session's authoritative records into a self-contained, revision-scoped HTML, CSS, and
TypeScript workspace across `coding`, `authoring`, and `design` sessions under [Cowork](../cowork/SKILL.md) or
[Workflow](../workflow/SKILL.md). Use it to inspect product designs, delivery plans, verification evidence, and
open issues, and to capture target-addressed change requests for round-trip reconciliation.

## Principles

### Organize by product, never by process

Present session work around what the user owns—goal readiness, product designs, delivery dependencies,
verification proof, and open issues—rather than session rounds, raw tool logs, or internal task numbers.

### Preserve stable target identity across revisions

Bind every inspectable diagram node, section, decision gate, task, check, specimen, and ledger row to a
deterministic `targetId` and source anchor. Feedback captured on `r1` must re-anchor onto the same artifact in
`r2` even after edits, sorting, or filtering.

### Treat visual craft as functional clarity

Use monochrome chrome, one focal selection accent, optical typography, generous figure room, and always-fixed
navigation so complex technical material scans cleanly. Cut decorative clutter such as colored card top borders,
filler ledes, subtitles, and footer boxes.

### Report evidence honestly without owning decisions

Surface launcher-verified provenance and exact execution states directly from session records, and hand user
choices, domain edits, and verdicts back to their Gobbi owners.

## Rules

- **NEVER fabricate missing goals, provenance, or passing check results.** Emit explicit `goal-unrecorded`,
  `unverified`, `unavailable`, `not run`, or `stale-needs-rerun` states so reviewers never act on invented
  evidence.
- **NEVER treat a browser click or Feedback Drawer draft as binding approval.** Route every user-owned direction
  choice through [Discussion](../discussion/SKILL.md) and every artifact edit through its owning domain workflow.
- **MUST bind caller-supplied session and topic identifiers, revision IDs, and exact source paths before
  reading.** Directory scanning without explicit paths can pull the wrong Cowork topic or miss Workflow receipts.
- **Compile active TypeScript to a `file://`-safe classic bundle with validated local assets.** Module scripts
  fail under browser `CORS` rules on disk snapshots, so load classic scripts and inline `24x24` SVG sprites.
- **Keep primary navigation viewport-fixed across every desktop and narrow viewport.** Collapsible rails from
  `768px` upward and a fixed narrow bar and drawer below `768px` keep multi-page navigation reachable on every
  laptop and mobile screen.
- **Reconcile every returned `commentId`, `targetId`, and `rev` in the next revision.** Preserve the original
  quote if a target moved and display an explicit `received`, `resolved`, or `deferred` disposition.

## Procedure

### Phase 1 — Assemble Snapshot

Bind the session's authoritative records into one typed, revision-scoped snapshot manifest with stable
addressable targets and verified provenance. Done when the snapshot JSON validates against
[Workbench Schema](schema.md), maps every applicable canonical page, and marks every missing or stale input
explicitly.

#### 1.1 Bind caller inputs and scope

- Accept `sessionId`, `topicId`, `revId`, subject commit or timestamp, output directory (default
  `<session-or-topic>/tmp/workbench/rev-NN/`), and exact source paths from the manager. Stop and request missing
  identifiers instead of scanning unrelated trees.
- Identify active session domains (`coding`, `authoring`, `design`) and mode (`cowork` or `workflow`) to apply
  the [Page and Domain Mapping](#page-and-domain-mapping) below. For small Cowork work without Planning, project
  the Topic Contract onto the Plan page and mark planning skipped.
- Verify provenance (`runtime`, `model`, `effort`, `commit`, `generatedAt`) against launcher or session records.
  Mark unconfirmed fields `unverified` or `unavailable`, and emit `goal-unrecorded` when no Original Goal exists.

#### 1.2 Extract pages, targets, and execution status

- Populate the five canonical pages (`overview`, `design`, `plan`, `verification`, `issues`) per
  [Workbench Schema](schema.md). Instantiate one Design page per product area when the session spans multiple
  products.
- Register every inspectable element and page root in `revisions[].targets` with required fields (`targetId`,
  `pageId`, `artifactId`, `kind`, `label`) plus source anchors, ontology, and relations as available. Reuse prior
  `targetId` values across revisions so deep links and feedback anchors survive regeneration.
- Bind verification entries to the frozen commit hash with strict `passed`, `failed`, `not run`, or
  `inconclusive` states, never marking discovered-but-unrun tests as `passed`. Downgrade any check or review
  verdict from an older commit to `stale-needs-rerun`.

### Phase 2 — Build and Verify Workbench

Emit the self-contained HTML, CSS, and TypeScript workspace and prove its visual craft, asset integrity, and
interactive contracts on the delivered files. Done when the disk snapshot runs cleanly over `file://` and static
servers, `verify_workbench.py` exits with zero errors, and desktop and narrow viewports confirm fixed navigation
and target inspection.

#### 2.1 Render shell, craft layer, and icon sprite

- Emit the semantic shell (`.wb-shell`, `.wb-topbar`, `.wb-rail`, `.wb-stage`, `.wb-inspector`, `.wb-feedback`)
  linked to [Workbench CSS](assets/workbench.css) (plus optional local `fonts.css`), inline
  [UI Icons Sprite](assets/ui-icons-sprite.svg) and brand `<symbol id="brand-<slug>">` marks, and the classic
  [Workbench Engine](engine/dist/workbench-engine.js) bundle. Canonical `workbench.css` stays zero-dependency on
  disk with system fallbacks when no project-local `fonts.css` is bundled.
- Embed the validated snapshot payload in `<script id="wb-snapshot-data" type="application/json">` and set root
  state attributes (`data-theme`, `data-rail-collapsed`, `data-inspector-open`, `data-feedback-open`, `data-rev`)
  as defined in [Workbench Schema](schema.md).
- Enforce all ten factors in [Workbench Craft Contract](craft-contract.md), including monochrome `oklch` chrome
  with one focal accent, zero colored card top borders, zero filler ledes or footer boxes, filleted orthogonal
  SVG routing, opt-in playback, and paired [Asset Licenses](assets/LICENSES.md) provenance.

#### 2.2 Verify structure, assets, and viewports

- Run `python3 <workbench-skill-dir>/scripts/verify_workbench.py <output-dir>` after the final edit to confirm
  snapshot schema validity, zero broken assets, exact `0 0 24 24` SVG symbols (`wb-ico-`/`brand-`), classic
  script syntax, unique `targetId` bindings, and immutable feedback reconciliation.
- Confirm keyboard reachability, `Cmd+K` search, docked `Inspector Drawer` inspection, `Feedback Drawer`
  reload-safe draft storage and selectable export fallback, and light/dark/system theme switching.
- Verify viewport-fixed navigation at desktop (`>= 768px`, collapsible rail plus `48px` Utility Bar) and narrow
  (`< 768px`, fixed bar and drawer) breakpoints, and fix every failure at its root before returning the snapshot
  path.

### Phase 3 — Reconcile Feedback

Ingest returned target-addressed feedback, route each item to its Gobbi owner, and record its disposition in the
next revision. Done when every returned `commentId` is anchored, routed to its owner, and rendered with a
verified disposition in `rev-N+1`.

#### 3.1 Parse and re-anchor feedback payloads

- Parse each returned `Feedback Drawer` payload (`commentId`, `sessionId`, `topicId`, `rev`, `artifactId`,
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
for the six-field [Ontology](../ontology/SKILL.md) definitions of the System, five Pages, and fifteen Components.

| Page | Coding | Authoring | Design |
|---|---|---|---|
| **Overview** (`overview`) | Pinned Goal, system readiness, changed modules, open architecture gates | Pinned Goal, document completeness, amended sections, open wording gates | Pinned Goal, component readiness, visual diffs, open style or concept gates |
| **Design** (`design-*`) | Six-field Ontology and commonality tables, before-vs-target module maps, architecture SVG, Decision Gates | Information architecture tree, page and component definitions, tone specimens, candidate caption Gates | Three-tier Asset Specimen Grid (atomic units, composition tree, in-content), multi-runtime variants with provenance, code-to-parameter parity |
| **Plan** (`plan`) | Goal milestones, task dependency graph, task implementation specs, and execution receipts | Coverage matrix (pages by sections, status, commit, and queued batches) | Component delivery matrix (reference, concept, native build, in-content) |
| **Verification** (`verification`) | Multi-tier tests, test-to-source mirrors, paired benchmarks, Coding Review verdicts | Before-and-after prose diffs, link and skill checks, Authoring Review verdicts | Wide/narrow and light/dark render proofs, zero-missing-asset and sprite checks, Design Review verdicts |
| **Issues** (`issues`) | Code-verified defects, domain coupling, and blockers vs. deferred backlog (`file:line`) | Documentation drift, broken cross-references, missing sections, open wording amendments | Concept-vs-native-build harvested gaps (`Missing Capability`, `Design`, `Implementation`) |

## References

| Name | Description |
|---|---|
| [Workbench Craft Contract](craft-contract.md) | Ten-factor visual craft tokens, typography, stroke grammar, motion, SVG rules, icon sprite provenance, and fixed-navigation contracts. |
| [Workbench Schema](schema.md) | Six-field Ontology for System, five Pages, and fifteen Components, plus DOM hooks, embedded JSON schema, Addressable Target, and Feedback Drawer contracts. |
| [Workbench CSS](assets/workbench.css) | Zero-dependency Design System stylesheet implementing `oklch` monochrome chrome, semantic status hooks, depth stack, system font fallbacks (paired with optional local `fonts.css`), and fixed navigation geometry. |
| [UI Icons Sprite](assets/ui-icons-sprite.svg) | Build-validated `24x24` inline SVG symbol sprite for workbench interface chrome (`wb-ico-*`). |
| [Asset Licenses](assets/LICENSES.md) | Provenance, upstream versions, and license records for bundled UI icons, brand marks, and optional self-hosted fonts. |
| [Workbench Engine](engine/dist/workbench-engine.js) | Precompiled `file://`-safe classic JavaScript bundle driving navigation, search, inspector, figures, tables, and feedback drafts. |
| [Workbench Verifier](scripts/verify_workbench.py) | Automated verifier checking snapshot JSON, local links, SVG sprite invariants, classic bundle safety, and target uniqueness. |
| [Cowork](../cowork/SKILL.md) | User-led session mode whose Topic Contract and worktree records Workbench projects. |
| [Workflow](../workflow/SKILL.md) | Checkpointed session mode whose stage records and receipts Workbench projects. |
| [Discussion](../discussion/SKILL.md) | Owns recording user-owned direction choices surfaced by Decision Gate Cards and Feedback Drawer requests. |
| [Review](../review/SKILL.md) | Supplies independent verdicts shown on the Verification Page and verifies resolved changes. |
| [Ontology](../ontology/SKILL.md) | Defines the six-field unit model used across Workbench specifications and the Inspector Drawer. |
