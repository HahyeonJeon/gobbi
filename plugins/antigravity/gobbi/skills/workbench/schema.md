# Workbench Schema and Ontology Contract

This contract is the single owner of the six-field [Ontology](../ontology/SKILL.md) definitions for the Workbench
system, its five canonical pages, five shell chrome units, three drafting framing primitives, five sheet views,
three records, and two assets, together with the embedded snapshot JSON schema, `Target` contract, and
`Feedback Request` round-trip payload. Presentation geometry and CSS hook selectors live in
[Workbench Craft Contract](craft-contract.md).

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

## 2. Page-Level Ontology (5 Canonical Pages)

Every Workbench organizes views by product rather than session process across five canonical page kinds
(`overview`, `design`, `plan`, `verification`, `issues`):

| Page | Definition | Responsibility | Boundary | Directed Relations | Dependencies and Failure Mode | Properties |
|---|---|---|---|---|---|---|
| **`Overview`** | The entry page indexing a snapshot's sheets by readiness status from the recorded session goal. | Orient the reviewer to the pinned goal, revision delta, sheet readiness index, and links to pending decisions or blockers. | Includes `Title Block`, `Summary Strip`, `Sheet Index`, and delta summary. Leaves detailed specs to `Design`, task dependencies to `Plan`, check proof to `Verification`, and full issue triage to `Issues`. | `Shell hosts Overview`; `Overview contains Title Block, Summary Strip, Sheet`; `Overview links to Design, Plan, Verification, Issues`. | Recorded goal and revision summary; missing goal renders `goal-unrecorded` rather than inventing one. | `pageId="overview"`, `kind="overview"`, `pageCode="Index"`, `status="Current"`, `deltaSinceRev="r1"` |
| **`Design`** | A specification page detailing one product area's structure, behavior, or visual system through technical figures. | Present one product area's architecture, operational flows, visual specimens, candidate decisions, or source comparisons. | Includes numbered `Sheet` frames presenting `Diagram`, `Decision`, `Comparison`, `Specimen Sheet`, or ontology `Register` views. Leaves milestone scheduling to `Plan` and check receipts to `Verification`. | `Shell hosts Design`; `Navigation indexes Design by productArea`; `Design contains Title Block, Sheet`; `Design presents Diagram, Decision, Comparison, Specimen Sheet, Register`. | Domain source records and local visual assets; missing assets render an explicit `asset-unavailable` frame citing `sourcePath`. | `pageId="design-platform"`, `kind="design"`, `pageCode="D1"`, `productArea="Platform"`, `domains=["coding"]` |
| **`Plan`** | A delivery page ordering milestones by task dependency from recorded execution receipts. | Show milestone order, prerequisite dependencies, parallel tracks, task specs, and receipt commits for the session scope. | Includes milestone dependency `Diagram` and synchronized task `Register`. Projects Topic Contract when small Cowork topics skip Planning. Leaves verification proof to `Verification`. | `Shell hosts Plan`; `Plan contains Title Block, Sheet`; `Plan presents Diagram, Register, Comparison`; `Plan links to Design, Verification`. | Plan task graph or Topic Contract plus execution receipts; stale receipts surface an explicit `as-of` commit notice. | `pageId="plan"`, `kind="plan"`, `pageCode="P"`, `planningMode="planned"`, `completedTasks=5`, `totalTasks=7` |
| **`Verification`** | An evidence page proving whether one frozen revision satisfies its goal through recorded check receipts. | Report non-gameable verification tier receipts, pipeline coverage, render or prose proofs, and independent review verdicts bound to one commit. | Includes `Summary Strip`, coverage `Diagram`, tier receipt `Register`, proof `Comparison`, and review verdict `Register`. Never reports unrun checks as `passed`. Leaves open triage to `Issues`. | `Shell hosts Verification`; `Verification contains Title Block, Summary Strip, Sheet`; `Verification displays Review verdicts`; `Verification links to Issues`. | Frozen commit hash, check receipts, and review reports; commit mismatch downgrades receipts or verdicts to `stale-needs-rerun`. | `pageId="verification"`, `kind="verification"`, `pageCode="V"`, `subjectCommit="9f3c21a"`, `passed=42`, `notRun=1` |
| **`Issues`** | A register page tracking unresolved defects, coupling gaps, or missing capabilities across revisions by severity. | Provide one filterable, sortable inventory separating release blockers from deferred backlog items with source anchors. | Includes clickable `Summary Strip`, severity distribution `Diagram`, and filterable issue `Register`. Leaves verification execution to `Verification` and issue creation to session records. | `Shell hosts Issues`; `Issues contains Title Block, Summary Strip, Sheet`; `Issues presents Diagram, Register`; `Issues links to Design, Verification`. | Verified issue and gap records; shifted source lines retain `targetId` and flag `source-moved`. | `pageId="issues"`, `kind="issues"`, `pageCode="I"`, `totalOpen=26`, `blockers=2`, `deferred=24` |

## 3. Shell Chrome Ontology (5 Units)

| Unit | Definition | Responsibility | Boundary | Directed Relations | Dependencies and Failure Mode | Properties |
|---|---|---|---|---|---|---|
| **`Shell`** | The persistent viewport container framing fixed chrome around active drafting sheets for one snapshot. | Coordinate layout regions for chrome, stage, and drawers, manage hash routing, keyboard focus, and missing-target recovery. | Includes root state coordination and deep-link routing (`#rev=<revId>&page=<pageId>&target=<targetId>`). Leaves page content to the five canonical Pages. | `Workbench composes Shell`; `Shell hosts Navigation, Top Bar, Inspector, Feedback`; `Shell hosts Overview, Design, Plan, Verification, Issues`. | Embedded snapshot JSON and classic engine bundle; missing payload renders a static diagnostic notice. | `activeRev="r2"`, `theme="light\|dark"`, `railCollapsed=false`, `inspectorOpen=false`, `feedbackOpen=false` |
| **`Navigation`** | A viewport-locked primary menu organizing canonical pages by product area via live scroll-spy tracking. | Keep multi-page switching permanently reachable across desktop and narrow viewports from one single-source page registry. | Includes page links, product groups, sheet scroll-spy indicator, collapse toggle, and attention counts. Leaves global search and theme switches to `Top Bar`. | `Shell hosts Navigation`; `Navigation routes to Overview, Design, Plan, Verification, Issues`; `Navigation uses Icon Sprite`. | Snapshot `pages[]` registry; empty page registry fails Phase 2 verification. | `activePageId="overview"`, `activeSectionId="sec-01"`, `collapsed=false`, `attentionCount=2` |
| **`Top Bar`** | A fixed top monochrome strip housing global revision, search, theme, or feedback controls above the stage. | Expose active revision switching, breadcrumb context, provenance summary, `Cmd+K` search trigger, theme preference, and feedback drawer toggle. | Includes global controls and search modal trigger. Leaves page metadata to `Title Block` and table filters to `Register`. | `Shell hosts Top Bar`; `Top Bar displays Provenance`; `Top Bar toggles Navigation, Feedback`; `Top Bar switches Revision`. | Active revision metadata and theme storage; defaults to system theme if `localStorage` is unavailable. | `activeRev="r2"`, `themePreference="light\|dark\|system"`, `draftCount=1`, `searchOpen=false` |
| **`Inspector`** | A right-docked detail panel exposing one selected target's specification beside the active stage. | Display the selected target's six-field Ontology, source anchor, inputs/outputs, guards, directed relations, and feedback handoff without obscuring diagrams. | Includes target specification view and "Request Change" trigger. Leaves draft storage and export to `Feedback`. | `Shell hosts Inspector`; `Sheet View selects Target`; `Inspector displays Target`; `Inspector opens Feedback`. | Snapshot `targets` map; unknown hash target renders an explicit `target-not-found` recovery banner. | `selectedTargetId="billing-retry-guard"`, `missingTargetId=null`, `open=true` |
| **`Feedback`** | A right-docked annotation panel capturing reload-safe target-addressed change requests for return to the manager. | Persist unsent drafts per session/topic/revision, attach target metadata, export Markdown and JSON payloads, and show reconciled dispositions. | Includes draft composer, clipboard or `<textarea>` export fallback, and reconciled disposition tab. Never writes files to disk or approves user decisions directly. | `Shell hosts Feedback`; `Inspector opens Feedback`; `Decision opens Feedback`; `Specimen Sheet opens Feedback`; `Feedback exports Feedback Request`. | Snapshot `sessionId`, `topicId`, `activeRev`, and `targets`; falls back to in-memory drafts when `localStorage` is blocked. | `activeTab="drafts\|dispositions"`, `storageKey="gobbi-wb:<sessionId>:<topicId>:<revId>"`, `draftStates=["draft","copied"]` |

## 4. Drafting Framing Primitives Ontology (3 Units)

| Unit | Definition | Responsibility | Boundary | Directed Relations | Dependencies and Failure Mode | Properties |
|---|---|---|---|---|---|---|
| **`Title Block`** | The ruled architectural header grid opening each page with canonical revision metadata. | Identify the active page's concise noun title, page code, readiness status, date, frozen commit, and revision in one consistent header block. | Includes structured metadata cells (`TITLE`, `PAGE`, `STATUS`, `DATE`, `COMMIT`, `REV`). Leaves sheet bodies to `Sheet` and numeric rollups to `Summary Strip`. | `Page contains Title Block`; `Title Block reads Revision, Page, Provenance`. | Revision commit/date and page title/code; missing provenance values render explicit `unavailable` tokens. | `title="Platform"`, `pageCode="D1"`, `status="Current"`, `date="2026-12-03"`, `commit="9f3c21a"`, `rev="r2"` |
| **`Sheet`** | A framed architectural paper container holding one numbered drafting section on the recessed stage ground. | Group one inspectable subject under a boxed monospace sheet code, concise noun title, local view controls, and optional one-sentence caption. | Includes sheet number, title bar, primary Sheet View body, legend, and optional caption. Leaves page metadata to `Title Block` and deep detail to `Inspector`. | `Page contains Sheet`; `Sheet presents Diagram, Decision, Comparison, Specimen Sheet, Register`; `Sheet binds Target`. | Section record (`id`, `title`, `kind`) and optional `sheetNo`; missing view payload renders a labeled empty diagnostic frame. | `id="sec-arch"`, `sheetNo="S1"`, `title="Architecture"`, `caption="Layered service boundaries."`, `targetId="billing-retry-guard"` |
| **`Summary Strip`** | A ruled monochrome horizontal cluster bar displaying grouped quantitative counts without tinted card fills. | Surface three to four high-signal count clusters (with optional pinpoint glyphs or register filter links) directly beneath a `Title Block`. | Includes grouped monochrome count cells and optional click-to-filter links into a `Register`. Leaves tabular detail rows to `Register`. | `Page contains Summary Strip`; `Summary Strip filters Register`; `Summary Strip links to Target`. | Verified counts derived from the active revision; counts must match underlying `Register` rows with zero contradiction. | `clusterCount=4`, `interactiveFilter=true`, `clusters=[{label, items}]` |

## 5. Sheet Views Ontology (5 Units)

| Unit | Definition | Responsibility | Boundary | Directed Relations | Dependencies and Failure Mode | Properties |
|---|---|---|---|---|---|---|
| **`Diagram`** | A full-width orthogonal SVG drawing rendering architecture, causal flows, dependency graphs, pipelines, or distribution charts via opt-in step playback. | Render typed orthogonal figures with measured labels, wire-crossing bridges, optional scenario tabs, horizontal step strips, and opt-in playback. | Includes SVG drawing, pan/zoom/fit controls, inline legend, scenario tabs, and step transport. Leaves selected node details to `Inspector`. | `Sheet presents Diagram`; `Diagram binds Target`; `Diagram uses Icon Sprite`; `Diagram selects Target`. | Valid diagram geometry, finite coordinates, and acyclic edges for dependency graphs; malformed geometry or dependency cycles fail verification. | `chartKind="pipeline\|stacked-bars\|rate-scope"`, `playback="opt-in"`, `scenarioCount=2` |
| **`Decision`** | A visual comparison sheet weighing candidate options for one user-owned choice against its recorded disposition. | Present equal-scale option diagrams or specs, explicit trade-offs, recommendation with reversal evidence, participant stances, and feedback handoff. | Includes candidate options, trade-off rows, stances, and disposition indicator. Never records binding approval from browser clicks; leaves decision recording to `discussion`. | `Sheet presents Decision`; `Decision binds Target`; `Decision opens Feedback`; `Decision tracks Discussion`. | Candidate option list and disposition state; missing options render an explicit `gate-incomplete` warning. | `disposition="open\|accepted\|overturned"`, `recommendedOptionId="opt-strict"`, `optionCount=2` |
| **`Comparison`** | A balanced split view aligning a live render, baseline, or prose diff beside its paired source representation. | Present equal-width inspection across live parameter renders, before-and-after baselines, or prose diffs paired with syntax-highlighted source code. | Includes preview or diff pane, optional live parameter controls, and syntax-highlighted code pane. Leaves source edits to owning domain workflows. | `Sheet presents Comparison`; `Comparison binds Target`; `Comparison selects Target`. | Paired render/diff inputs and source snippet; missing source renders an explicit `source-unavailable` frame. | `mode="live-param\|before-after\|prose-diff"`, `language="typescript"`, `previewKind="svg-card"` |
| **`Specimen Sheet`** | A tiered visual gallery displaying atomic units, composed components, or runtime variants on switchable neutral grounds. | Showcase three-tier visual hierarchies and multi-runtime variants with provenance on `light`, `dark`, or `checker` grounds plus gap-reporting handoff. | Includes tier rows, ground switcher, runtime variant tiles, and feedback trigger. Leaves gap storage to session records displayed on `Issues`. | `Sheet presents Specimen Sheet`; `Specimen Sheet displays Provenance`; `Specimen Sheet binds Target`; `Specimen Sheet opens Feedback`. | Local visual asset paths or inline SVG specimens; missing image renders `asset-unavailable` and fails asset verification. | `tiers=["atomic","composition","in-content"]`, `grounds=["light","dark","checker"]`, `supports25D=false` |
| **`Register`** | A client-side filterable architectural table indexing verification, issue, or coverage records via pinpoint status glyphs. | Own client-side facet filtering, instant text search, column sorting, tabular counts, severity meters, and row selection across ledger records. | Includes filter bar, sortable columns, severity meters, and row selection hooks for `ledger` sections (`verification`, `issues`, `coverage`). Leaves Plan delivery matrices to `task-graph`, ontology matrices to `ontology-table`, verdicts to `review-verdicts`, and mirror/diff views to `parity`, and leaves authoritative states to each source owner. | `Sheet presents Register`; `Summary Strip filters Register`; `Register binds Target`; `Register selects Target`. | Typed row records for the selected variant; verification rows must never render unrun checks with ok status. | `variant="verification\|issues\|coverage"`, `filterMode="client-side"`, `sortable=true` |

## 6. Records and Assets Ontology (3 Records, 2 Assets)

| Category | Unit | Definition | Responsibility | Boundary | Directed Relations | Dependencies and Failure Mode | Properties |
|---|---|---|---|---|---|---|---|
| **Record** | **`Target`** | A stable revision-scoped identity record binding one inspectable element to its source anchor. | Guarantee deterministic kebab-case `targetId` stability across edits, sheet renumbering, sorting, or filtering, supplying optional ontology and quote fallback. | Includes required identity keys plus optional anchor, ontology, relation, IO, and status metadata. Leaves user comment text to `Feedback Request`. | `Target identifies Page, Sheet, Sheet View element`; `Inspector displays Target`; `Feedback Request addresses Target`. | Deterministic ID assignment across revisions; moved lines preserve `targetId` and flag `source-moved`. | `targetId="billing-retry-guard"`, `pageId="design-billing"`, `artifactId="src/billing/retry.ts"`, `kind="node"`, `label="Idempotent Retry Guard"` |
| **Record** | **`Provenance`** | An attribution record stating whether runtime, model, effort, or commit metadata came from launcher attestation. | Distinguish launcher-verified attribution from unverified or absent metadata so snapshots never fabricate authorship. | Includes `runtime`, `model`, `effort`, `commit`, `rev`, `date`, and `verified` flag. Leaves upstream log collection to Phase 1 assembly. | `Top Bar displays Provenance`; `Title Block reads Provenance`; `Specimen Sheet displays Provenance`; `Register displays Provenance`. | Launcher or session attribution fields; absent values emit explicit `unverified` or `unavailable`. | `runtime="codex"`, `model="verified-model"`, `effort="high"`, `commit="9f3c21a"`, `verified=true` |
| **Record** | **`Feedback Request`** | A structured target-addressed change payload exported from browser drafts for manager ingestion across revisions. | Carry immutable origin metadata (`commentId`, `rev`, `artifactId`, `targetId`, `intent`, `quote`, `requestText`) through export and cross-revision reconciliation. | Includes standalone exported draft fields and snapshot `feedbackDispositions[]` outcome fields. Leaves issue logging or design changes to the manager and domain workflows. | `Feedback exports Feedback Request`; `Feedback Request addresses Target`; `Manager reconciles Feedback Request into Revision`. | Valid `sessionId`, `topicId`, `rev`, and `targetId`; removed targets require `reAnchorNeeded=true` with preserved `quote`. | `commentId="cmt-001"`, `rev="r1"`, `intent="change"`, `disposition="resolved"`, `resolvedInRev="r2"` |
| **Asset** | **`Style System`** | The shared monochrome drafting stylesheet governing visual tokens across every Workbench snapshot. | Own warm drafting ground, opaque paper sheets, ink rules, color quarantine rules, typography scale, depth planes, dark-mode specular rim, and reduced-motion styles. | Includes `assets/workbench.css` custom properties and layout classes. Leaves bundled font binaries out of the plugin so system fallbacks work offline. | `Workbench ships Style System`; `Style System styles Shell, Title Block, Sheet, Summary Strip, Sheet Views`. | Linked `workbench.css` (and optional snapshot-local `fonts.css`); missing optional fonts fall back cleanly to system sans and mono stacks. | `themeModes=["light","dark"]`, `chromePalette="monochrome"`, `colorQuarantine=["brand-icons","semantic-glyphs"]`, `fontMode="system-fallback\|optional-local"` |
| **Asset** | **`Icon Sprite`** | The build-validated inline SVG symbol registry supplying monochrome interface icons or unmodified official brand marks. | Deliver `file://`-safe `24x24` `<symbol>` definitions with strict `wb-ico-` and `brand-` prefixes and paired upstream license provenance. | Includes `assets/ui-icons-sprite.svg` plus snapshot brand symbols and `assets/LICENSES.md`. Rejects nested symbols and non-`24x24` viewBoxes. | `Workbench ships Icon Sprite`; `Navigation uses Icon Sprite`; `Top Bar uses Icon Sprite`; `Diagram uses Icon Sprite`; `Specimen Sheet uses Icon Sprite`. | Valid inline `<symbol>` geometry and `LICENSES.md`; verifier fails build on nested symbols or invalid prefixes. | `uiPrefix="wb-ico-"`, `brandPrefix="brand-"`, `symbolBox="0 0 24 24"`, `nestedSymbols=false` |

## 7. Embedded Snapshot JSON Contract

Every Workbench HTML document embeds its complete revision payload inside one script element. The v2 schema is
backward-compatible with all ten v1 section kinds while adding Drafting Sheet fields (`pageCode`, `status`,
`summaryStrip`, `sheetNo`, `caption`, `"sheet-index"`, `chartKind`, `scenarios`, `stepStrip`, `legend`,
`optionSvg`). The example below validates cleanly under `scripts/verify_workbench.py` with zero errors:

```html
<script id="wb-snapshot-data" type="application/json">
{
  "schemaVersion": "2.0.0",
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
              "title": "Sheet Index",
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
          "pageId": "plan",
          "kind": "plan",
          "pageCode": "P",
          "status": "Draft",
          "title": "Plan",
          "sections": []
        },
        {
          "pageId": "verification",
          "kind": "verification",
          "pageCode": "V",
          "status": "Draft",
          "title": "Verification",
          "sections": [
            {
              "id": "sec-r1-ver-ledger",
              "sheetNo": "V1",
              "title": "Test Tiers",
              "kind": "ledger",
              "targetId": "verification",
              "ledger": {
                "ledgerId": "ledger-r1-ver",
                "title": "Test Tiers",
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
        },
        {
          "pageId": "issues",
          "kind": "issues",
          "pageCode": "I",
          "status": "Draft",
          "title": "Issues",
          "sections": []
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
        "plan": {
          "targetId": "plan",
          "pageId": "plan",
          "artifactId": "page:plan",
          "kind": "page",
          "label": "Plan"
        },
        "verification": {
          "targetId": "verification",
          "pageId": "verification",
          "artifactId": "page:verification",
          "kind": "page",
          "label": "Verification"
        },
        "issues": {
          "targetId": "issues",
          "pageId": "issues",
          "artifactId": "page:issues",
          "kind": "page",
          "label": "Issues"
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
          "pageId": "verification",
          "artifactId": "tests/billing/retry.test.ts",
          "kind": "check",
          "label": "Unit and Concurrency Suite",
          "status": "failed"
        },
        "chk-retry-soak": {
          "targetId": "chk-retry-soak",
          "pageId": "verification",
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
          "attentionCount": 0,
          "summaryStrip": [
            {
              "id": "cl-checks",
              "label": "Checks",
              "items": [
                { "label": "Passed", "value": 42, "tone": "ok", "glyph": "✓" },
                { "label": "Not Run", "value": 1, "tone": "neutral" }
              ]
            },
            {
              "id": "cl-decisions",
              "label": "Decisions",
              "items": [
                { "label": "Accepted", "value": 1, "tone": "ok", "glyph": "✓" },
                { "label": "Open", "value": 0, "tone": "neutral" }
              ]
            },
            {
              "id": "cl-issues",
              "label": "Issues",
              "items": [
                { "label": "Blockers", "value": 0, "tone": "ok", "glyph": "✓" },
                { "label": "Deferred", "value": 0, "tone": "neutral" }
              ]
            }
          ],
          "sections": [
            {
              "id": "sec-sheet-index",
              "sheetNo": "01",
              "title": "Sheet Index",
              "kind": "sheet-index",
              "targetId": "overview",
              "caption": "Every drafting sheet indexed by readiness for revision r2.",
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
                          { "sheetNo": "S1", "title": "Lock Mode", "targetId": "gate-lock-mode" }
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
                          { "sheetNo": "P1", "title": "Delivery Graph", "targetId": "task-retry-lock" }
                        ]
                      },
                      {
                        "pageId": "verification",
                        "pageCode": "V",
                        "title": "Verification",
                        "readiness": "draft",
                        "sections": [
                          { "sheetNo": "V1", "title": "Test Tiers", "targetId": "chk-retry-unit" }
                        ]
                      }
                    ]
                  },
                  {
                    "id": "grp-issues",
                    "label": "Issues",
                    "entries": [
                      {
                        "pageId": "issues",
                        "pageCode": "I",
                        "title": "Issues",
                        "readiness": "ready",
                        "sections": [
                          { "sheetNo": "I1", "title": "Issue Register", "targetId": "issues" }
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
              "id": "sec-gate-lock",
              "sheetNo": "S1",
              "title": "Lock Mode",
              "kind": "decision-gate",
              "targetId": "gate-lock-mode",
              "caption": "Strict atomic lock accepted to prevent duplicate payment capture.",
              "gate": {
                "gateId": "gate-lock-mode",
                "targetId": "gate-lock-mode",
                "title": "Lock Mode",
                "prompt": "Choose how concurrent requests sharing one idempotency key behave.",
                "disposition": "accepted",
                "recommendedOptionId": "opt-strict",
                "options": [
                  {
                    "optionId": "opt-strict",
                    "label": "Strict Atomic Lock",
                    "summary": "Reject concurrent duplicates with 409 while the first attempt runs.",
                    "optionSvg": "<svg viewBox=\"0 0 180 48\" xmlns=\"http://www.w3.org/2000/svg\"><rect x=\"4\" y=\"10\" width=\"64\" height=\"28\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.25\"/><text x=\"36\" y=\"28\" text-anchor=\"middle\" font-size=\"10\" fill=\"currentColor\">Lock</text><line x1=\"68\" y1=\"24\" x2=\"110\" y2=\"24\" stroke=\"currentColor\" stroke-width=\"1.25\"/><rect x=\"110\" y=\"10\" width=\"64\" height=\"28\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.25\"/><text x=\"142\" y=\"28\" text-anchor=\"middle\" font-size=\"10\" fill=\"currentColor\">Charge</text></svg>",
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
              "title": "Delivery Graph",
              "kind": "task-graph",
              "targetId": "plan",
              "caption": "Single milestone completed and verified on commit 9f3c21a.",
              "graph": {
                "graphId": "graph-retry",
                "title": "Delivery Graph",
                "planningMode": "planned",
                "milestones": [
                  { "milestoneId": "ms-guard", "label": "Retry Guard" }
                ],
                "tasks": [
                  {
                    "taskId": "task-retry-lock",
                    "targetId": "task-retry-lock",
                    "milestoneId": "ms-guard",
                    "title": "Enforce strict lock in RetryGuard",
                    "status": "done",
                    "dependsOn": [],
                    "receiptCommit": "9f3c21a"
                  }
                ]
              }
            }
          ]
        },
        {
          "pageId": "verification",
          "kind": "verification",
          "pageCode": "V",
          "status": "Current",
          "title": "Verification",
          "attentionCount": 0,
          "sections": [
            {
              "id": "sec-ver-ledger",
              "sheetNo": "V1",
              "title": "Test Tiers",
              "kind": "ledger",
              "targetId": "verification",
              "caption": "Unit concurrency suite passed; staging soak remains explicitly unrun.",
              "ledger": {
                "ledgerId": "ledger-ver",
                "title": "Test Tiers",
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
            }
          ]
        },
        {
          "pageId": "issues",
          "kind": "issues",
          "pageCode": "I",
          "status": "Current",
          "title": "Issues",
          "attentionCount": 0,
          "sections": [
            {
              "id": "sec-issues-ledger",
              "sheetNo": "I1",
              "title": "Issue Register",
              "kind": "ledger",
              "targetId": "issues",
              "ledger": {
                "ledgerId": "ledger-issues",
                "title": "Issue Register",
                "variant": "issues",
                "rows": []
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
        "plan": {
          "targetId": "plan",
          "pageId": "plan",
          "artifactId": "page:plan",
          "kind": "page",
          "label": "Plan"
        },
        "verification": {
          "targetId": "verification",
          "pageId": "verification",
          "artifactId": "page:verification",
          "kind": "page",
          "label": "Verification"
        },
        "issues": {
          "targetId": "issues",
          "pageId": "issues",
          "artifactId": "page:issues",
          "kind": "page",
          "label": "Issues"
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
        "gate-lock-mode": {
          "targetId": "gate-lock-mode",
          "pageId": "design-billing",
          "artifactId": "design:lock-mode",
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
          "status": "ok"
        },
        "chk-retry-unit": {
          "targetId": "chk-retry-unit",
          "pageId": "verification",
          "artifactId": "tests/billing/retry.test.ts",
          "kind": "check",
          "label": "Unit and Concurrency Suite",
          "status": "passed"
        },
        "chk-retry-soak": {
          "targetId": "chk-retry-soak",
          "pageId": "verification",
          "artifactId": "tests/billing/soak.test.ts",
          "kind": "check",
          "label": "Staging Soak Suite",
          "status": "not run"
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
| `schemaVersion` | string | Semantic version string (`"2.0.0"`, backward-compatible with `"1.0.0"`). |
| `sessionId` | string | Exact caller-supplied session identifier. |
| `topicId` | string | Exact Cowork topic identifier or Workflow session scope identifier. |
| `projectTitle` | string | Concise noun-phrase title for the session's product or project. |
| `activeRev` | string | Must match one `revisions[].revId` entry and root `data-rev`. |
| `revisions[]` | array | Non-empty ordered list of revision records (`revId`, `label`, `commit`, `generatedAt`, optional `provenance`, `summary`, `pages`, `targets`, `feedbackDispositions`). |
| `revisions[].summary` | object | Revision summary carrying `pinnedGoal`, `goalStatus`, `deltaSinceRev`, `verificationTotals`, `delta[]`, `readiness[]`, and `highlights[]`. |
| `revisions[].pages[]` | array | Single-source navigation registry (`pageId`, `kind`, `title`, optional `pageCode`, `status`, `summaryStrip`, `sections[]`) matching every rendered `[data-wb-page="<pageId>"]`. |
| `revisions[].targets` | object | `Record<string, TargetRecord>` keyed by `targetId` matching every rendered `[data-wb-target="<targetId>"]` plus page-level targets (`overview`, etc.). |
| `revisions[].feedbackDispositions[]` | array | Reconciled feedback entries processed into this revision (`[]` on `r1`), preserving prior revisions' `commentId` records immutably. |

### v2 Drafting Sheet Fields (`PageData`, `PageSection`, `Diagram`, `Decision`)

| Interface | Optional v2 Field | Type and Role |
|---|---|---|
| `PageData` | `pageCode` | `string` — short architectural code for the `Title Block` `PAGE` cell (e.g., `"Index"`, `"D1"`, `"P"`, `"V"`, `"I"`). |
| `PageData` | `status` | `string` — page readiness label for the `Title Block` `STATUS` cell (e.g., `"Draft"`, `"Ready"`, `"Current"`). |
| `PageData` / `PageSection` | `summaryStrip` | `SummaryStripCluster[]` — `3–4` ruled monochrome clusters (`{ id?, label, value?, items?: SummaryStripItem[], filterKey?, filterValue?, targetLedgerId?, targetVariant?, severityLevel? }`). |
| `SummaryStripCluster` / `SummaryStripItem` | `targetLedgerId` / `targetVariant` | `targetLedgerId?: string` and `targetVariant?: "verification" \| "issues" \| "coverage"` (`LedgerTableSpec["variant"]`) — routes click-to-filter actions to a specific `Register` ledger or variant on the page. |
| `PageSection` | `sheetNo` | `string` — boxed monospace `.wb-sno` code (`"01"`, `"S1"`, `"T1"`, `"P1"`, `"V1"`, `"I1"`) stored independently from `title` and `id`. |
| `PageSection` | `caption` | `string` — optional `<= 1` sentence caption rendered in `.wb-cap` beneath the sheet body. |
| `FigureDiagramSpec` | `chartKind` | `FigureChartKind` (`"pipeline" \| "stacked-bars" \| "rate-scope"`) — optional chart layout mode (omit for standard orthogonal architecture, flow, or operations figures). |
| `FigureDiagramSpec` | `scenarios` | `FigureScenario[]` — optional scenario tabs (`{ id, label, steps, stepStrip? }`) for multi-scenario operations diagrams. |
| `FigureDiagramSpec` | `stepStrip` | `FigureStepStripItem[]` — optional numbered horizontal step strip (`{ num, title, guard?, branchLabel?, targetId?, stepIndex? }`) synchronized with `.wb-tp` playback. |
| `FigureDiagramSpec` | `legend` | `FigureLegendItem[]` — optional inline monochrome or semantic legend keys (`{ label, kind?, swatch? }`). |
| `DecisionOption` | `optionSvg` / `previewSvg` | `string` — optional miniature inline SVG diagram comparing candidate topologies at equal scale. |

### Structured Verification Counts and Deep-Link Routing

- **Structured verification counts:** Every verification tier receipt carries
  `counts: { executed, passed, failed, notRun, inconclusive }` where `executed = passed + failed + inconclusive`
  and unrun tests stay in `notRun`. Populate `revisions[].summary.verificationTotals` with the exact sum across
  verification tier receipts so `Summary Strip` clusters and `Register` rows never contradict one another.
- **Deep-link hash format:** Route every browser view and manager handoff link with
  `#rev=<revId>&page=<pageId>&target=<targetId>` (omitting `&target=<targetId>` when opening a page without a
  selected target).

### Canonical `PageSection` Kinds (11 Backward-Compatible Kinds)

Every entry in `revisions[].pages[].sections[]` shares `{ id, title, kind, targetId?, sheetNo?, caption? }` and
selects one of eleven typed payloads in `engine/src/types.ts`:

| `kind` | Payload Field(s) | Sheet View / Purpose |
|---|---|---|
| `sheet-index` | `index` (`SheetIndexSpec`) or `groups` (`SheetIndexGroup[]`) | Multi-column architectural index listing numbered sheets with readiness glyphs (`●`/`◑`/`◌`) and page/target jumps. |
| `overview-summary` | *(reads `revision.summary`)* | Pinned goal, `verificationTotals`, revision delta, readiness, and summary highlights. |
| `figure` | `diagram` (`FigureDiagramSpec`) | `Diagram` (orthogonal node/edge drawing or `chartKind`: `pipeline \| stacked-bars \| rate-scope`) with containers, nodes, edges, optional `scenarios`, `stepStrip`, and `legend`. |
| `decision-gate` | `gate` (`DecisionGateSpec`) | `Decision` comparing candidate options (`optionSvg`/`previewSvg`, trade-offs, recommendation, `stances[]`) against `disposition`. |
| `parity` | `parity` (`ParityPanelSpec`) | `Comparison` aligning `live-param`, `before-after`, or `prose-diff` views beside monochrome syntax-highlighted source code. |
| `specimen-grid` | `grid` (`SpecimenGridSpec`) | `Specimen Sheet` presenting three-tier visual hierarchies and `runtimeComparisons[]` on `light \| dark \| checker` grounds. |
| `task-graph` | `graph` (`TaskGraphSpec`) | Acyclic milestone dependency `Diagram` paired with synchronized keyboard delivery matrix (`milestones[]`, `tasks[]`, `planningMode`). |
| `ledger` | `ledger` (`LedgerTableSpec`) | `Register` (`variant`: `verification \| issues \| coverage`) with client-side facets, sorting, 3-bar severity meters, and counts. |
| `ontology-table` | `rows` (`OntologyRowSpec[]`) | Six-field Ontology table section linking each unit row to a registered `targetId`. |
| `review-verdicts` | `verdicts` (`ReviewVerdictSpec[]`), `subjectCommit?` | Independent review verdict section (`ACCEPT`, `REVISE`, `REJECT`, `INCONCLUSIVE`, `stale-needs-rerun`) and findings. |
| `prose` | `blocks` (`ProseBlockSpec[]`) | Concise fallback specification blocks with source anchors when no figure or register applies. |

## 8. Canonical `Target` Fields

Store targets in `revisions[].targets` as a `targetId`-keyed object map (`Record<string, TargetRecord>`) where
every map key strictly equals its record's `targetId`. Always register page-level targets (`overview`,
`design-*`, `plan`, `verification`, `issues`) alongside stage targets so page-level feedback always resolves to a
valid `TargetRecord`.

### Required Fields

| Field | Type | Contract |
|---|---|---|
| `targetId` | string | Unique, deterministic kebab-case slug preserved across revisions; must match the map key. |
| `pageId` | string | Owning page identifier matching `revisions[].pages[].pageId`. |
| `artifactId` | string | Stable identifier for the underlying file, page, spec, asset, or check suite. |
| `kind` | string | Target category (`page`, `node`, `sheet`, `gate`, `task`, `check`, `specimen`, `issue`, `component`). |
| `label` | string | Concise display name shown in the stage, search index, and `Inspector`. |

### Optional Fields

| Field | Type | Contract |
|---|---|---|
| `sourcePath` | string | Repo- or session-relative path to the authoritative source record. |
| `sourceLine` | number | 1-based line number when line-addressable. |
| `quote` | string | Short verbatim excerpt or region summary used to re-anchor if lines shift. |
| `ontology` | object | Six-field `OntologyFields` (`definition`, `responsibility`, `boundary`, `relations`, `dependencies`, `properties`). |
| `relations` | array | Directed `TargetRelation[]` edges (`verb`, optional `direction` `"in" \| "out" \| "bi"`, optional `targetId`, `label`). |
| `status` | string | Status or domain state mapped to pinpoint semantic glyph classes (`.wb-status-*`). |
| `io` | object | `TargetIO` contract summary (`inputs?: string[]`, `outputs?: string[]`, `guards?: string[]`). |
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
| `intent` | string | Draft + Disposition | Exact enum: `change`, `clarify`, `approve-candidate`, or `harvest-gap`. |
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

- **Pinpoint semantic glyph mapping:** Map every displayed state consistently across
  [Workbench Craft Contract](craft-contract.md) and runtime renderers without tinting surrounding card fills:
  - `.wb-status-ok` (`✓`): `passed`, `ok`, `resolved` (plus `accepted`, `done`, `ready`, `fixed`).
  - `.wb-status-wait` (`○`/`△`): `pending`, `in-progress`, `wait` (plus `open`, `queued`, `received`, `copied`,
    `re-anchor-needed`).
  - `.wb-status-stop` (`◇`/`×`): `failed`, `blocked`, `stop`, `stale-needs-rerun` (plus `blocker`, `overturned`,
    `reject`).
  - `.wb-status-neutral` (monochrome): `not run`, `inconclusive`, `neutral`, `deferred` (plus `skipped`,
    informational states).
- **Strict verification check statuses:** `passed`, `failed`, `not run`, and `inconclusive` (with commit-mismatched
  receipts downgraded to `stale-needs-rerun`). Never report unrun or discovered-only checks as `passed`.
- **Decision `disposition` enum:** `open`, `accepted`, or `overturned`.
- **Feedback `intent` enum:** `change`, `clarify`, `approve-candidate`, or `harvest-gap`.
- **Issue `Register` categories:** `Missing Capability`, `Design`, `Implementation`, `Defect`, `Domain Coupling`,
  and `Documentation`, partitioned strictly into **Blockers** (user-visible or go-live gates) vs. **Deferred
  Backlog**, with monochrome 3-bar severity meters (`low` = 1 bar, `medium` = 2 bars, `high`/`blocker` = 3 bars).
- **Missing-data honesty tokens:** `goal-unrecorded`, `unverified`, `unavailable`, `asset-unavailable`, and
  `source-moved`. Never substitute synthetic defaults for absent session records.
