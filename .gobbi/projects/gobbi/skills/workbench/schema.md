# Workbench Schema and Ontology Contract

This contract is the single owner of the six-field [Ontology](../ontology/SKILL.md) definitions for the Workbench
system, its five canonical pages, and its fifteen canonical components, together with the embedded snapshot JSON
schema, `Addressable Target` contract, and `Feedback Drawer` round-trip payload.

## 1. System-Level Ontology

### `Workbench` (System Unit)

| Field | Specification |
|---|---|
| **Definition** | A cross-domain Gobbi operation skill that builds interactive revision-scoped HTML workspaces for inspecting session work through addressable feedback round-trips. |
| **Responsibility** | Assemble caller-supplied session sources into a verified interactive snapshot with stable addressable targets, enforce web design-engineering craft standards, and reconcile returned user feedback against source revisions. |
| **Boundary** | Includes snapshot assembly, HTML/CSS/TypeScript rendering, official icon sprite validation, target addressing, feedback payload formatting, and revision reconciliation. Hides internal bundle compilation and browser state persistence. Leaves design decisions to `discussion`, domain artifact creation to `coding`/`authoring`/`design`, verdicts to `review`, and session lifecycle or commit authority to `cowork`/`workflow`. |
| **Relations** | `invoked by <-` `cowork`, `workflow` (via manager); `projects ->` artifacts owned by `coding`, `authoring`, `design`; `hands off user choices ->` `discussion`; `displays verdicts from <-` `review`; `conforms to ->` `ontology`, `principles`, `gobbi-skill`; `composes ->` `Workbench Shell`, five canonical `Page` kinds, `Design System`, `Official Icon Sprite`, `Feedback Drawer`. |
| **Dependencies** | (1) Caller-supplied `sessionId`, `topicId`, `revId`, and exact source paths—without explicit paths, directory scanning can select the wrong Cowork topic or miss Workflow receipts; (2) Precompiled classic JavaScript bundle plus local fonts and sprite—if missing or loaded via module scripts on `file://`, browser `CORS` blocks interactivity; (3) Authoritative stage records and verification receipts—if absent or stale, the snapshot must show `unavailable`, `not run`, or `stale-needs-rerun`. |
| **Properties** | `skillType="operation"`, `canonicalPath=".gobbi/projects/gobbi/skills/workbench/SKILL.md"`, `defaultOutputRoot="<session-or-topic>/tmp/workbench/rev-NN/"`, `deliveryMode="disk-snapshot"`, `supportedDomains=["coding","authoring","design"]`, `supportedRuntimes=["claude","codex","antigravity","cursor","grok"]`. |

## 2. Page-Level Ontology (5 Canonical Pages)

Every Workbench organizes views by product rather than session process across five canonical page kinds:

| Page | Definition | Responsibility | Boundary | Directed Relations | Dependencies and Failure Mode | Example Properties |
|---|---|---|---|---|---|---|
| **`Overview Page`** | The entry view summarizing a snapshot's goal readiness alongside its pending decisions. | Orient the user to the pinned Original Goal, ready vs. unready status, delta since the previous revision, and open user gates. | Includes pinned Goal, revision delta summary, product readiness, and jump cards to pending Decision Gates or Blockers. Leaves deep specs to `Design`, graphs to `Plan`, checks to `Verification`, and full backlog to `Issues`. | `hosted by <-` `Workbench Shell`; `links to ->` all other pages; `embeds summary of ->` `Decision Gate Card`, `Evidence & Ledger Table`. | Original Goal and revision metadata; if missing, renders `goal-unrecorded` warning instead of inventing a goal. | `pageId="overview"`, `deltaSinceRev="r1"`, `openDecisionCount=3`, `blockerCount=1` |
| **`Design Page`** | A product-organized specification view presenting architecture, content structure, visual assets, or ideation options for one domain area. | Let the user inspect structure or behavior and compare ideation options with generous figure room and addressable parts. | Includes diagrams, six-field Ontology and commonality tables, module maps, information architecture drafts, three-tier asset grids, multi-runtime variants, code-to-parameter parity, and Decision Gates. Hides task schedules and check runs. | `hosted by <-` `Workbench Shell`; `instantiated per product area in <-` `Fixed Navigation Rail`; `composes ->` `Decision Gate Card`, `Interactive Figure Stage`, `Spec & Code Parity Panel`, `Asset Specimen Grid`. | Domain sources and asset paths; missing assets render an explicit `asset-unavailable` diagnostic slot citing `sourcePath`. | `pageId="design-billing"`, `productArea="Billing"`, `domains=["coding","authoring"]` |
| **`Plan Page`** | A goal-anchored delivery view mapping milestone dependencies to task specifications with current execution receipts. | Answer where delivery stands, what depends on what, what runs in parallel, and how each task or component is built. | Includes Goal progress bar, coarse product milestones, interactive dependency graph plus keyboard matrix, select-to-view task specs, and receipt timestamps. For small Cowork topics without Planning, shows Topic Contract and marks Planning skipped. | `hosted by <-` `Workbench Shell`; `composes ->` `Task & Coverage Graph`, `Spec & Code Parity Panel`, `Provenance Stamp`; `links to ->` `Design Page`, `Verification Page`. | Plan Task Graph or Topic Contract plus receipts; stale receipts show an explicit `as-of` commit banner. | `pageId="plan"`, `planningMode="planned"`, `completedTasks=5`, `totalTasks=7` |
| **`Verification Page`** | A revision-scoped evidence view reporting executed verification checks alongside independent review verdicts. | Prove whether the frozen revision meets the agreed Goal through non-gameable checks, benchmarks, render proofs, and independent review findings. | Includes ready vs. unready vs. Goal matrix, test-tier and test-mirror tables, authoring or design render checks, and per-reviewer verdict cards. Never marks unrun tests as `passed`. Leaves open triage to `Issues Page`. | `hosted by <-` `Workbench Shell`; `composes ->` `Evidence & Ledger Table`, `Spec & Code Parity Panel`, `Provenance Stamp`; `references <-` `review`; `harvests into ->` `Issues Page`. | Frozen commit hash, check outputs, and review reports; commit mismatch automatically downgrades verdicts to `stale-needs-rerun`. | `pageId="verification"`, `subjectCommit="9f3c21a"`, `passed=142`, `notRun=1`, `reviewVerdict="REVISE"` |
| **`Issues Page`** | A cross-revision ledger cataloging unresolved blockers alongside deferred gaps by typed category. | Provide one honest, searchable, filterable inventory separating user-visible blockers from deferred backlog items. | Includes typed gap ledger rows, facet filters, search, sort, `file:line` source links, and concept-vs-build harvested gaps. | `hosted by <-` `Workbench Shell`; `composes ->` `Evidence & Ledger Table`, `Addressable Target`; `links to ->` `Design Page`, `Verification Page`; `receives from <-` `Asset Specimen Grid`, `Feedback Drawer`. | Verified issue and gap records; shifted `file:line` anchors keep the issue identifier and flag `source-moved`. | `pageId="issues"`, `totalOpen=24`, `blockers=2`, `deferred=22` |

## 3. Component-Level Ontology (15 Canonical Components)

### Shell and Shared Infrastructure (1–4)

| # | Component | Definition | Responsibility | Boundary | Directed Relations | Dependencies and Failure Mode | Key Properties |
|---|---|---|---|---|---|---|---|
| 1 | **`Workbench Shell`** | The persistent viewport container framing fixed chrome around the active stage view for one session snapshot. | Reserve non-overlapping geometry for fixed rail, top utility bar, stage, inspector, and feedback drawer; manage focus, deep hash routes, and missing-target recovery. | Includes `.wb-shell` layout grid, deep-link routing (`#rev=<revId>&page=<pageId>&target=<targetId>`), and keyboard shortcuts. Leaves page payloads to canonical Pages. | `composed by <-` `Workbench`; `hosts ->` `Fixed Navigation Rail`, `Utility Bar`, five `Page` kinds, `Inspector Drawer`, `Feedback Drawer`. | Snapshot JSON script and classic engine bundle; missing script displays static fallback notice. | `rootClass=".wb-shell"`, `attrs=["data-theme","data-rail-collapsed","data-inspector-open","data-feedback-open","data-rev"]` |
| 2 | **`Design System`** | The shared visual token layer standardizing monochrome chrome, purposeful accents, typography, stroke weights, elevation planes with accessible motion curves. | Own `oklch` neutral ramp, single focal accent, semantic status tokens, type scale, `ISO 128` strokes, concentric radii, four-plane depth stack, and reduced-motion rules. | Includes CSS custom properties and utility classes in `assets/workbench.css`. Hides theme-specific calculations behind semantic tokens. | `composed by <-` `Workbench`; `styles ->` `Workbench Shell` and all Stage components. | Zero-dependency `assets/workbench.css` plus optional local `fonts.css`; missing optional fonts fall back to system sans/mono cleanly. | `accentCount=1`, `planes=4`, `statusClasses=[".wb-status-ok",".wb-status-wait",".wb-status-stop",".wb-status-neutral"]` |
| 3 | **`Official Icon Sprite`** | A build-validated inline SVG symbol registry supplying unmodified upstream brand marks alongside licensed interface icons with provenance. | Deliver `file://`-safe, optically normalized `24x24` `<symbol>` definitions with build-time validation, grayscale-quiet vs. active-color styling, and paired `LICENSES.md`. | Includes `assets/ui-icons-sprite.svg` and per-snapshot brand symbols. Rejects nested symbols and mismatched `viewBox` boxes. | `composed by <-` `Workbench`; `used by <-` `Fixed Navigation Rail`, `Utility Bar`, `Interactive Figure Stage`, `Asset Specimen Grid`. | Valid `<symbol>` geometry and `LICENSES.md`; verifier fails build on nested symbol or missing `24x24` `viewBox`. | `uiPrefix="wb-ico-"`, `brandPrefix="brand-"`, `viewBox="0 0 24 24"` |
| 4 | **`Provenance Stamp`** | A compact attribution badge surfacing launcher-verified runtime, model, effort, commit, or revision metadata on any displayed artifact. | Distinguish verified attribution from unverified or missing provenance without fabricating fields. | Includes compact badge markup and tooltip/detail copy. Leaves verification of upstream logs to Phase 1 assembly. | `composed by <-` `Utility Bar`, `Plan Page`, `Verification Page`, `Asset Specimen Grid`. | Launcher or session attribution metadata; missing fields render explicit `unverified` or `unavailable`. | `fields=["runtime","model","effort","commit","generatedAt"]`, `freshness="as-of\|live\|stale"` |

### Fixed Navigation (5–6)

| # | Component | Definition | Responsibility | Boundary | Directed Relations | Dependencies and Failure Mode | Key Properties |
|---|---|---|---|---|---|---|---|
| 5 | **`Fixed Navigation Rail`** | A viewport-locked primary menu organizing product views with active section tracking across every desktop or mobile screen size. | Keep navigation permanently fixed via collapsible desktop rail (`248px`/`56px` at `>= 768px`) plus fixed narrow bar and drawer (`< 768px`), single-source registry, live scroll-spy, and attention counts. | Includes `.wb-rail`, collapse toggle, section anchors, and badge counts. Leaves global search and theme controls to `Utility Bar`. | `hosted by <-` `Workbench Shell`; `navigates ->` all five `Page` kinds; `reads <-` `Official Icon Sprite`. | Snapshot `pages[]` registry; empty page list stops verification in Phase 2. | `hook=".wb-rail"`, `desktopWidths=["248px","56px"]`, `breakpoint="768px"` |
| 6 | **`Utility Bar`** | A fixed top header surfacing active session context, snapshot freshness, search, theme control beside the feedback trigger. | Provide a fixed `48px` frosted bar (`backdrop-filter: blur(12px)`) with breadcrumb, `Provenance Stamp`, `Cmd+K` search trigger, Light/Dark/System toggle, and Feedback Drawer button with draft count. | Includes `.wb-topbar` controls and quick-jump modal trigger. Leaves page-level filter chips to stage tables. | `hosted by <-` `Workbench Shell`; `embeds ->` `Provenance Stamp`; `toggles ->` `Feedback Drawer`, `Fixed Navigation Rail`. | Active revision metadata and theme storage; defaults safely to system theme if `localStorage` is blocked. | `hook=".wb-topbar"`, `height="48px"`, `shortcut="Cmd+K"` |

### Stage Content (7–14)

| # | Component | Definition | Responsibility | Boundary | Directed Relations | Dependencies and Failure Mode | Key Properties |
|---|---|---|---|---|---|---|---|
| 7 | **`Addressable Target`** | A stable revision-scoped identity contract binding any inspectable visual node, section, task, check, or row to its source record. | Supply canonical `targetId`, label, `sourcePath:sourceLine`, ontology fields, and quote fallback that survive sorting, filtering, and regeneration. | Includes `[data-wb-target="<targetId>"]` bindings and `targetId`-keyed object map entries in `revisions[].targets`. Leaves feedback text to `Feedback Drawer`. | `referenced by <-` all stage components, `Inspector Drawer`, `Feedback Drawer`, `Issues Page`. | Deterministic ID generation and source anchors; moved lines trigger `source-moved` while keeping `targetId`. | `hook="[data-wb-target]"`, `requiredFields=5`, `optionalFields=9` |
| 8 | **`Decision Gate Card`** | A visual-first comparison block presenting one consequential choice through candidate options, participant stances, explicit trade-offs alongside its recorded disposition. | Show previews, `Pros`/`Cons`, recommendation plus reversal evidence, participant stances, and one-click handoff into `Feedback Drawer` without treating clicks as binding approval. | Includes option cards, recommendation badge, and disposition tag. Leaves authoritative decision recording to `discussion`. | `composed by <-` `Overview Page`, `Design Page`; `hands off critique ->` `Feedback Drawer`; `tracks ->` `discussion`. | Recorded option set and recommendation; missing options render `gate-incomplete` warning. | `disposition="open\|accepted\|overturned"`, `optionFields=["label","recommended","pros","cons"]` |
| 9 | **`Interactive Figure Stage`** | A generous-width SVG diagram canvas rendering interactive orthogonal technical figures with opt-in causal step playback. | Render typed TypeScript SVG diagrams with measured text, filleted `5px` orthogonal elbows, paper-haloed labels, pan/zoom/fit, opt-in step transport (`Prev`/`Play`/`Next`), and narrow-screen vertical recomposition. | Includes SVG viewport, zoom controls, and step scrubber. Leaves selected node details to `Inspector Drawer`. | `composed by <-` `Design Page`, `Plan Page`; `binds ->` `Addressable Target`; `uses ->` `Official Icon Sprite`. | Valid SVG geometry and measured text bounds; malformed coordinates fail Phase 2 verification. | `elbowRadius="5px"`, `minChipHeight="22px"`, `playback="opt-in"` |
| 10 | **`Spec & Code Parity Panel`** | A paired inspection stage aligning a live visual render or before-after baseline beside syntax-highlighted source code at equal weight. | Present an equal-width split with Visual Studio Code Light+/Dark+ code parity, tabular line numbers, live parameter controls, and before/after or prose diff toggle. | Includes paired preview and syntax-highlighted code pane. Leaves source edits to domain execution workflows. | `composed by <-` `Design Page`, `Plan Page`, `Verification Page`; `binds ->` `Addressable Target`. | Paired render/diff and source snippet; missing snippet shows explicit `source-unavailable` placeholder. | `split="50/50"`, `codeTheme="Light+/Dark+"` |
| 11 | **`Asset Specimen Grid`** | A multi-tier visual showcase presenting atomic units, composed components, or multi-runtime design variants on switchable neutral grounds. | Display three-tier hierarchy (atomic units, composition tree, in-content) and multi-runtime variants on `light`, `dark`, or `checker` grounds with `Provenance Stamp` and "Harvest Gap" action. | Includes specimen tiles, ground switcher, and gap harvest handoff. Leaves gap storage to `Issues Page` or `Feedback Drawer`. | `composed by <-` `Design Page`; `embeds ->` `Provenance Stamp`; `harvests into ->` `Issues Page`, `Feedback Drawer`. | Local visual asset paths; missing image renders `asset-unavailable` frame and fails zero-broken-asset check. | `tiers=["atomic","composition","in-content"]`, `grounds=["light","dark","checker"]` |
| 12 | **`Task & Coverage Graph`** | A synchronized dependency graph paired with a keyboard-accessible delivery matrix tracking milestone tasks, spec coverage, or component stages. | Render milestone-grouped dependencies alongside a synchronized keyboard matrix showing parallel tracks, select-to-view implementation specs, and build-time cycle detection. | Includes graph canvas, keyboard matrix, and selected task detail link. Leaves execution mutations to session owners. | `composed by <-` `Plan Page`; `binds ->` `Addressable Target`; `opens ->` `Inspector Drawer`. | Acyclic task or coverage graph; cyclic dependencies fail Phase 2 verification immediately. | `views=["graph","matrix"]`, `cycleCheck="required"` |
| 13 | **`Evidence & Ledger Table`** | A client-side filterable data table displaying revision-bound verification results or typed gap records with strict execution status semantics. | Provide facet chips, instant search, column sorting, tabular counts, strict status semantics (`passed`, `failed`, `not run`, `inconclusive`), and `file:line` source anchors. | Includes filter bar, sortable table, and row selection hooks. Leaves raw test execution to project runners. | `composed by <-` `Overview Page`, `Verification Page`, `Issues Page`; `binds ->` `Addressable Target`. | Typed check or ledger rows; unrun checks must never render `.wb-status-ok`. | `filterMode="client-side"`, `statuses=["passed","failed","not run","inconclusive","stale-needs-rerun"]` |
| 14 | **`Inspector Drawer`** | A docked side detail panel exposing the selected target's definition, dependency trace, source links without obscuring neighboring stage content. | Render a right-docked `360px` panel (bottom sheet below `768px`) displaying the target's six-field Ontology, inputs/outputs, guards, neighbor links, and "Request Change" handoff. | Includes `.wb-inspector` panel and target detail sections. Leaves change request drafting to `Feedback Drawer`. | `hosted by <-` `Workbench Shell`; `inspects ->` `Addressable Target`; `hands off ->` `Feedback Drawer`. | Selected `targetId` in snapshot `targets`; unknown hash target shows explicit `target-not-found` recovery banner. | `hook=".wb-inspector"`, `desktopWidth="360px"` |

### Feedback and Round-Trip (15)

| # | Component | Definition | Responsibility | Boundary | Directed Relations | Dependencies and Failure Mode | Key Properties |
|---|---|---|---|---|---|---|---|
| 15 | **`Feedback Drawer`** | A persistent annotation collector capturing target-addressed user change requests with reload-safe drafts for structured return to the manager. | Persist unsent drafts in `localStorage`, attach full target/revision metadata, export Markdown + JSON (with selectable `<textarea>` fallback on `file://`), and render distinct `draft`, `copied`, `received`, `resolved`, and `deferred` states. | Includes `.wb-feedback` drawer, draft list, exporter, and reconciled disposition view. Never writes files to disk or closes `discussion` gates directly. | `hosted by <-` `Workbench Shell`; `receives from <-` `Inspector Drawer`, `Decision Gate Card`, `Asset Specimen Grid`; `returns payload ->` manager (`cowork`/`workflow`). | Snapshot `sessionId`, `topicId`, `activeRev`, and target records; falls back to in-memory drafts if `localStorage` is unavailable. | `hook=".wb-feedback"`, `dispositions=["draft","copied","received","resolved","deferred"]` |

## 4. Embedded Snapshot JSON Contract

Every Workbench HTML document embeds its complete revision payload inside one script element. The example below
matches `engine/src/types.ts` and validates cleanly under `scripts/verify_workbench.py` with zero errors:

```html
<script id="wb-snapshot-data" type="application/json">
{
  "schemaVersion": "1.0.0",
  "sessionId": "2026-12-03-billing-refactor",
  "topicId": "topic-checkout-retry",
  "projectTitle": "Checkout Retry Service",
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
          "title": "Overview",
          "sections": [
            { "id": "sec-r1-overview", "title": "Goal and Readiness", "kind": "overview-summary", "targetId": "overview" }
          ]
        },
        {
          "pageId": "design-billing",
          "kind": "design",
          "title": "Billing",
          "productArea": "Billing",
          "sections": [
            {
              "id": "sec-r1-prose",
              "title": "Retry Architecture",
              "kind": "prose",
              "targetId": "billing-retry-guard",
              "blocks": [
                {
                  "blockId": "blk-r1-retry",
                  "targetId": "billing-retry-guard",
                  "heading": "Initial Retry Flow",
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
          "title": "Plan",
          "sections": []
        },
        {
          "pageId": "verification",
          "kind": "verification",
          "title": "Verification",
          "sections": [
            {
              "id": "sec-r1-ver-ledger",
              "title": "Verification Tier Receipts",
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
          "label": "Overview Page"
        },
        "design-billing": {
          "targetId": "design-billing",
          "pageId": "design-billing",
          "artifactId": "page:design-billing",
          "kind": "page",
          "label": "Billing Design Page"
        },
        "plan": {
          "targetId": "plan",
          "pageId": "plan",
          "artifactId": "page:plan",
          "kind": "page",
          "label": "Plan Page"
        },
        "verification": {
          "targetId": "verification",
          "pageId": "verification",
          "artifactId": "page:verification",
          "kind": "page",
          "label": "Verification Page"
        },
        "issues": {
          "targetId": "issues",
          "pageId": "issues",
          "artifactId": "page:issues",
          "kind": "page",
          "label": "Issues Page"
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
      "label": "Retry guard added and verified",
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
            "label": "Billing Retry Guard",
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
          "title": "Overview",
          "attentionCount": 0,
          "sections": [
            { "id": "sec-overview", "title": "Goal and Readiness", "kind": "overview-summary", "targetId": "overview" }
          ]
        },
        {
          "pageId": "design-billing",
          "kind": "design",
          "title": "Billing",
          "productArea": "Billing",
          "domains": ["coding"],
          "attentionCount": 0,
          "sections": [
            {
              "id": "sec-gate-lock",
              "title": "Lock Acquisition Mode",
              "kind": "decision-gate",
              "targetId": "gate-lock-mode",
              "gate": {
                "gateId": "gate-lock-mode",
                "targetId": "gate-lock-mode",
                "title": "Select retry deduplication lock mode",
                "prompt": "Choose how concurrent requests sharing one idempotency key behave.",
                "disposition": "accepted",
                "recommendedOptionId": "opt-strict",
                "options": [
                  {
                    "optionId": "opt-strict",
                    "label": "Strict Atomic Lock",
                    "summary": "Reject concurrent duplicates with 409 while the first attempt runs.",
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
          "title": "Plan",
          "attentionCount": 0,
          "sections": [
            {
              "id": "sec-plan-graph",
              "title": "Delivery Plan",
              "kind": "task-graph",
              "targetId": "plan",
              "graph": {
                "graphId": "graph-retry",
                "title": "Retry Delivery Milestones",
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
          "title": "Verification",
          "attentionCount": 0,
          "sections": [
            {
              "id": "sec-ver-ledger",
              "title": "Verification Tier Receipts",
              "kind": "ledger",
              "targetId": "verification",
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
          "title": "Issues",
          "attentionCount": 0,
          "sections": [
            {
              "id": "sec-issues-ledger",
              "title": "Open Issues and Deferred Gaps",
              "kind": "ledger",
              "targetId": "issues",
              "ledger": {
                "ledgerId": "ledger-issues",
                "title": "Issue Ledger",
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
          "label": "Overview Page"
        },
        "design-billing": {
          "targetId": "design-billing",
          "pageId": "design-billing",
          "artifactId": "page:design-billing",
          "kind": "page",
          "label": "Billing Design Page"
        },
        "plan": {
          "targetId": "plan",
          "pageId": "plan",
          "artifactId": "page:plan",
          "kind": "page",
          "label": "Plan Page"
        },
        "verification": {
          "targetId": "verification",
          "pageId": "verification",
          "artifactId": "page:verification",
          "kind": "page",
          "label": "Verification Page"
        },
        "issues": {
          "targetId": "issues",
          "pageId": "issues",
          "artifactId": "page:issues",
          "kind": "page",
          "label": "Issues Page"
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
            "relations": "called by <- PaymentController; queries -> IdempotencyStore",
            "dependencies": "IdempotencyStore availability; store outage rejects retries safely.",
            "properties": "ttlSeconds=86400, lockMode=strict"
          },
          "relations": [
            { "verb": "calls", "direction": "out", "targetId": "idempotency-store", "label": "IdempotencyStore" }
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
          "label": "Lock Acquisition Mode Gate",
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

### Top-Level and Revision Required Fields

| Path | Type | Requirement |
|---|---|---|
| `schemaVersion` | string | Semantic version string (`"1.0.0"`). |
| `sessionId` | string | Exact caller-supplied session identifier. |
| `topicId` | string | Exact Cowork topic identifier or Workflow session scope identifier. |
| `projectTitle` | string | Required display title for the session's product or project. |
| `activeRev` | string | Must match one `revisions[].revId` entry and root `data-rev`. |
| `revisions[]` | array | Non-empty ordered list of revision records (`revId`, `label`, `commit`, `generatedAt`, optional `provenance`, `summary`, `pages`, `targets`, `feedbackDispositions`). |
| `revisions[].summary` | object | Revision overview object carrying `pinnedGoal`, `goalStatus`, `deltaSinceRev`, `verificationTotals`, `delta[]`, `readiness[]`, and `highlights[]`. |
| `revisions[].pages[]` | array | Single-source navigation registry (`pageId`, `kind`, `title`, `sections[]`) matching every rendered `[data-wb-page="<pageId>"]`. |
| `revisions[].targets` | object | `Record<string, TargetRecord>` keyed by `targetId` matching every rendered `[data-wb-target="<targetId>"]` plus page-level targets (`overview`, etc.). |
| `revisions[].feedbackDispositions[]` | array | Reconciled feedback entries processed into this revision (`[]` on `r1`), preserving prior revisions' `commentId` records immutably. |

### Structured Verification Counts and Deep-Link Routing

- **Structured verification counts:** Every verification tier receipt carries
  `counts: { executed, passed, failed, notRun, inconclusive }` where `executed = passed + failed + inconclusive`
  and unrun tests stay in `notRun`. Populate `revisions[].summary.verificationTotals` with the exact sum across
  verification tier receipts so overview totals, verification cards, and tier rows never contradict one another.
- **Deep-link hash format:** Route every browser view and manager handoff link with
  `#rev=<revId>&page=<pageId>&target=<targetId>` (omitting `&target=<targetId>` when opening a page without a
  selected target).

### Canonical `PageSection` Kinds

Every entry in `revisions[].pages[].sections[]` shares `{ id, title, kind, targetId? }` and selects one of ten
typed payloads from `engine/src/types.ts`:

| `kind` | Payload Field(s) | Purpose |
|---|---|---|
| `overview-summary` | *(reads `revision.summary`)* | Pinned goal, `verificationTotals`, revision delta, readiness, and summary highlights. |
| `figure` | `diagram` (`FigureDiagramSpec`) | Interactive orthogonal SVG diagram with containers, nodes, edges, and opt-in steps. |
| `decision-gate` | `gate` (`DecisionGateSpec`) | Consequential choice card with `disposition` (`open \| accepted \| overturned`), `options[]`, and `stances[]`. |
| `parity` | `parity` (`ParityPanelSpec`) | Split visual-or-diff panel (`live-param \| before-after \| prose-diff`) paired with highlighted code. |
| `specimen-grid` | `grid` (`SpecimenGridSpec`) | Three-tier visual asset grid on switchable grounds with optional `runtimeComparisons[]`. |
| `task-graph` | `graph` (`TaskGraphSpec`) | Acyclic milestone and task dependency graph (`milestones[]`, `tasks[]`, `planningMode`, `topicContract`). |
| `ledger` | `ledger` (`LedgerTableSpec`) | Filterable evidence or gap table (`variant`: `verification \| issues \| coverage`) with `rows[]` and `counts`. |
| `ontology-table` | `rows` (`OntologyRowSpec[]`) | Six-field Ontology matrix linking each row to a registered `targetId`. |
| `review-verdicts` | `verdicts` (`ReviewVerdictSpec[]`), `subjectCommit?` | Independent reviewer verdict cards (`ACCEPT`, `REVISE`, `REJECT`, `INCONCLUSIVE`) and findings. |
| `prose` | `blocks` (`ProseBlockSpec[]`) | Structured specification blocks with headings, narrative bodies, item lists, and source anchors. |

## 5. Canonical `Addressable Target` Fields

Store targets in `revisions[].targets` as a `targetId`-keyed object map (`Record<string, TargetRecord>`) where
every map key strictly equals its record's `targetId`. Always register page-level targets (`overview`,
`design-*`, `plan`, `verification`, `issues`) alongside stage targets so `Comment on Page` always resolves to a
valid `TargetRecord`.

### Required Fields

| Field | Type | Contract |
|---|---|---|
| `targetId` | string | Unique, deterministic kebab-case slug preserved across revisions; must match the map key. |
| `pageId` | string | Owning page identifier matching `revisions[].pages[].pageId`. |
| `artifactId` | string | Stable identifier for the underlying file, page, spec, asset, or check suite. |
| `kind` | string | Target category (e.g., `page`, `node`, `section`, `gate`, `task`, `check`, `specimen`, `issue`, `component`). |
| `label` | string | Concise display name shown in the stage, search index, and `Inspector Drawer`. |

### Optional Fields

| Field | Type | Contract |
|---|---|---|
| `sourcePath` | string | Repo- or session-relative path to the authoritative source record. |
| `sourceLine` | number | 1-based line number when line-addressable. |
| `quote` | string | Short verbatim excerpt or region summary used to re-anchor if lines shift. |
| `ontology` | object | Six-field `OntologyFields` (`definition`, `responsibility`, `boundary`, `relations`, `dependencies`, `properties`). |
| `relations` | array | Directed `TargetRelation[]` edges (`verb`, optional `direction` `"in" \| "out" \| "bi"`, optional `targetId`, `label`). |
| `status` | string | Status or domain state mapped to semantic tone classes (`.wb-status-*`). |
| `io` | object | `TargetIO` contract summary (`inputs?: string[]`, `outputs?: string[]`, `guards?: string[]`). |
| `provenance` | object | `ProvenanceInfo` (`runtime`, `model`, `effort`, `commit`, `rev`, `date`, `verified`, `label`, `note`). |
| `notes` | string | Supplementary inspection notes displayed in the `Inspector Drawer`. |

- **Stability rule:** Never derive `targetId` from transient row indices or sort positions. When a source line
  shifts between `r1` and `r2`, keep the original `targetId`, update `sourceLine`, and flag `reAnchorNeeded` or
  `source-moved` when re-anchoring from `quote`.

## 6. Canonical `Feedback Drawer` Payload and Dispositions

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
  so page reloads never lose user work and topics or revisions never collide. Exporting Markdown + JSON (via
  Clipboard API or selectable `<textarea>` fallback on `file://`) transitions exported items to `copied` only—never
  `received` or `resolved`.
- **Immutable reconciliation:** Once the manager ingests returned payloads in Phase 3, `rev-N+1` preserves every
  prior `commentId` with its original `rev`, `intent`, `quote`, and `requestText` unmodified while recording
  `received` (acknowledged, work pending), `resolved` (addressed and verified with evidence), or `deferred`
  (explicitly postponed with reason).

## 7. Typed Status and Enum Contracts

- **Status tone mapping:** Map every displayed state consistently across
  [Workbench Craft Contract](craft-contract.md) and runtime renderers:
  - `.wb-status-ok`: `passed`, `ok`, `resolved` (plus `accepted`, `done`, `ready`, `fixed`).
  - `.wb-status-wait`: `pending`, `in-progress`, `wait` (plus `open`, `queued`, `received`, `copied`,
    `re-anchor-needed`).
  - `.wb-status-stop`: `failed`, `blocked`, `stop`, `stale-needs-rerun` (plus `blocker`, `overturned`, `reject`).
  - `.wb-status-neutral`: `not run`, `inconclusive`, `neutral`, `deferred` (plus `skipped`, informational states).
- **Strict verification check statuses:** `passed`, `failed`, `not run`, and `inconclusive` (with commit-mismatched
  receipts downgraded to `stale-needs-rerun`). Never report unrun or discovered-only checks as `passed`.
- **Decision Gate `disposition` enum:** `open`, `accepted`, or `overturned`.
- **Feedback `intent` enum:** `change`, `clarify`, `approve-candidate`, or `harvest-gap`.
- **Issue Ledger categories:** `Missing Capability`, `Design`, `Implementation`, `Defect`, `Domain Coupling`,
  and `Documentation`, partitioned strictly into **Blockers** (user-visible or go-live gates) vs. **Deferred
  Backlog**.
- **Missing-data honesty tokens:** `goal-unrecorded`, `unverified`, `unavailable`, `asset-unavailable`, and
  `source-moved`. Never substitute synthetic defaults for absent session records.
