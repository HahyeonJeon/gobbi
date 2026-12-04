# Workbench Schema and Ontology Contract

This contract is the single owner of the six-field [Ontology](../ontology/SKILL.md) definitions for the Workbench
system, its six canonical pages (`overview`, `topic`, `design`, `discussion`, `plan`, `results`), five shell
chrome units, three drafting framing primitives, six sheet views (including `Codebase Structure`), three records,
and two assets, together with the embedded snapshot JSON schema (`schemaVersion: "5.0.0"`), `Target` contract,
`AgentAttribution`, and `Feedback Request` round-trip payload. Presentation geometry and CSS hook selectors live
in [Workbench Craft Contract](craft-contract.md).

## 1. System-Level Ontology (1 System)

### `Workbench`

| Field | Specification |
|---|---|
| **Definition** | A Gobbi operation skill that compiles session records into a revision-scoped HTML drafting workspace for structured visual review. |
| **Responsibility** | Assemble caller-supplied session sources into a verified snapshot with stable target identities, enforce drafting-sheet craft rules, and reconcile returned feedback across revisions. |
| **Boundary** | Includes snapshot assembly, HTML/CSS/TypeScript rendering, icon sprite validation, target addressing, feedback formatting, and revision reconciliation. Hides internal bundle compilation and browser draft persistence. Leaves user direction choices to `discussion`, domain edits to `coding`/`authoring`/`design`, independent verdicts to `review`, and session lifecycle or commit authority to `cowork`/`workflow`. |
| **Relations** | `Cowork invokes Workbench`; `Workflow invokes Workbench`; `Workbench projects Coding, Authoring, Design records`; `Workbench hands user choices to Discussion`; `Workbench displays verdicts from Review`; `Workbench conforms to Ontology, Principles, Gobbi Skill`; `Workbench composes Shell`; `Workbench ships Style System, Icon Sprite`. |
| **Dependencies** | Caller-supplied `sessionId`, `topicId`, `revId`, and exact source paths (missing paths risk reading the wrong topic); precompiled classic script bundle and local sprite (module scripts fail under `file://` `CORS`); authoritative session records and check receipts (missing or stale inputs require explicit `unavailable`, `not run`, or `stale-needs-rerun` states). |
| **Properties** | `skillType="operation"`, `deliveryMode="disk-snapshot"`, `supportedDomains=["coding","authoring","design"]`, `supportedRuntimes=["claude","codex","antigravity","cursor","grok"]`. |

## 2. Page-Level Ontology (6 Canonical Pages)

Every Workbench composes only the pages backed by actual session evidence across six canonical page kinds
(`overview`, `topic`, `design`, `discussion`, `plan`, `results`—all optional except an entry page):

| Page | Definition | Responsibility | Boundary | Directed Relations | Dependencies and Failure Mode | Properties |
|---|---|---|---|---|---|---|
| **`Overview`** | The entry page indexing a snapshot's topics or sheets by readiness status from the recorded session goal. | Orient the reviewer to the pinned goal, `Changes since r1`, `Index` (`Topics` or `Pages`), and jump links into active pages without decorative brand icons. | Includes `Title Block`, `Summary Strip`, `Index`, and delta summary. Leaves bounded Cowork topics to `Topic`, product specs to `Design`, decision debates to `Discussion`, tasks to `Plan`, and outcomes to `Results`. | `Shell hosts Overview`; `Overview contains Title Block, Summary Strip, Sheet`; `Overview links to Topic, Design, Discussion, Plan, Results`. | Recorded goal and revision summary; missing goal renders `goal-unrecorded` rather than inventing one. | `pageId="overview"`, `kind="overview"`, `pageCode="Index"`, `status="Current"`, `deltaSinceRev="r1"` |
| **`Topic`** | A topic page scoping one bounded Cowork request's goal, design notes, decisions, tasks, or results when a session spans multiple topics. | Present one Cowork topic coherently without forcing heavy Workflow ceremony or inventing empty sibling pages. | Includes topic-scoped figures, codebase structure, comparisons, local tasks, or checks backed by real topic evidence. Leaves cross-topic indexing to `Overview` and multi-area product specs to `Design`. | `Shell hosts Topic`; `Overview links to Topic`; `Topic contains Title Block, Sheet`; `Topic presents Diagram, Codebase Structure, Comparison, Specimen Sheet, Register`. | Caller-supplied topic sources; missing topic receipts render explicit `unavailable` or `not run` states. | `pageId="topic-retry"`, `kind="topic"`, `pageCode="T1"`, `topicTitle="Checkout Retry"`, `status="Current"` |
| **`Design`** | A specification page detailing one product area's current architecture, codebase structure, behavior, or visual system through interactive technical figures. | Present one product area's current architecture, packages/classes/methods via `Codebase Structure`, flows, visual specimens, opt-in ontology tables, or source comparisons. | Holds only the current design; never embeds `decision-gate` sections or option debates. Attaches lightweight clickable `decisionRefs` chips (`C2 ○`, `C3 ✓`) linking straight to `Discussion`. Ontology tables are opt-in (used only when reviewing ontology definitions). Leaves tasks to `Plan` and outcomes to `Results`. | `Shell hosts Design`; `Navigation indexes Design by productArea`; `Design contains Title Block, Sheet`; `Design presents Diagram, Codebase Structure, Comparison, Specimen Sheet, Register`; `Design links to Discussion`. | Domain source records and local visual assets; missing assets render an explicit `asset-unavailable` frame citing concise relative `sourcePath`. | `pageId="design-platform"`, `kind="design"`, `pageCode="D1"`, `productArea="Platform"`, `domains=["coding"]` |
| **`Discussion`** | A decision page documenting session debates, compared options, trade-off rationales, or participant stances for open or locked choices. | Own every `Decision` gate (`C2..Cn`), optional `Decision Map`, and optional `Decision Log` (omitted on small sessions), expanding open choices first and rendering decided choices compactly. | Includes expanded open `Decision` sheets and compact locked `Decision` sheets (`selectedOptionId`, `rationale`, `decisionSource`, `affectedRefs`, collapsed options, optional `Revisit if` only when recorded). Leaves binding decision recording to `gobbi:discussion`, single non-binding note to `Feedback`, and current specs to `Design`. | `Shell hosts Discussion`; `Discussion contains Title Block, Summary Strip, Sheet`; `Discussion presents Diagram, Decision, Register`; `Discussion links to Design, Plan`; `Discussion hands choices to Gobbi Discussion`. | Recorded options, stances, and dispositions; missing options render `gate-incomplete` and browser comments remain draft feedback only. | `pageId="discussion"`, `kind="discussion"`, `pageCode="C"`, `openCount=1`, `lockedCount=1` |
| **`Plan`** | A task-centric delivery page ordering tasks by dependency wave from recorded execution receipts. | Lead with live progress plus active or blocked tasks first in a pure topological `dependsOn` task graph using pure-ink active focus, emerald done, crimson blocked, and 4-state opacity hierarchy. | Includes pure topological `Tasks` graph (zero outer milestone wrapper boxes, optional `milestones`, zero status/domain chips or service icons on task nodes) and synchronized delivery matrix. Maps stored `queued` tasks to `○ Planned` neutral. Leaves outcomes to `Results`. | `Shell hosts Plan`; `Plan contains Title Block, Sheet`; `Plan presents Diagram, Comparison`; `Plan links to Design, Discussion, Results`. | Acyclic task dependencies or Topic Contract plus execution receipts; stale receipts surface an explicit `as-of` commit notice. | `pageId="plan"`, `kind="plan"`, `pageCode="P"`, `planningMode="planned"`, `completedTasks=5`, `totalTasks=7` |
| **`Results`** | An outcome page reporting delivered artifacts, executed checks, benchmark metrics, reviews, or concise open risks for one frozen revision. | Summarize what shipped and whether the frozen revision satisfies its goal through deliverables, commit history or coverage pipelines, `Checks`, `Reviews` (latest verdicts plus historical `reviews` table), mirrors, and `Open Risks`. | Includes `Summary Strip`, deliverables (`outputs`), `Checks` (`verification`), mirrors (`coverage`), `Reviews` (`review-verdicts` and historical `reviews` register), and `Open Risks` (`risks`). Stale commit checks downgrade only `verification` and current `review-verdicts`—never historical `reviews`, `coverage`, or delivered `outputs`. | `Shell hosts Results`; `Results contains Title Block, Summary Strip, Sheet`; `Results presents Diagram, Comparison, Register`; `Results displays Review verdicts`; `Results links to Topic, Design, Discussion, Plan`. | Frozen commit hash, delivered artifact receipts, check outputs, and review reports; commit mismatch downgrades `verification` checks or current verdicts to `stale-needs-rerun`. | `pageId="results"`, `kind="results"`, `pageCode="R"`, `subjectCommit="9f3c21a"`, `passed=42`, `notRun=1` |

## 3. Shell Chrome Ontology (5 Units)

| Unit | Definition | Responsibility | Boundary | Directed Relations | Dependencies and Failure Mode | Properties |
|---|---|---|---|---|---|---|
| **`Shell`** | The persistent viewport container framing fixed chrome around active drafting sheets for one snapshot. | Coordinate layout regions for chrome, stage, and drawers, manage hash routing, keyboard focus, and missing-target recovery. | Includes root state coordination and deep-link routing (`#rev=<revId>&page=<pageId>&target=<targetId>`). Leaves page content to canonical Pages. | `Workbench composes Shell`; `Shell hosts Navigation, Top Bar, Inspector, Feedback`; `Shell hosts Overview, Topic, Design, Discussion, Plan, Results`. | Embedded snapshot JSON and classic engine bundle; missing payload renders a static diagnostic notice. | `activeRev="r2"`, `theme="light\|dark"`, `railCollapsed=false`, `inspectorOpen=false`, `feedbackOpen=false` |
| **`Navigation`** | A viewport-locked primary menu organizing canonical pages by product area via live scroll-spy tracking. | Keep multi-page switching permanently reachable across desktop and narrow viewports from one single-source page registry without desktop table-of-contents clutter or target-count footers. | Includes page links, product groups, sheet scroll-spy indicator, collapse toggle, and attention counts. Leaves global search and theme switches to `Top Bar`. | `Shell hosts Navigation`; `Navigation routes to Overview, Topic, Design, Discussion, Plan, Results`; `Navigation uses Icon Sprite`. | Snapshot `pages[]` registry; empty page registry fails Phase 2 verification. | `activePageId="overview"`, `activeSectionId="sec-01"`, `collapsed=false`, `attentionCount=1` |
| **`Top Bar`** | A fixed top monochrome strip housing global revision, search, theme, or feedback controls above the stage. | Expose active revision switching, breadcrumb context, quiet provenance summary with official runtime mark, `Cmd+K` search trigger, theme preference, and feedback drawer toggle. | Includes global controls and search modal trigger. Leaves page metadata to `Title Block` and table filters to `Register`. | `Shell hosts Top Bar`; `Top Bar displays Provenance`; `Top Bar toggles Navigation, Feedback`; `Top Bar switches Revision`. | Active revision metadata and theme storage; defaults to system theme if `localStorage` is unavailable. | `activeRev="r2"`, `themePreference="light\|dark\|system"`, `draftCount=1`, `searchOpen=false` |
| **`Inspector`** | A right-docked detail panel exposing one selected target's specification beside the active stage. | Display the selected target's six-field Ontology, `AgentAttribution` with runtime mark, concise relative `sourcePath`, inputs/outputs, guards, directed relations, and feedback handoff without obscuring diagrams. | Includes target specification view and "Request Change" trigger. Leaves draft storage and export to `Feedback`. | `Shell hosts Inspector`; `Sheet View selects Target`; `Inspector displays Target`; `Inspector opens Feedback`. | Snapshot `targets` map; unknown hash target renders an explicit `target-not-found` recovery banner. | `selectedTargetId="billing-retry-guard"`, `missingTargetId=null`, `open=true` |
| **`Feedback`** | A right-docked annotation panel capturing reload-safe target-addressed change requests for return to the manager. | Persist unsent drafts per session/topic/revision, carry the single non-binding note, export Markdown and JSON payloads, and show reconciled dispositions. | Includes draft composer (with plain labels `Report a difference` and `Endorse option`), clipboard or `<textarea>` export fallback, and reconciled disposition tab. Never writes files to disk or approves user decisions directly. | `Shell hosts Feedback`; `Inspector opens Feedback`; `Decision opens Feedback`; `Specimen Sheet opens Feedback`; `Feedback exports Feedback Request`. | Snapshot `sessionId`, `topicId`, `activeRev`, and `targets`; falls back to in-memory drafts when `localStorage` is blocked. | `activeTab="drafts\|dispositions"`, `storageKey="gobbi-wb:<sessionId>:<topicId>:<revId>"`, `draftStates=["draft","copied"]` |

## 4. Drafting Framing Primitives Ontology (3 Units)

| Unit | Definition | Responsibility | Boundary | Directed Relations | Dependencies and Failure Mode | Properties |
|---|---|---|---|---|---|---|
| **`Title Block`** | The ruled architectural header grid opening each page with canonical revision metadata. | Identify the active page's concise noun title, page code, readiness status, date, frozen commit, and revision in one consistent header block. | Includes structured metadata cells (`TITLE`, `PAGE`, `STATUS`, `DATE`, `COMMIT`, `REV`). Leaves sheet bodies to `Sheet` and numeric rollups to `Summary Strip`. | `Page contains Title Block`; `Title Block reads Revision, Page, Provenance`. | Revision commit/date and page title/code; missing provenance values render quiet `unavailable` or `unverified` tokens. | `title="Platform"`, `pageCode="D1"`, `status="Current"`, `date="2026-12-03"`, `commit="9f3c21a"`, `rev="r2"` |
| **`Sheet`** | A framed architectural paper container holding one numbered drafting section on the recessed stage ground. | Group one inspectable subject under a boxed monospace sheet code, single concise noun title (with zero redundant inner Figure/Register titles), optional `decisionRefs` chips, and optional one-sentence caption. | Includes sheet number, title bar, `decisionRefs` jump chips, primary Sheet View body, legend, and optional caption. Leaves page metadata to `Title Block` and deep detail to `Inspector`. | `Page contains Sheet`; `Sheet presents Diagram, Codebase Structure, Decision, Comparison, Specimen Sheet, Register`; `Sheet binds Target`; `Sheet links to Discussion`. | Section record (`id`, `title`, `kind`) and optional `sheetNo`; missing view payload renders a labeled empty diagnostic frame. | `id="sec-arch"`, `sheetNo="S1"`, `title="Architecture"`, `caption="Layered service boundaries."`, `targetId="billing-retry-guard"` |
| **`Summary Strip`** | A ruled monochrome horizontal cluster bar displaying grouped quantitative counts without tinted card fills. | Surface three to four high-signal count clusters (with optional pinpoint glyphs or register filter links) directly beneath a `Title Block`. | Includes grouped monochrome count cells and optional click-to-filter links into a `Register`. Leaves tabular detail rows to `Register`. | `Page contains Summary Strip`; `Summary Strip filters Register`; `Summary Strip links to Target`. | Verified counts derived from the active revision; counts must match underlying `Register` rows with zero contradiction. | `clusterCount=4`, `interactiveFilter=true`, `clusters=[{label, items}]` |

## 5. Sheet Views Ontology (6 Units)

| Unit | Definition | Responsibility | Boundary | Directed Relations | Dependencies and Failure Mode | Properties |
|---|---|---|---|---|---|---|
| **`Diagram`** | A full-width orthogonal SVG drawing rendering architecture, causal flows, task graphs, pipelines, or decision maps via opt-in step playback. | Render overlap-free tall orthogonal figures with subtle layered SVG elevation, sharp corners, semantic-only dashed strokes, unstroked typography, dedicated routing lanes, restrained micro-motion, and opt-in playback. | Includes SVG drawing, pan/zoom/fit controls, inline legend, scenario tabs, and step transport. Leaves selected node details to `Inspector` and code hierarchies to `Codebase Structure`. | `Sheet presents Diagram`; `Diagram binds Target`; `Diagram uses Icon Sprite`; `Diagram selects Target`. | Valid diagram geometry, finite coordinates, container labels `<= 24` chars when `badge` is set, and acyclic task edges; malformed geometry or cycles fail verification. | `chartKind="pipeline\|stacked-bars\|rate-scope\|decision-map"`, `playback="opt-in"`, `scenarioCount=2` |
| **`Codebase Structure`** | A hierarchical architectural browser organizing source packages, public classes or interfaces, method signatures, visibility, or cross-module dependencies directly from codebase anchors. | Expose packages and modules down to public classes, interfaces, and methods with signatures, visibility, concise `file:line` anchors, and cross-module dependency traces for Coding `Design` pages. | Includes `modules[]`, `symbols[]`, `methods[]`, dependency traces, and target bindings for `codebase-structure` sections. Leaves high-level service topologies to `Diagram`, line-by-line diffs to `Comparison`, and six-field definitions to `Inspector` or opt-in `ontology-table`. | `Design contains Codebase Structure`; `Sheet presents Codebase Structure`; `Codebase Structure binds Target`; `Codebase Structure selects Target`. | Structured `CodebaseStructureSpec` with valid `modules[]`, `symbols[]`, and relative `anchor` paths; missing modules render an explicit empty diagnostic frame. | `sectionKind="codebase-structure"`, `hierarchy=["module","symbol","method"]`, `visibility=["public","protected"]`, `anchorFormat="file:line"` |
| **`Decision`** | A visual comparison sheet weighing candidate options for one user-owned choice against its recorded disposition. | Expand open choices in full and summarize decided (`locked`) choices compactly—leading with choice, reason, source, and affected links while collapsing compared options in `<details>` or `Inspector` and showing `Revisit if` only when recorded. | Hosted exclusively on `Discussion` pages (prohibited on `Design`). Includes `selectedOptionId`, `rationale`, `decisionSource`, `criteriaMatrix`, optional `reversalEvidence` (`Revisit if`), `affectedRefs`, options, and stances. Leaves authoritative decision recording to `gobbi:discussion` and the single non-binding note to `Feedback`. | `Discussion contains Decision`; `Sheet presents Decision`; `Decision binds Target`; `Decision links to Design, Plan`; `Decision opens Feedback`. | Candidate option list and disposition state; missing options render `gate-incomplete`, and browser clicks never lock a choice. | `disposition="open\|locked\|overturned"`, `selectedOptionId="opt-strict"`, `decisionSource="discussion-01"`, `optionCount=2` |
| **`Comparison`** | A balanced split view aligning a live render, baseline, or prose diff beside its paired source representation. | Present equal-width inspection across live parameter renders, before-and-after baselines, or prose diffs paired with WCAG `AA` editorial color syntax-highlighted source code. | Includes preview or diff pane, optional live parameter controls, and syntax-highlighted code pane. Leaves source edits to owning domain workflows. | `Sheet presents Comparison`; `Comparison binds Target`; `Comparison selects Target`. | Paired render/diff inputs and source snippet; missing source renders an explicit `source-unavailable` frame. | `mode="live-param\|before-after\|prose-diff"`, `language="typescript"`, `previewKind="svg-card"` |
| **`Specimen Sheet`** | A tiered visual gallery displaying atomic units, composed components, or runtime variants on switchable neutral grounds. | Showcase three-tier visual hierarchies and multi-runtime variants with provenance and official runtime marks on `light`, `dark`, or `checker` grounds plus `Report a difference` handoff. | Includes tier rows, ground switcher, runtime variant tiles, and feedback trigger. Leaves recorded risk tracking to session records displayed on `Results`. | `Sheet presents Specimen Sheet`; `Specimen Sheet displays Provenance`; `Specimen Sheet binds Target`; `Specimen Sheet opens Feedback`. | Local visual asset paths or inline SVG specimens; missing image renders `asset-unavailable` and fails asset verification. | `tiers=["atomic","composition","in-content"]`, `grounds=["light","dark","checker"]`, `supports25D=false` |
| **`Register`** | A client-side filterable architectural table indexing check, decision, review, risk, deliverable, or coverage records via pinpoint status glyphs. | Own client-side facet filtering, instant text search, column sorting, tabular counts, plain muted inline metrics, severity meters, and row selection across ledger records. | Includes filter bar, sortable columns, severity meters, and row selection hooks for `ledger` sections (`verification`, `decisions`, `reviews`, `risks`, `outputs`, `coverage`, plus legacy read alias `issues`). Only `verification` auto-downgrades on commit mismatch; `reviews` and `coverage` do not. Leaves `Tasks` matrices to `task-graph`, opt-in ontology tables to `ontology-table`, current verdicts to `review-verdicts`, and mirror/diff views to `parity`. | `Sheet presents Register`; `Summary Strip filters Register`; `Register binds Target`; `Register selects Target`. | Typed row records for the selected variant; `verification` rows must never render unrun checks with ok status. | `variant="verification\|decisions\|reviews\|risks\|outputs\|coverage"`, `filterMode="client-side"`, `sortable=true` |

## 6. Records and Assets Ontology (3 Records, 2 Assets)

| Category | Unit | Definition | Responsibility | Boundary | Directed Relations | Dependencies and Failure Mode | Properties |
|---|---|---|---|---|---|---|---|
| **Record** | **`Target`** | A stable revision-scoped identity record binding one inspectable element to its source anchor. | Guarantee deterministic kebab-case `targetId` stability across edits, sheet renumbering, sorting, or filtering, supplying optional ontology, `AgentAttribution`, and quote fallback. | Includes required identity keys plus optional concise relative `sourcePath`, ontology, relation, IO, `agent`, and status metadata. Leaves user comment text to `Feedback Request`. | `Target identifies Page, Sheet, Sheet View element`; `Inspector displays Target`; `Feedback Request addresses Target`. | Deterministic ID assignment across revisions; moved lines preserve `targetId` and flag `source-moved`. | `targetId="billing-retry-guard"`, `pageId="design-billing"`, `artifactId="src/billing/retry.ts"`, `kind="node"`, `label="Idempotent Retry Guard"` |
| **Record** | **`Provenance`** | An attribution record stating whether runtime, model, effort, or commit metadata came from launcher attestation. | Distinguish launcher-verified attribution and structured `AgentAttribution` (`type`, `model`, `effort`) from unverified or absent metadata so snapshots never fabricate authorship. | Includes revision `ProvenanceInfo` and per-unit `AgentAttribution` (`type`, `runtime`, `model`, `effort`, `source`, `verified`). Leaves upstream log collection to Phase 1 assembly. | `Top Bar displays Provenance`; `Title Block reads Provenance`; `Specimen Sheet displays Provenance`; `Inspector displays Provenance`. | Launcher or session attribution fields; absent values emit quiet muted `unverified` or `unavailable` text. | `runtime="codex"`, `model="verified-model"`, `effort="high"`, `commit="9f3c21a"`, `verified=true` |
| **Record** | **`Feedback Request`** | A structured target-addressed change payload exported from browser drafts for manager ingestion across revisions. | Carry immutable origin metadata (`commentId`, `rev`, `artifactId`, `targetId`, `intent`, `quote`, `requestText`) through export and cross-revision reconciliation. | Includes standalone exported draft fields and snapshot `feedbackDispositions[]` outcome fields. Leaves risk logging or design changes to the manager and domain workflows. | `Feedback exports Feedback Request`; `Feedback Request addresses Target`; `Manager reconciles Feedback Request into Revision`. | Valid `sessionId`, `topicId`, `rev`, and `targetId`; removed targets require `reAnchorNeeded=true` with preserved `quote`. | `commentId="cmt-001"`, `rev="r1"`, `intent="change"`, `disposition="resolved"`, `resolvedInRev="r2"` |
| **Asset** | **`Style System`** | The shared monochrome drafting stylesheet governing visual tokens across every Workbench snapshot. | Own the brighter near-white Figure ladder, subtle layered CSS `drop-shadow` SVG elevation, sharp rectangular corners, semantic-only dashed strokes, zero-orange pure-ink + green/red 4-state opacity hierarchy, unstroked SVG typography, restrained figure micro-motion, and reduced-motion styles. | Includes `assets/workbench.css` custom properties and layout classes. Leaves bundled font binaries out of the plugin so system fallbacks work offline. | `Workbench ships Style System`; `Style System styles Shell, Title Block, Sheet, Summary Strip, Sheet Views`. | Linked `workbench.css` (and optional snapshot-local `fonts.css`); missing optional fonts fall back cleanly to system sans and mono stacks. | `themeModes=["light","dark"]`, `chromePalette="bright-neutral-monochrome"`, `colorScopes=["semantic-icons","code-syntax","pure-ink-and-green-red-glyphs","perimeter-status-cues"]`, `fontMode="system-fallback\|optional-local"` |
| **Asset** | **`Icon Sprite`** | The build-validated 38-symbol inline SVG registry supplying monochrome interface glyphs, official agent runtime marks, or optional service brand marks. | Deliver `file://`-safe `24x24` `<symbol>` definitions with strict `wb-ico-`, `wb-rt-`, and `brand-` prefixes and paired upstream license provenance. | Includes 38-symbol `assets/ui-icons-sprite.svg` (`34` `wb-ico-*` UI icons plus `4` official runtime marks: `wb-rt-claude`, `wb-rt-antigravity`, `wb-rt-codex`, `wb-rt-grok`), optional semantic service brand symbols, and `assets/LICENSES.md`. Rejects nested symbols and non-`24x24` viewBoxes. | `Workbench ships Icon Sprite`; `Navigation uses Icon Sprite`; `Top Bar uses Icon Sprite`; `Diagram uses Icon Sprite`; `Specimen Sheet uses Icon Sprite`. | Valid inline `<symbol>` geometry and `LICENSES.md`; verifier fails build on nested symbols or invalid prefixes. | `symbolCount=38`, `uiPrefix="wb-ico-"`, `runtimePrefix="wb-rt-"`, `brandPrefix="brand-"`, `symbolBox="0 0 24 24"`, `nestedSymbols=false` |

## 7. Embedded Snapshot JSON Contract

Every Workbench HTML document embeds its complete revision payload inside one script element. The v5 schema
supports six canonical page kinds (`overview`, `topic`, `design`, `discussion`, `plan`, `results`), twelve
backward-compatible `PageSection` kinds (adding `"codebase-structure"` with `CodebaseStructureSpec`), structured
`AgentAttribution`, semantic-only `dashed` flags on figures, optional `milestones` on `Plan` task graphs,
compact decided gates on `Discussion`, and historical `variant: "reviews"` on `Results`.

```html
<script id="wb-snapshot-data" type="application/json">
{
  "schemaVersion": "5.0.0",
  "sessionId": "2026-12-03-billing-refactor",
  "topicId": "topic-checkout-retry",
  "projectTitle": "Checkout Retry",
  "activeRev": "r2",
  "revisions": [
    {
      "revId": "r1",
      "label": "Initial retry guard draft",
      "commit": "4a1e09c",
      "generatedAt": "2026-12-03T04:30:00Z",
      "provenance": {
        "runtime": "codex",
        "model": "verified-model",
        "effort": "high",
        "commit": "4a1e09c",
        "rev": "r1",
        "verified": true
      },
      "summary": {
        "pinnedGoal": "Guarantee idempotent payment retries without duplicate charges.",
        "goalStatus": "recorded",
        "verificationTotals": {
          "executed": 38,
          "passed": 37,
          "failed": 1,
          "notRun": 1,
          "inconclusive": 0
        }
      },
      "pages": [
        {
          "pageId": "overview",
          "kind": "overview",
          "pageCode": "Index",
          "status": "Draft",
          "title": "Overview",
          "sections": [
            {
              "id": "sec-r1-index",
              "sheetNo": "01",
              "title": "Index",
              "kind": "overview-summary",
              "targetId": "overview",
              "caption": "Initial retry guard draft with one failing concurrency check."
            }
          ]
        },
        {
          "pageId": "design-billing",
          "kind": "design",
          "pageCode": "D1",
          "status": "Draft",
          "title": "Billing",
          "productArea": "Billing",
          "sections": [
            {
              "id": "sec-r1-arch",
              "sheetNo": "S1",
              "title": "Retry Flow",
              "kind": "prose",
              "targetId": "billing-retry-guard",
              "blocks": [
                {
                  "blockId": "blk-r1-retry",
                  "targetId": "billing-retry-guard",
                  "heading": "Initial Handler",
                  "body": "Initial retry handler without strict lock acquisition.",
                  "sourcePath": "src/billing/retry.ts",
                  "sourceLine": 35
                }
              ]
            }
          ]
        },
        {
          "pageId": "discussion",
          "kind": "discussion",
          "pageCode": "C",
          "status": "Draft",
          "title": "Discussion",
          "sections": []
        },
        {
          "pageId": "plan",
          "kind": "plan",
          "pageCode": "P",
          "status": "Draft",
          "title": "Plan",
          "sections": []
        },
        {
          "pageId": "results",
          "kind": "results",
          "pageCode": "R",
          "status": "Draft",
          "title": "Results",
          "sections": [
            {
              "id": "sec-r1-checks",
              "sheetNo": "R1",
              "title": "Checks",
              "kind": "ledger",
              "targetId": "results",
              "ledger": {
                "ledgerId": "ledger-r1-checks",
                "title": "Checks",
                "variant": "verification",
                "subjectCommit": "4a1e09c",
                "rows": [
                  {
                    "rowId": "chk-retry-unit",
                    "targetId": "chk-retry-unit",
                    "title": "Unit and Concurrency Suite",
                    "category": "unit",
                    "status": "failed",
                    "commit": "4a1e09c",
                    "counts": { "executed": 38, "passed": 37, "failed": 1, "notRun": 0, "inconclusive": 0 }
                  },
                  {
                    "rowId": "chk-retry-soak",
                    "targetId": "chk-retry-soak",
                    "title": "Staging Soak Suite",
                    "category": "staging",
                    "status": "not run",
                    "commit": "4a1e09c",
                    "counts": { "executed": 0, "passed": 0, "failed": 0, "notRun": 1, "inconclusive": 0 }
                  }
                ]
              }
            }
          ]
        }
      ],
      "targets": {
        "overview": {
          "targetId": "overview",
          "pageId": "overview",
          "artifactId": "page:overview",
          "kind": "page",
          "label": "Overview"
        },
        "design-billing": {
          "targetId": "design-billing",
          "pageId": "design-billing",
          "artifactId": "page:design-billing",
          "kind": "page",
          "label": "Billing"
        },
        "discussion": {
          "targetId": "discussion",
          "pageId": "discussion",
          "artifactId": "page:discussion",
          "kind": "page",
          "label": "Discussion"
        },
        "plan": {
          "targetId": "plan",
          "pageId": "plan",
          "artifactId": "page:plan",
          "kind": "page",
          "label": "Plan"
        },
        "results": {
          "targetId": "results",
          "pageId": "results",
          "artifactId": "page:results",
          "kind": "page",
          "label": "Results"
        },
        "billing-retry-guard": {
          "targetId": "billing-retry-guard",
          "pageId": "design-billing",
          "artifactId": "src/billing/retry.ts",
          "kind": "node",
          "label": "Idempotent Retry Guard",
          "sourcePath": "src/billing/retry.ts",
          "sourceLine": 35,
          "quote": "retryWithoutLock(request.key)",
          "status": "failed"
        },
        "chk-retry-unit": {
          "targetId": "chk-retry-unit",
          "pageId": "results",
          "artifactId": "tests/billing/retry.test.ts",
          "kind": "check",
          "label": "Unit and Concurrency Suite",
          "status": "failed"
        },
        "chk-retry-soak": {
          "targetId": "chk-retry-soak",
          "pageId": "results",
          "artifactId": "tests/billing/soak.test.ts",
          "kind": "check",
          "label": "Staging Soak Suite",
          "status": "not run"
        }
      },
      "feedbackDispositions": []
    },
    {
      "revId": "r2",
      "label": "Retry guard verified",
      "commit": "9f3c21a",
      "generatedAt": "2026-12-03T06:00:00Z",
      "provenance": {
        "runtime": "codex",
        "model": "verified-model",
        "effort": "high",
        "commit": "9f3c21a",
        "rev": "r2",
        "verified": true
      },
      "summary": {
        "pinnedGoal": "Guarantee idempotent payment retries without duplicate charges.",
        "goalStatus": "recorded",
        "deltaSinceRev": "r1",
        "verificationTotals": {
          "executed": 42,
          "passed": 42,
          "failed": 0,
          "notRun": 1,
          "inconclusive": 0
        },
        "delta": [
          {
            "id": "delta-lock",
            "targetId": "billing-retry-guard",
            "pageId": "design-billing",
            "kind": "resolved",
            "title": "Added strict idempotency lock",
            "detail": "Replaced lock-free retry path with bounded lock acquisition."
          }
        ],
        "readiness": [
          {
            "id": "ready-billing",
            "label": "Billing",
            "domain": "coding",
            "readyCount": 1,
            "totalCount": 1,
            "status": "ok",
            "pageId": "design-billing",
            "targetId": "billing-retry-guard"
          }
        ]
      },
      "pages": [
        {
          "pageId": "overview",
          "kind": "overview",
          "pageCode": "Index",
          "status": "Current",
          "title": "Overview",
          "attentionCount": 1,
          "summaryStrip": [
            {
              "id": "cl-checks",
              "label": "Checks",
              "items": [
                { "label": "Passed", "value": 42, "tone": "ok", "glyph": "✓" },
                { "label": "Not Run", "value": 1, "tone": "neutral", "glyph": "○" }
              ]
            },
            {
              "id": "cl-decisions",
              "label": "Decisions",
              "items": [
                { "label": "Open", "value": 1, "tone": "wait", "glyph": "◐" },
                { "label": "Locked", "value": 1, "tone": "ok", "glyph": "✓" }
              ]
            },
            {
              "id": "cl-risks",
              "label": "Open Risks",
              "items": [
                { "label": "Open", "value": 1, "tone": "wait", "glyph": "◐" },
                { "label": "Blockers", "value": 0, "tone": "ok", "glyph": "✓" }
              ]
            }
          ],
          "sections": [
            {
              "id": "sec-index",
              "sheetNo": "01",
              "title": "Index",
              "kind": "sheet-index",
              "targetId": "overview",
              "caption": "Pages and sections indexed by readiness for revision r2.",
              "index": {
                "indexId": "idx-r2",
                "groups": [
                  {
                    "id": "grp-design",
                    "label": "Design",
                    "entries": [
                      {
                        "pageId": "design-billing",
                        "pageCode": "D1",
                        "title": "Billing",
                        "readiness": "ready",
                        "sections": [
                          { "sheetNo": "S1", "title": "Retry Flow", "targetId": "billing-retry-guard" },
                          { "sheetNo": "S2", "title": "Codebase", "targetId": "mod-billing-retry" }
                        ]
                      }
                    ]
                  },
                  {
                    "id": "grp-discussion",
                    "label": "Discussion",
                    "entries": [
                      {
                        "pageId": "discussion",
                        "pageCode": "C",
                        "title": "Discussion",
                        "readiness": "draft",
                        "sections": [
                          { "sheetNo": "C1", "title": "Retry Window", "targetId": "gate-retry-window" },
                          { "sheetNo": "C2", "title": "Lock Mode", "targetId": "gate-lock-mode" }
                        ]
                      }
                    ]
                  },
                  {
                    "id": "grp-delivery",
                    "label": "Delivery",
                    "entries": [
                      {
                        "pageId": "plan",
                        "pageCode": "P",
                        "title": "Plan",
                        "readiness": "ready",
                        "sections": [
                          { "sheetNo": "P1", "title": "Tasks", "targetId": "task-retry-lock" }
                        ]
                      },
                      {
                        "pageId": "results",
                        "pageCode": "R",
                        "title": "Results",
                        "readiness": "ready",
                        "sections": [
                          { "sheetNo": "R1", "title": "Deliverables", "targetId": "out-retry-guard" },
                          { "sheetNo": "R2", "title": "Checks", "targetId": "chk-retry-unit" },
                          { "sheetNo": "R3", "title": "Reviews", "targetId": "verdict-coding" },
                          { "sheetNo": "R4", "title": "Review History", "targetId": "rev-hist-01" },
                          { "sheetNo": "R5", "title": "Open Risks", "targetId": "risk-soak-pending" }
                        ]
                      }
                    ]
                  }
                ]
              }
            }
          ]
        },
        {
          "pageId": "design-billing",
          "kind": "design",
          "pageCode": "D1",
          "status": "Current",
          "title": "Billing",
          "productArea": "Billing",
          "domains": ["coding"],
          "attentionCount": 0,
          "sections": [
            {
              "id": "sec-billing-arch",
              "sheetNo": "S1",
              "title": "Retry Flow",
              "kind": "figure",
              "targetId": "billing-retry-guard",
              "caption": "Current idempotent retry path linking open and locked decisions on Discussion.",
              "decisionRefs": [
                { "code": "C1", "label": "Retry Window", "status": "open", "targetId": "gate-retry-window" },
                { "code": "C2", "label": "Lock Mode", "status": "locked", "targetId": "gate-lock-mode" }
              ],
              "diagram": {
                "id": "diag-retry-flow",
                "title": "Retry Flow",
                "width": 640,
                "height": 140,
                "nodes": [
                  {
                    "id": "n-guard",
                    "label": "Retry Guard",
                    "sublabel": "Atomic lock",
                    "x": 40,
                    "y": 40,
                    "w": 200,
                    "h": 56,
                    "level": 3,
                    "targetId": "billing-retry-guard"
                  },
                  {
                    "id": "n-store",
                    "label": "Charge Store",
                    "sublabel": "Committed ledger",
                    "x": 380,
                    "y": 40,
                    "w": 200,
                    "h": 56,
                    "level": 4,
                    "targetId": "charge-store"
                  }
                ],
                "edges": [
                  {
                    "id": "e-guard-store",
                    "from": "n-guard",
                    "to": "n-store",
                    "label": "LockLease",
                    "strokeClass": "wb-edge-data"
                  }
                ]
              }
            },
            {
              "id": "sec-billing-codebase",
              "sheetNo": "S2",
              "title": "Codebase",
              "kind": "codebase-structure",
              "targetId": "mod-billing-retry",
              "caption": "Billing retry package, public guard interface, and atomic lease methods.",
              "codebaseStructure": {
                "id": "cs-billing",
                "title": "Codebase",
                "targetId": "mod-billing-retry",
                "modules": [
                  {
                    "id": "mod-billing-retry",
                    "targetId": "mod-billing-retry",
                    "name": "billing.retry",
                    "path": "src/billing/retry.ts",
                    "layer": "Domain",
                    "summary": "Atomic idempotency lock and deduplication guard.",
                    "dependsOn": ["mod-billing-store"],
                    "symbols": [
                      {
                        "id": "sym-retry-guard",
                        "targetId": "billing-retry-guard",
                        "name": "RetryGuard",
                        "kind": "class",
                        "anchor": "src/billing/retry.ts:42",
                        "summary": "Enforces per-key atomic leases during payment retries.",
                        "methods": [
                          {
                            "name": "acquireLease",
                            "signature": "acquireLease(key: string, ttlSeconds: number): Promise<LockLease>",
                            "visibility": "public",
                            "anchor": "src/billing/retry.ts:48",
                            "summary": "Claims an exclusive lock or throws 409 on duplicate attempt."
                          },
                          {
                            "name": "releaseLease",
                            "signature": "releaseLease(leaseId: string): Promise<void>",
                            "visibility": "public",
                            "anchor": "src/billing/retry.ts:74",
                            "summary": "Releases the lease once ledger commit finishes."
                          }
                        ]
                      }
                    ]
                  },
                  {
                    "id": "mod-billing-store",
                    "targetId": "charge-store",
                    "name": "billing.store",
                    "path": "src/billing/store.ts",
                    "layer": "Storage",
                    "summary": "Transactional payment ledger store.",
                    "dependsOn": [],
                    "symbols": [
                      {
                        "id": "sym-charge-store",
                        "targetId": "charge-store",
                        "name": "ChargeStore",
                        "kind": "interface",
                        "anchor": "src/billing/store.ts:12",
                        "summary": "Persists idempotent payment captures once locked.",
                        "methods": [
                          {
                            "name": "recordCapture",
                            "signature": "recordCapture(lease: LockLease, amountCents: number): Promise<Receipt>",
                            "visibility": "public",
                            "anchor": "src/billing/store.ts:18",
                            "summary": "Writes a deduplicated payment capture receipt."
                          }
                        ]
                      }
                    ]
                  }
                ]
              }
            }
          ]
        },
        {
          "pageId": "discussion",
          "kind": "discussion",
          "pageCode": "C",
          "status": "Current",
          "title": "Discussion",
          "attentionCount": 1,
          "sections": [
            {
              "id": "sec-gate-window",
              "sheetNo": "C1",
              "title": "Retry Window",
              "kind": "decision-gate",
              "targetId": "gate-retry-window",
              "caption": "Open decision awaiting staging soak latency measurements.",
              "gate": {
                "gateId": "gate-retry-window",
                "targetId": "gate-retry-window",
                "title": "Retry Window",
                "prompt": "Select the idempotency key retention window for client payment retries.",
                "disposition": "open",
                "recommendedOptionId": "opt-24h",
                "reversalEvidence": "Extend to 72h if offline mobile retries exceed 24 hours.",
                "affectedRefs": [
                  { "code": "S1", "label": "Retry Flow", "pageId": "design-billing", "targetId": "billing-retry-guard" }
                ],
                "options": [
                  {
                    "optionId": "opt-24h",
                    "label": "24-Hour Window",
                    "summary": "Retain idempotency keys for 24 hours with bounded store footprint.",
                    "pros": ["Covers standard checkout retries", "Keeps key index compact"],
                    "cons": ["Delayed mobile retries past 24h need a new key"],
                    "recommended": true
                  },
                  {
                    "optionId": "opt-72h",
                    "label": "72-Hour Window",
                    "summary": "Retain keys for three days across weekend outages.",
                    "pros": ["Survives multi-day client offline queues"],
                    "cons": ["Triples hot lock-table memory footprint"]
                  }
                ]
              }
            },
            {
              "id": "sec-gate-lock",
              "sheetNo": "C2",
              "title": "Lock Mode",
              "kind": "decision-gate",
              "targetId": "gate-lock-mode",
              "caption": "Strict atomic lock decided in Discussion to guarantee zero duplicate capture.",
              "gate": {
                "gateId": "gate-lock-mode",
                "targetId": "gate-lock-mode",
                "title": "Lock Mode",
                "prompt": "Choose how concurrent requests sharing one idempotency key behave.",
                "disposition": "locked",
                "selectedOptionId": "opt-strict",
                "recommendedOptionId": "opt-strict",
                "rationale": "Strict atomic lock prevents duplicate payment capture deterministically under race load.",
                "decisionSource": "discussion-01 (commit 9f3c21a)",
                "reversalEvidence": "Revisit if p99 lock wait exceeds 25ms under peak checkout traffic.",
                "criteriaMatrix": [
                  {
                    "criterion": "Zero duplicate capture",
                    "values": { "opt-strict": "Guaranteed", "opt-optimistic": "Async refund" },
                    "winnerOptionId": "opt-strict"
                  },
                  {
                    "criterion": "Lock contention",
                    "values": { "opt-strict": "Per-key lease", "opt-optimistic": "None" },
                    "winnerOptionId": "opt-optimistic"
                  }
                ],
                "affectedRefs": [
                  { "code": "S1", "label": "Retry Flow", "pageId": "design-billing", "targetId": "billing-retry-guard" },
                  { "code": "P1", "label": "Tasks", "pageId": "plan", "targetId": "task-retry-lock" }
                ],
                "options": [
                  {
                    "optionId": "opt-strict",
                    "label": "Strict Atomic Lock",
                    "summary": "Reject concurrent duplicates with 409 while the first attempt runs.",
                    "optionSvg": "<svg viewBox=\"0 0 180 48\" xmlns=\"http://www.w3.org/2000/svg\"><rect x=\"4\" y=\"10\" width=\"64\" height=\"28\" rx=\"2\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.25\"/><text x=\"36\" y=\"28\" text-anchor=\"middle\" font-size=\"10\" fill=\"currentColor\">Lock</text><line x1=\"68\" y1=\"24\" x2=\"110\" y2=\"24\" stroke=\"currentColor\" stroke-width=\"1.25\"/><rect x=\"110\" y=\"10\" width=\"64\" height=\"28\" rx=\"2\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.25\"/><text x=\"142\" y=\"28\" text-anchor=\"middle\" font-size=\"10\" fill=\"currentColor\">Charge</text></svg>",
                    "pros": ["Prevents duplicate charges deterministically"],
                    "cons": ["Callers retry on transient 409"],
                    "recommended": true
                  },
                  {
                    "optionId": "opt-optimistic",
                    "label": "Optimistic Ledger Check",
                    "summary": "Check ledger post-write and refund duplicates asynchronously.",
                    "pros": ["No lock contention"],
                    "cons": ["Allows transient duplicate capture"]
                  }
                ],
                "stances": [
                  {
                    "participant": "Coding Leader",
                    "prefersOptionId": "opt-strict",
                    "agent": {
                      "type": "leader",
                      "runtime": "codex",
                      "model": "verified-model",
                      "effort": "high",
                      "verified": true
                    },
                    "note": "Deterministic prevention beats asynchronous refund reconciliation."
                  }
                ]
              }
            }
          ]
        },
        {
          "pageId": "plan",
          "kind": "plan",
          "pageCode": "P",
          "status": "Current",
          "title": "Plan",
          "attentionCount": 0,
          "sections": [
            {
              "id": "sec-plan-graph",
              "sheetNo": "P1",
              "title": "Tasks",
              "kind": "task-graph",
              "targetId": "plan",
              "caption": "Lock guard completed on commit 9f3c21a; staging soak remains planned.",
              "graph": {
                "graphId": "graph-retry",
                "title": "Tasks",
                "planningMode": "planned",
                "tasks": [
                  {
                    "taskId": "task-retry-lock",
                    "targetId": "task-retry-lock",
                    "title": "Enforce strict lock in RetryGuard",
                    "owner": "payments-team",
                    "agent": {
                      "type": "developer",
                      "runtime": "codex",
                      "model": "verified-model",
                      "effort": "high",
                      "source": "session receipt",
                      "verified": true
                    },
                    "status": "done",
                    "dependsOn": [],
                    "receiptCommit": "9f3c21a"
                  },
                  {
                    "taskId": "task-soak-run",
                    "targetId": "task-soak-run",
                    "title": "Run staging soak suite",
                    "status": "queued",
                    "dependsOn": ["task-retry-lock"]
                  }
                ]
              }
            }
          ]
        },
        {
          "pageId": "results",
          "kind": "results",
          "pageCode": "R",
          "status": "Current",
          "title": "Results",
          "attentionCount": 0,
          "sections": [
            {
              "id": "sec-res-outputs",
              "sheetNo": "R1",
              "title": "Deliverables",
              "kind": "ledger",
              "targetId": "out-retry-guard",
              "ledger": {
                "ledgerId": "ledger-outputs",
                "title": "Deliverables",
                "variant": "outputs",
                "rows": [
                  {
                    "rowId": "out-retry-guard",
                    "targetId": "out-retry-guard",
                    "title": "Strict Retry Guard",
                    "category": "code",
                    "status": "ready",
                    "sourcePath": "src/billing/retry.ts",
                    "sourceLine": 42,
                    "commit": "9f3c21a"
                  }
                ]
              }
            },
            {
              "id": "sec-checks",
              "sheetNo": "R2",
              "title": "Checks",
              "kind": "ledger",
              "targetId": "results",
              "caption": "Unit concurrency suite passed; staging soak remains explicitly unrun.",
              "ledger": {
                "ledgerId": "ledger-checks",
                "title": "Checks",
                "variant": "verification",
                "subjectCommit": "9f3c21a",
                "rows": [
                  {
                    "rowId": "chk-retry-unit",
                    "targetId": "chk-retry-unit",
                    "title": "Unit and Concurrency Suite",
                    "category": "unit",
                    "status": "passed",
                    "commit": "9f3c21a",
                    "counts": { "executed": 42, "passed": 42, "failed": 0, "notRun": 0, "inconclusive": 0 }
                  },
                  {
                    "rowId": "chk-retry-soak",
                    "targetId": "chk-retry-soak",
                    "title": "Staging Soak Suite",
                    "category": "staging",
                    "status": "not run",
                    "commit": "9f3c21a",
                    "counts": { "executed": 0, "passed": 0, "failed": 0, "notRun": 1, "inconclusive": 0 }
                  }
                ]
              }
            },
            {
              "id": "sec-res-verdicts",
              "sheetNo": "R3",
              "title": "Reviews",
              "kind": "review-verdicts",
              "targetId": "verdict-coding",
              "subjectCommit": "9f3c21a",
              "verdicts": [
                {
                  "verdictId": "verdict-coding",
                  "targetId": "verdict-coding",
                  "reviewer": "Coding Reviewer",
                  "agent": {
                    "type": "reviewer",
                    "runtime": "codex",
                    "model": "verified-model",
                    "effort": "high",
                    "verified": true
                  },
                  "scope": "RetryGuard lock acquisition",
                  "verdict": "ACCEPT",
                  "subjectCommit": "9f3c21a",
                  "summary": "Atomic lock path verified against race conditions with zero findings."
                }
              ]
            },
            {
              "id": "sec-res-reviews-history",
              "sheetNo": "R4",
              "title": "Review History",
              "kind": "ledger",
              "targetId": "rev-hist-01",
              "ledger": {
                "ledgerId": "ledger-reviews",
                "title": "Review History",
                "variant": "reviews",
                "rows": [
                  {
                    "rowId": "rev-hist-01",
                    "targetId": "rev-hist-01",
                    "title": "review-01",
                    "category": "Initial lock draft",
                    "status": "REVISE",
                    "commit": "4a1e09c",
                    "reviewer": "Coding Reviewer",
                    "agent": {
                      "type": "reviewer",
                      "model": "unverified",
                      "effort": "unverified",
                      "verified": false
                    },
                    "fields": { "iterations": 1 }
                  },
                  {
                    "rowId": "rev-hist-02",
                    "targetId": "verdict-coding",
                    "title": "review-02",
                    "category": "RetryGuard lock acquisition",
                    "status": "ACCEPT",
                    "commit": "9f3c21a",
                    "reviewer": "Coding Reviewer",
                    "agent": {
                      "type": "reviewer",
                      "runtime": "codex",
                      "model": "verified-model",
                      "effort": "high",
                      "verified": true
                    },
                    "fields": { "iterations": 1 }
                  }
                ]
              }
            },
            {
              "id": "sec-res-risks",
              "sheetNo": "R5",
              "title": "Open Risks",
              "kind": "ledger",
              "targetId": "risk-soak-pending",
              "ledger": {
                "ledgerId": "ledger-risks",
                "title": "Open Risks",
                "variant": "risks",
                "rows": [
                  {
                    "rowId": "risk-soak-pending",
                    "targetId": "risk-soak-pending",
                    "title": "Staging soak pending",
                    "category": "Verification",
                    "severity": "medium",
                    "bucket": "deferred",
                    "status": "open",
                    "sourcePath": "tests/billing/soak.test.ts",
                    "sourceLine": 1
                  }
                ]
              }
            }
          ]
        }
      ],
      "targets": {
        "overview": {
          "targetId": "overview",
          "pageId": "overview",
          "artifactId": "page:overview",
          "kind": "page",
          "label": "Overview"
        },
        "design-billing": {
          "targetId": "design-billing",
          "pageId": "design-billing",
          "artifactId": "page:design-billing",
          "kind": "page",
          "label": "Billing"
        },
        "discussion": {
          "targetId": "discussion",
          "pageId": "discussion",
          "artifactId": "page:discussion",
          "kind": "page",
          "label": "Discussion"
        },
        "plan": {
          "targetId": "plan",
          "pageId": "plan",
          "artifactId": "page:plan",
          "kind": "page",
          "label": "Plan"
        },
        "results": {
          "targetId": "results",
          "pageId": "results",
          "artifactId": "page:results",
          "kind": "page",
          "label": "Results"
        },
        "mod-billing-retry": {
          "targetId": "mod-billing-retry",
          "pageId": "design-billing",
          "artifactId": "src/billing/retry.ts",
          "kind": "module",
          "label": "billing.retry",
          "sourcePath": "src/billing/retry.ts",
          "sourceLine": 1,
          "status": "ok"
        },
        "billing-retry-guard": {
          "targetId": "billing-retry-guard",
          "pageId": "design-billing",
          "artifactId": "src/billing/retry.ts",
          "kind": "node",
          "label": "Idempotent Retry Guard",
          "sourcePath": "src/billing/retry.ts",
          "sourceLine": 42,
          "quote": "enforceIdempotencyKey(request.key, ttlSeconds)",
          "agent": {
            "type": "developer",
            "runtime": "codex",
            "model": "verified-model",
            "effort": "high",
            "verified": true
          },
          "ontology": {
            "definition": "A request guard preventing duplicate charge execution for repeated retry keys.",
            "responsibility": "Deduplicate payment attempts inside the retry window.",
            "boundary": "Includes key lookup and lock acquisition; leaves ledger writes to ChargeStore.",
            "relations": "PaymentController invokes RetryGuard; RetryGuard queries IdempotencyStore.",
            "dependencies": "IdempotencyStore availability; store outage rejects retries safely.",
            "properties": "ttlSeconds=86400, lockMode=strict"
          },
          "relations": [
            { "verb": "queries", "direction": "out", "label": "IdempotencyStore" }
          ],
          "status": "ok",
          "io": {
            "inputs": ["request.key", "ttlSeconds"],
            "outputs": ["LockLease"],
            "guards": ["reject-concurrent-duplicate"]
          },
          "notes": "Strict lock verified under race tests."
        },
        "charge-store": {
          "targetId": "charge-store",
          "pageId": "design-billing",
          "artifactId": "src/billing/store.ts",
          "kind": "node",
          "label": "Charge Store",
          "status": "ok"
        },
        "gate-retry-window": {
          "targetId": "gate-retry-window",
          "pageId": "discussion",
          "artifactId": "discussion:retry-window",
          "kind": "gate",
          "label": "Retry Window",
          "status": "open"
        },
        "gate-lock-mode": {
          "targetId": "gate-lock-mode",
          "pageId": "discussion",
          "artifactId": "discussion:lock-mode",
          "kind": "gate",
          "label": "Lock Mode",
          "status": "ok"
        },
        "task-retry-lock": {
          "targetId": "task-retry-lock",
          "pageId": "plan",
          "artifactId": "plan:task-retry-lock",
          "kind": "task",
          "label": "Enforce strict lock in RetryGuard",
          "status": "done"
        },
        "task-soak-run": {
          "targetId": "task-soak-run",
          "pageId": "plan",
          "artifactId": "plan:task-soak-run",
          "kind": "task",
          "label": "Run staging soak suite",
          "status": "queued"
        },
        "out-retry-guard": {
          "targetId": "out-retry-guard",
          "pageId": "results",
          "artifactId": "src/billing/retry.ts",
          "kind": "output",
          "label": "Strict Retry Guard",
          "status": "ready"
        },
        "chk-retry-unit": {
          "targetId": "chk-retry-unit",
          "pageId": "results",
          "artifactId": "tests/billing/retry.test.ts",
          "kind": "check",
          "label": "Unit and Concurrency Suite",
          "status": "passed"
        },
        "chk-retry-soak": {
          "targetId": "chk-retry-soak",
          "pageId": "results",
          "artifactId": "tests/billing/soak.test.ts",
          "kind": "check",
          "label": "Staging Soak Suite",
          "status": "not run"
        },
        "verdict-coding": {
          "targetId": "verdict-coding",
          "pageId": "results",
          "artifactId": "review:coding-r2",
          "kind": "verdict",
          "label": "Coding Reviewer Verdict",
          "status": "ok"
        },
        "rev-hist-01": {
          "targetId": "rev-hist-01",
          "pageId": "results",
          "artifactId": "review:coding-r1",
          "kind": "review",
          "label": "review-01",
          "status": "REVISE"
        },
        "risk-soak-pending": {
          "targetId": "risk-soak-pending",
          "pageId": "results",
          "artifactId": "tests/billing/soak.test.ts",
          "kind": "risk",
          "label": "Staging soak pending",
          "status": "open"
        }
      },
      "feedbackDispositions": [
        {
          "commentId": "cmt-001",
          "rev": "r1",
          "resolvedInRev": "r2",
          "artifactId": "src/billing/retry.ts",
          "targetId": "billing-retry-guard",
          "quote": "retryWithoutLock(request.key)",
          "intent": "change",
          "requestText": "Reject concurrent retries instead of running duplicate attempts.",
          "createdAt": "2026-12-03T05:10:00Z",
          "disposition": "resolved",
          "resolutionNote": "Added strict lock acquisition in commit 9f3c21a; unit and race tests passed.",
          "evidenceRef": "chk-retry-unit"
        }
      ]
    }
  ]
}
</script>
```

### Top-Level and Revision Fields

| Path | Type | Requirement |
|---|---|---|
| `schemaVersion` | string | Semantic version string (`"5.0.0"`, backward-compatible with `"4.0.0"`, `"3.0.0"`, `"2.0.0"`, `"1.0.0"`). |
| `sessionId` | string | Exact caller-supplied session identifier. |
| `topicId` | string | Exact Cowork topic identifier or Workflow session scope identifier. |
| `projectTitle` | string | Concise noun-phrase title for the session's product or project. |
| `activeRev` | string | Must match one `revisions[].revId` entry and root `data-rev`. |
| `revisions[]` | array | Non-empty ordered list of revision records (`revId`, `label`, `commit`, `generatedAt`, optional `provenance`, `summary`, `pages`, `targets`, `feedbackDispositions`). |
| `revisions[].summary` | object | Revision summary carrying `pinnedGoal`, `goalStatus`, `deltaSinceRev`, `verificationTotals`, `delta[]`, `readiness[]`, and `highlights[]`. |
| `revisions[].pages[]` | array | Single-source navigation registry (`pageId`, `kind`, `title`, optional `pageCode`, `status`, `topicTitle`, `summaryStrip`, `sections[]`) matching every rendered `[data-wb-page="<pageId>"]`. |
| `revisions[].targets` | object | `Record<string, TargetRecord>` keyed by `targetId` matching every rendered `[data-wb-target="<targetId>"]` plus page-level targets (`overview`, etc.). |
| `revisions[].feedbackDispositions[]` | array | Reconciled feedback entries processed into this revision (`[]` on `r1`), preserving prior revisions' `commentId` records immutably. |

### v5 Codebase Structure, Attribution, Drafting Sheet, and Cross-Link Fields

| Interface | Field(s) | Type and Role |
|---|---|---|
| `CodebaseStructureSpec` | `id`, `title`, `summary?`, `caption?`, `targetId?`, `modules` | Payload on `codebase-structure` sections (`codebaseStructure: CodebaseStructureSpec`) listing `CodebaseModuleSpec[]` packages/modules. |
| `CodebaseModuleSpec` | `id`, `targetId?`, `name`, `path`, `layer?`, `language?`, `brandIcon?`, `summary?`, `dependsOn?`, `symbols` | Source package/module entry linking cross-module dependencies (`dependsOn?: string[]`) and `CodebaseSymbolSpec[]` public types. |
| `CodebaseSymbolSpec` | `id`, `targetId?`, `name`, `kind`, `visibility?`, `anchor`, `summary`, `extends?`, `implements?`, `methods`, `dependsOn?`, `status?` | Public symbol (`"class" \| "interface" \| "protocol" \| "struct" \| "enum" \| "module" \| "function" \| "type"`) anchored at `file:line` with `CodebaseMethodSpec[]` (`name`, `signature`, `visibility?`, `summary?`, `anchor?`, `targetId?`). |
| `AgentAttribution` | `type`, `runtime?`, `model`, `effort`, `source?`, `verified?` | Structured subagent attribution (`type`: `"manager" \| "leader" \| "developer" \| "designer" \| "author" \| "reviewer" \| "assistant" \| "partner"`). Attachable as `agent?: AgentAttribution` on `TaskNodeSpec`, `ReviewVerdictSpec`, `ParticipantStance`, `LedgerRow`, and `TargetRecord` alongside optional human/team `owner`; `runtime` resolves automatically to canonical `wb-rt-*` icons. |
| `PageData` | `pageCode` / `status` / `topicTitle` | `pageCode` (`"Index"`, `"T1"`, `"D1"`, `"C"`, `"P"`, `"R"`), `status` (`"Draft"`, `"Ready"`, `"Current"`), and optional `topicTitle` for `kind: "topic"` pages. |
| `PageData` / `PageSection` | `summaryStrip` | `SummaryStripCluster[]` — `3–4` ruled monochrome clusters (`{ id?, label, value?, items?: SummaryStripItem[], filterKey?, filterValue?, targetLedgerId?, targetVariant?, severityLevel? }`). |
| `SummaryStripCluster` / `SummaryStripItem` | `targetLedgerId` / `targetVariant` | `targetLedgerId?: string` and `targetVariant?: LedgerTableSpec["variant"]` (`"verification" \| "decisions" \| "reviews" \| "risks" \| "outputs" \| "coverage"`) — routes click-to-filter actions to a specific `Register`. |
| `PageSection` | `sheetNo` / `caption` / `decisionRefs` | `sheetNo?: string` (`.wb-sno`), `caption?: string` (`<= 1` sentence `.wb-cap`), and `decisionRefs?: SectionDecisionRef[]` (`{ code, label, status?, targetId }`) linking `Design` sheets straight to `Discussion`. |
| `FigureDiagramSpec` / `FigureContainer` / `FigureNode` | `chartKind`, `scenarios`, `stepStrip`, `legend`, `dashed?`, `runtime?` | `chartKind?: "pipeline" \| "stacked-bars" \| "rate-scope" \| "decision-map"`; semantic-only `dashed?: boolean` (planned/future/optional elements only); optional `runtime?: string` for official `wb-rt-*` badges; container labels `<= 24` chars when `badge` is set. |
| `TaskGraphSpec` / `TaskNodeSpec` | `milestones` / `milestoneId` / `agent` / `owner` | `milestones?: MilestoneSpec[]` and `milestoneId?: string` are optional so `Plan` renders as a pure topological `dependsOn` task graph with zero outer milestone wrapper boxes. |
| `DecisionGateSpec` | `selectedOptionId` / `rationale` / `decisionSource` / `criteriaMatrix` / `reversalEvidence` / `affectedRefs` | Open choices render expanded; decided (`locked`) choices render compactly with choice, reason, source, and `affectedRefs` (options collapsed in `<details>` / `Inspector`). Display `Revisit if` (`reversalEvidence`) only when recorded. |
| `DecisionOption` / `FigureNode` | `optionSvg` / `previewSvg` / `brandIcon` / `agentLabel` | Miniature inline SVG topology comparison, optional `agentLabel`, and strictly semantic `brandIcon` (architecture nodes or specimens only; never `Index`, `Plan` tasks, or `Reviews`). |

### Structured Verification Counts, Staleness Boundaries, and Deep-Link Routing

- **Structured verification counts:** Every `Checks` (`variant: "verification"`) tier row carries
  `counts: { executed, passed, failed, notRun, inconclusive }` where `executed = passed + failed + inconclusive`
  and unrun tests stay in `notRun`. Populate `revisions[].summary.verificationTotals` with the exact sum across
  `verification` ledger rows so `Summary Strip` clusters and `Checks` rows never contradict one another.
- **Staleness boundaries:** Commit-hash mismatches auto-downgrade only `variant: "verification"` (`Checks`) and
  current `review-verdicts` to `stale-needs-rerun`. Historical `Reviews` (`variant: "reviews"` with columns
  `Review · Scope · Verdict · Reviewed subject · Iterations · Reviewer`), `variant: "coverage"`, and delivered
  `variant: "outputs"` never auto-downgrade as stale for older commits.
- **Deep-link hash format:** Route every browser view and manager handoff link with
  `#rev=<revId>&page=<pageId>&target=<targetId>` (omitting `&target=<targetId>` when opening a page without a
  selected target).

### Canonical `PageSection` Kinds (12 Backward-Compatible Kinds)

Every entry in `revisions[].pages[].sections[]` shares `{ id, title, kind, targetId?, sheetNo?, caption?,
decisionRefs? }` and selects one of twelve typed payloads in `engine/src/types.ts`:

| `kind` | Payload Field(s) | Sheet View / Purpose |
|---|---|---|
| `sheet-index` | `index` (`SheetIndexSpec`) or `groups` (`SheetIndexGroup[]`) | Multi-column `Index` (`Topics` / `Pages`) listing numbered sheets with readiness glyphs (`●`/`◑`/`◌`) and page/target jumps (zero service icons). |
| `overview-summary` | *(reads `revision.summary`)* | Pinned goal, `verificationTotals`, `Changes since r1`, readiness, and summary highlights. |
| `figure` | `diagram` (`FigureDiagramSpec`) | `Diagram` (unconstrained overlap-free orthogonal drawing or `chartKind`: `pipeline \| stacked-bars \| rate-scope \| decision-map`) with containers, nodes, edges, optional `scenarios`, `stepStrip`, and `legend`. |
| `codebase-structure` | `codebaseStructure` (`CodebaseStructureSpec`) | `Codebase Structure` hierarchical browser (`modules[]` → `symbols[]` → `methods[]`) with signatures, visibility, `file:line` anchors, and cross-module dependencies. |
| `decision-gate` | `gate` (`DecisionGateSpec`) | `Decision` hosted exclusively on `Discussion` (expanded open choices first; compact locked choices second with collapsed options and optional `Revisit if`). |
| `parity` | `parity` (`ParityPanelSpec`) | `Comparison` aligning `live-param`, `before-after`, or `prose-diff` views beside WCAG `AA` color syntax-highlighted source code. |
| `specimen-grid` | `grid` (`SpecimenGridSpec`) | `Specimen Sheet` presenting three-tier visual hierarchies and `runtimeComparisons[]` on `light \| dark \| checker` grounds. |
| `task-graph` | `graph` (`TaskGraphSpec`) | Pure topological `Tasks` dependency graph (`dependsOn`, optional `milestones`, pure-ink active + emerald/crimson + 4-state opacity hierarchy, zero milestone wrapper boxes or service icons) paired with synchronized delivery matrix. |
| `ledger` | `ledger` (`LedgerTableSpec`) | `Register` (`variant`: `verification \| decisions \| reviews \| risks \| outputs \| coverage`, plus legacy read alias `issues`) with client-side facets, sorting, plain muted inline metrics, and 3-bar severity meters. |
| `ontology-table` | `rows` (`OntologyRowSpec[]`) | Opt-in six-field Ontology table section (include only when reviewing ontology definitions; `Inspector` already shows Ontology on node click). |
| `review-verdicts` | `verdicts` (`ReviewVerdictSpec[]`), `subjectCommit?` | Latest `Reviews` verdict cards (`ACCEPT`, `REVISE`, `REJECT`, `INCONCLUSIVE`, `stale-needs-rerun`) with perimeter `1.5px` semantic borders, `AgentAttribution`, official runtime marks, and findings. |
| `prose` | `blocks` (`ProseBlockSpec[]`) | Concise fallback specification blocks with relative source anchors when no figure or register applies. |

## 8. Canonical `Target` Fields

Store targets in `revisions[].targets` as a `targetId`-keyed object map (`Record<string, TargetRecord>`) where
every map key strictly equals its record's `targetId`. Always register page-level targets (`overview`, `topic-*`,
`design-*`, `discussion`, `plan`, `results`) alongside stage targets so page-level feedback always resolves to a
valid `TargetRecord`.

### Required Fields

| Field | Type | Contract |
|---|---|---|
| `targetId` | string | Unique, deterministic kebab-case slug preserved across revisions; must match the map key. |
| `pageId` | string | Owning page identifier matching `revisions[].pages[].pageId`. |
| `artifactId` | string | Stable identifier for the underlying file, page, spec, asset, or check suite. |
| `kind` | string | Target category (`page`, `node`, `module`, `symbol`, `sheet`, `gate`, `task`, `output`, `check`, `verdict`, `review`, `risk`, `specimen`, `component`). |
| `label` | string | Concise display name shown in the stage, search index, and `Inspector`. |

### Optional Fields

| Field | Type | Contract |
|---|---|---|
| `sourcePath` | string | Concise repo- or session-relative path to the authoritative source record (never full machine paths). |
| `sourceLine` | number | 1-based line number when line-addressable. |
| `quote` | string | Short verbatim excerpt or region summary used to re-anchor if lines shift. |
| `ontology` | object | Six-field `OntologyFields` (`definition`, `responsibility`, `boundary`, `relations`, `dependencies`, `properties`). |
| `relations` | array | Directed `TargetRelation[]` edges (`verb`, optional `direction` `"in" \| "out" \| "bi"`, optional `targetId`, `label`). |
| `status` | string | Status or domain state mapped to pinpoint semantic glyph classes (`.wb-status-*`). |
| `io` | object | `TargetIO` contract summary (`inputs?: string[]`, `outputs?: string[]`, `guards?: string[]`). |
| `agent` | object | `AgentAttribution` (`type`, `runtime?`, `model`, `effort`, `source?`, `verified?`). |
| `provenance` | object | `ProvenanceInfo` (`runtime`, `model`, `effort`, `commit`, `rev`, `date`, `verified`, `label`, `note`). |
| `notes` | string | Supplementary inspection notes displayed in `Inspector`. |

- **Stability rule:** Never derive `targetId` from transient row indices, sort positions, or mutable `sheetNo`
  codes. When a source line shifts between `r1` and `r2`, keep the original `targetId`, update `sourceLine`, and
  flag `reAnchorNeeded` or `source-moved` when re-anchoring from `quote`.

## 9. Canonical `Feedback Request` Payload and Dispositions

Exported browser drafts (`FeedbackDraft`) carry standalone routing context (`sessionId`, `topicId`, `targetLabel`,
`pageId`, `state`), while embedded revision dispositions (`FeedbackDisposition` in
`revisions[].feedbackDispositions[]`) record reconciled outcomes alongside immutable origin fields:

| Field | Type | Scope | Contract |
|---|---|---|---|
| `commentId` | string | Draft + Disposition | Unique identifier (`cmt-...` or UUID) preserved end to end across revisions. |
| `sessionId` | string | Draft (Export) | Copied verbatim from snapshot `sessionId`. |
| `topicId` | string | Draft (Export) | Copied verbatim from snapshot `topicId`. |
| `rev` | string | Draft + Disposition | Origin `revId` on which the user wrote the feedback; must match a known revision. |
| `resolvedInRev` | string | Disposition (optional) | Revision ID in which the comment was resolved or updated. |
| `artifactId` | string | Draft + Disposition | Copied from the selected target's `artifactId`. |
| `targetId` | string | Draft + Disposition | Copied from the selected target's `targetId`. |
| `targetLabel` | string | Draft (Export) | Display label of the selected target at draft time. |
| `pageId` | string | Draft (Export) | Page identifier owning the target at draft time. |
| `quote` | string | Draft + Disposition (optional) | Verbatim excerpt captured at comment time; never overwritten on re-anchor. |
| `intent` | string | Draft + Disposition | Exact enum: `change`, `clarify`, `approve-candidate` (displayed as `Endorse option`), or `harvest-gap` (displayed as `Report a difference`). |
| `requestText` | string | Draft + Disposition | User's requested change, critique, or question; immutable after capture. |
| `createdAt` | string | Draft + Disposition | UTC timestamp (`YYYY-MM-DDTHH:MM:SSZ`). |
| `state` | string | Draft (Browser) | Browser draft state: `draft` or `copied`. |
| `disposition` | string | Disposition (Snapshot) | Reconciled state: `copied`, `received`, `resolved`, or `deferred`. |
| `resolutionNote` | string | Disposition (optional) | Manager explanation of how the request was addressed or why it was deferred. |
| `evidenceRef` | string | Disposition (optional) | Target or check identifier proving closure. |
| `reAnchorNeeded` | boolean | Disposition (optional) | Set `true` when `targetId` no longer exists in the new revision while preserving `quote`/`requestText`. |

### Lifecycle and Storage Rules

- **Browser states:** Unsent items stay `draft` in `localStorage` keyed by `gobbi-wb:<sessionId>:<topicId>:<revId>`
  so page reloads never lose user work and topics or revisions never collide. Exporting Markdown and JSON (via
  Clipboard API or selectable `<textarea>` fallback on `file://`) transitions exported items to `copied` only—never
  `received` or `resolved`.
- **Immutable reconciliation:** Once the manager ingests returned payloads in Phase 3, `rev-N+1` preserves every
  prior `commentId` with its original `rev`, `intent`, `quote`, and `requestText` unmodified while recording
  `received` (acknowledged, work pending), `resolved` (addressed and verified with evidence), or `deferred`
  (explicitly postponed with reason).

## 10. Typed Status and Enum Contracts

- **Zero-orange pure-ink and green/red status mapping:** Map every displayed state consistently across
  [Workbench Craft Contract](craft-contract.md) and runtime renderers without orange hues or tinted card fills:
  - `.wb-status-ok` (`✓` emerald green `#16a34a` / `#22c55e`): `passed`, `ok`, `resolved`, `locked`, `accepted`,
    `done`, `ready`, `fixed` (completed task boxes rest at `opacity: 0.80`, restoring `1.0` on hover).
  - `.wb-status-wait` (`◐` pure ink `#111111` light / `#f2f2f2` dark): `active`, `in-progress`, `pending`,
    `wait`, `open`, `received`, `copied`, `re-anchor-needed` (`opacity: 1.0`, `2px` solid ink stroke, lifted
    shadow, subtle pulse dot).
  - `.wb-status-stop` (`×` crimson red `#dc2626` / `#ef4444`): `failed`, `blocked`, `stop`, `stale-needs-rerun`,
    `blocker`, `overturned`, `reject` (`opacity: 1.0`, `1.75px` solid crimson stroke, lifted shadow).
  - `.wb-status-neutral` (`○` neutral grey): `queued` (rendered as `○ Planned` on `Plan`), `not run`,
    `inconclusive`, `neutral`, `deferred`, `skipped`, and informational states (`opacity: 0.56`, dashed neutral
    hairline, flat shadow, restoring `0.94` on hover).
- **Strict verification check statuses:** `passed`, `failed`, `not run`, and `inconclusive` (with commit-mismatched
  receipts downgraded to `stale-needs-rerun` on `variant: "verification"` only). Never report unrun or
  discovered-only checks as `passed`.
- **Decision `disposition` enum:** `open`, `locked`, or `overturned` (retaining `accepted` as a legacy read alias
  for `locked`).
- **Feedback `intent` enum:** `change`, `clarify`, `approve-candidate` (`Endorse option`), or `harvest-gap`
  (`Report a difference`).
- **Register `variant` enum:** `verification`, `decisions`, `reviews`, `risks`, `outputs`, or `coverage`
  (retaining `issues` as a legacy read alias for `risks`). Risk registers partition items strictly into
  **Blockers** vs. **Deferred** with monochrome 3-bar severity meters (`low` = 1 bar, `medium` = 2 bars,
  `high`/`blocker` = 3 bars).
- **Missing-data honesty tokens:** `goal-unrecorded`, `unverified`, `unavailable`, `asset-unavailable`, and
  `source-moved`. Never substitute synthetic defaults for absent session records.
