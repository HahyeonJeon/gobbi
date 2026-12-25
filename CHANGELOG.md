# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## Unreleased

## 1.4.5 - 2026-12-25

Refresh the plugin to pick up the new specialist models and the Workbench skill. Codex projects also refresh their
copied role files. See the [upgrade guidance](README.md#update-to-145).

### Changed

- Claude Code and Cursor specialists move from `claude-opus-5-5` to `claude-opus-5-6` (leader, designer) and from
  `claude-sonnet-5-5` to `claude-sonnet-5-6` (developer, author, reviewer). Efforts, the Claude Code assistant
  (`claude-haiku-5-5`), and the Cursor assistant (`grok-4.7`) are unchanged.
- The Codex assistant moves to `gpt-6.2-sol`, and the other five Codex specialists move to `gpt-6.3-astra`. All six
  stay at `high` effort.

### Added

- Cross-domain `workbench` `operation` skill (`.gobbi/projects/gobbi/skills/workbench/`) that composes Coding,
  Authoring, and Design session records under Cowork or Workflow into evidence-driven, self-contained,
  revision-scoped HTML, CSS, and TypeScript drafting workspaces (`file://`-safe classic bundle at
  `engine/dist/workbench-engine.js`, zero-dependency neutral `assets/workbench.css` with system `Inter` and
  `JetBrains Mono` fallbacks, and build-validated 38-symbol `24x24` `assets/ui-icons-sprite.svg` including
  official Claude, Antigravity, Codex, and Grok runtime icons). Defines a normalized 26-unit Ontology
  (`schema.md`: 1 System, 6 optional canonical page kinds—`Overview`, `Topic` for multi-topic Cowork sessions,
  pure `Design` with clickable `Discussion` cross-link chips, `Codebase Structure` views, and opt-in ontology
  tables, `Discussion` with expanded open decisions and compact decided summaries, task-centric `Plan` as a pure
  topological `dependsOn` graph with optional `milestones`, and `Results` covering Deliverables, `Checks`,
  `Reviews` with latest verdicts plus historical `variant: "reviews"` tables, Mirrors, and concise `Open Risks`—
  5 Shell Chrome units, 3 Drafting Framing Primitives, 6 Sheet Views adding `Codebase Structure`, 3 Records with
  structured `AgentAttribution`, and 2 Assets), a 10-factor Craft Contract (`craft-contract.md`) enforcing a
  brighter near-white neutral Figure ladder with subtle layered SVG elevation shadows and sharp `rx=2..3`
  rectangular corners, semantic-only dashed strokes, pure-ink active focus with emerald green and crimson red
  4-state opacity hierarchy (zero orange), high-signal minimalism with plain natural vocabulary (`Index`,
  `Changes since r1`, `Tasks`, `Checks`, `Reviews`, `Revisit if`), unconstrained overlap-free tall Figures,
  unstroked crisp SVG typography, editorial color syntax highlighting in code viewers, restrained
  reduced-motion-safe figure micro-motion, optional strictly semantic official service brand icons, concise
  noun-phrase titles, and viewport-fixed navigation, target-addressed `Feedback Request` round-trip
  reconciliation (`received`, `resolved`, `deferred`), and an automated standard-library verifier
  (`scripts/verify_workbench.py`) with unit tests under `tests/workbench/`.
- Plugin-distributable multi-domain `Analytics Platform` reference showcase inside the canonical skill at
  `.gobbi/projects/gobbi/skills/workbench/examples/analytics-platform/` (synced into
  `plugins/gobbi/skills/workbench/examples/analytics-platform/` and
  `plugins/antigravity/gobbi/skills/workbench/examples/analytics-platform/` with zero bundled font binaries,
  linking `../../assets/workbench.css` and `../../engine/dist/workbench-engine.js`). Illustrates seven pages
  across five page kinds, containing 21 numbered sheets (`01–02` on `Overview` plus 19 across `Design`,
  `Discussion`, `Plan`, and `Results`), semantic official open-source icons on architecture nodes and specimens,
  official runtime icons beside agent attribution, 8 verification check tiers (`576` executed checks plus `1` live
  tier explicitly marked `not run`), historical reviews, and an end-to-end `r1` to `r2` reconciliation proof,
  opening directly over `file://` or via
  `python3 -m http.server 4040 --bind 0.0.0.0 --directory .gobbi/projects/gobbi/skills/workbench` at
  `http://<host>:4040/examples/analytics-platform/`.

## 1.4.4 - 2026-11-22

Install the Antigravity plugin from `plugins/antigravity/gobbi` and refresh `plugins/gobbi` on other runtimes to
pick up Antigravity Partner support. See the [upgrade guidance](README.md#update-to-144).

### Added

- Native Antigravity plugin package at `plugins/antigravity/gobbi/` (`.antigravity-plugin/plugin.json`, bundled
  logo, 18 skills, and 6 specialist subagent contracts), synced and verified by `scripts/guard/guard.py` and
  exposed in this checkout through `.agents/plugins.json`.
- Six canonical Antigravity specialist contracts under `.gobbi/projects/gobbi/agents/antigravity/` with
  `model: inherit`, `subagent: true`, `mainAgent: false`, and `commandExecutionPolicy: sandbox` (parent sessions
  documented on `gemini-4-neon-high`).
- Antigravity runtime support in `skills/gobbi/scripts/entry.py` (`antigravity` runtime, `GEMINI.md` instruction
  discovery, and package-specific agent resolution), `skills/gobbi/SKILL.md` (`invoke_subagent`),
  `skills/discussion/SKILL.md` (`ask_question`), and `skills/gobbi/setup/antigravity.md`.
- Antigravity Partner CLI support (`agy -p`, defaulting to `--model gemini-4-neon-high`) and `Antigravity manager`
  background execution guidance in `skills/partner/SKILL.md`, expanding Partner policies to
  `{antigravity, claude-code, codex, grok}`.

### Changed

- Repository guard (`mirror`, `roles`, `versions`, `links`) and unit tests (`tests/guard`, `tests/entry`) now
  cover `plugins/antigravity/gobbi/` alongside `plugins/gobbi/`, keeping Codex `agents/openai.yaml` out of the
  Antigravity package.

## 1.4.3 - 2026-11-22

Refresh the plugin and copied specialist roles together. Existing sessions keep their accepted decisions
and passed review points while applying the updated guidance to pending work. See the
[upgrade guidance](README.md#update-to-143).

### Changed

- Managers coordinate dependencies and advance work on verified owner handoffs and scheduled reviewer
  verdicts. Assistants maintain assigned records and gather shared evidence, while specialists receive
  original results directly. Managers resolve exceptions and bring user-owned decisions to the user.
- Coding, Design, and Authoring Planning identify the result each dependent task needs and schedule focused
  checks, integration tests, and independent reviews. Remaining in-scope refinement is grouped at checkpoints.
- Low-only findings are corrected and verified by the writer, then accepted without another independent
  review. Blocking corrections retain targeted confirmation and the two-round limit before reconsidering
  the premise.
- Handoffs identify the next consumer and use a short answer, existing source, or shared artifact according to
  that consumer's needs. Reports group passed checks and identify failures, gaps, and decisions separately.
- Memory writers and authorized Git owners perform closure verification and integration, with the manager
  relying on their reported results and review verdicts.
- Entry and recovery reuse supplied choices and recorded decisions. Small settled requests proceed directly,
  existing independent input is reused, and additional participants or a second review runtime are selected
  for an identified decision or risk.
- Dependent work can start from a verified handoff and any required review PASS while its receipt is recorded.
- Closure review covers closure changes and any evidence invalidated by them, preserving passed review
  points for the accepted product work.

### Fixed

- Python 3.9 CI checks use Ubuntu 24.04, which provides that interpreter through setup-python.

## 1.4.2 - 2026-11-18

**Upgrade from 1.4.1.** This patch includes a breaking change. Start the main agent through Gobbi entry,
remove the previous manager permission or installed role file, and refresh the six specialist roles. Consumers
of the entry script should read `runtime_agents_root` for the runtime directory in place of the old
`manager_role` file path.

### Changed

- Execution specialists choose implementation details within the agreed Goal and authority. Visual checks
  follow the changed surfaces and risk. Managers can adjust pending reviews as evidence emerges, with a final
  review of the integrated Goal. Briefs carry the outcome, return, and necessary context.

- Gobbi entry gives the main agent the manager role. The six callable specialists share the assistant’s
  task-specific source locations across Cowork requests and Workflow phases. Entry reports
  `runtime_agents_root` in place of `manager_role`. See the [upgrade instructions](README.md#migrate-a-checkout-with-the-separate-manager-role).

## 1.4.1 - 2026-11-16

**Upgrade:** Version 1.4.1 has breaking changes and keeps a patch version. By the user's explicit decision this is
an exception to Semantic Versioning, as 1.3.3 and 1.4.0 were. The breaking changes are review at the plan's review
points instead of after every task, and the entry script. A plan written before 1.4.1 has no `## Review Points`
section, and Workflow returns it to Planning; before you continue a session that is in progress, add the section
to its plan, with one point for small work, two or three for large work, and every task under exactly one point.
Cowork now commits accepted work locally when a review point passes, without waiting for `commit`. Gobbi entry
runs `skills/gobbi/scripts/entry.py`, which only reads; it needs Python 3.9 or later and Git 2.31 or later on
the path, and your runtime may ask once for permission to run it.

### Added

- The Gobbi entry skill now gives the main agent the manager's duties: it answers to the user for the outcome,
  spends agents and reviews in proportion to risk, keeps the user's standing instructions in the session
  `README.md`, and reports at every review point.
- `skills/gobbi/scripts/entry.py` does the entry checks in one read-only call. It validates the root pair and
  prints it with the project key, the repository instructions, the project rules, and every session.
- The Cowork and Workflow configuration templates record the user's `Language`.
- Design Review checks that every element has a job and that motion keeps the viewer oriented.
- Design Ideation studies reference works and how practitioners make that kind of work when the direction is
  open.
- Authoring Ideation offers a figure-led document as a medium, with its figures designed and made by Design.

### Changed

- A specialist no longer re-checks the root pair it receives; it reports an unreadable path as Blocked.
- Review now runs at review points that the plan names, instead of after every Execution task: one point for
  small work and two or three for large work. Coding, Design, and Authoring Planning place the points and the
  plan template lists them under `## Review Points`.
- Workflow accepts a task between points on its own passed checks and completes Phase 2 when every review
  point has passed. Review-point records live in `3-execution/review-NN/`.
- Cowork reviews at the plan's review points and commits accepted work locally when a point passes, without
  waiting for `commit`. The user's `review` and `commit` calls still work, and closure still needs `wrap up`.
- A point's blocking findings go to their writers as one fix pass, and the reviewer confirms each fix against
  its finding. The finding gate no longer asks for a fresh review after every correction.

## 1.4.0 - 2026-11-12

**Upgrade:** Version 1.4.0 has breaking changes and keeps a minor version. By the user's explicit decision this is
an exception to Semantic Versioning, as 1.3.3 was. The breaking changes are the removed skills, the five phase
roles that replace the twelve domain phase roles (manager and assistant stay), the removed setup scripts and hooks,
and the renamed terms. Gobbi
now has seven roles: manager, assistant, leader, developer, designer, author, and reviewer. Replace each old
`coding-*`, `authoring-*`, or `design-*` role call by its phase. A `*-leader` or `*-planner` call becomes
`leader`, and a `*-reviewer` call becomes `reviewer`. A `coding-executor` call becomes `developer`, a
`design-executor` call becomes `designer`, and an `authoring-executor` call becomes `author`; work with a visual
element, including HTML and web UI, goes to `designer`. Put the domain expert in the brief's Role instead of the
role name. Update each runtime by hand, because the setup scripts no longer exist. In Claude
`.claude/settings.json`, replace the twelve old `Agent(gobbi:...)` phase-role entries with
`Agent(gobbi:leader)`, `Agent(gobbi:developer)`, `Agent(gobbi:designer)`, `Agent(gobbi:author)`, and
`Agent(gobbi:reviewer)`. For Codex, replace all seven role files in `.codex/agents/` with the plugin's `runtimes/codex/` copies,
including `manager.toml` and `assistant.toml`, whose 1.3.3 copies still route to the removed roles. Claude Code and Grok load the roles from the updated plugin. Update Cursor project adapters from
the new Cursor role contracts. Remove old role files after you migrate their callers; nothing deletes them for
you. A new project creates its layout by hand with the steps in the README. The setup scripts and the settings
check are planned to return in a later release.

### Added

- Principle 8, Build from clear definitions: before you create, split, merge, rename, or move the boundary of an Ontology unit, state its definition, responsibility, boundary, relations, dependencies, and properties (an Ontology unit used only inside its parent, such as a private helper, needs only a clear name), and give what Ontology units share one owner, one term, and one shape. A new Ontology preference skill (`skills/ontology/`) defines those six fields and their tests, the rule for domain fields, commonality and variability, and standardization and normalization; a review tests the properties and does not demand a written definition for every Ontology unit. It replaces the data-model Ontology skill listed under Removed, and it is not a data-model schema.
- A user-only Socratic Method skill (`skills/socratic-method/`) that examines a physical or conceptual subject with two `leader` agents: an Analyst who studies it, decomposes it recursively, and defines each component and action (definition, responsibility, boundary, relations, dependencies, properties, actions, sources), and a Questioner who challenges that understanding by question kind. The manager writes the questions the document must answer, which decide what counts as a material challenge and how far to decompose. The same Analyst and Questioner take turns through the rounds, each starting only after the other has returned, so the Questioner first judges whether each answer holds and follows up on it. The Challenge Log carries the exchange: the Questioner adds at most ten challenges per round as rows, and the Analyst writes each answer, its evidence, and the outcome, then lists each fact it changed and searches the document for every copy; the manager passes only the round number and the changed elements. A challenge is material only when it changes an answer to one of the document's questions. A clean round is followed by one fresh Questioner's pass over the whole document; when that pass finds gaps, the user decides whether to continue or to record them as open questions. Every challenge, acceptance, and rejection needs evidence, unresolved points become open questions after four rounds on one element, counted across Questioners, and the result is one document from `templates/document.md`.
- A user-only Cleansing skill. `skills/cleansing/` is the user's entry (`/gobbi:cleansing`) and routes the subject to the child for its main result: `cleansing-code`, `cleansing-design` (visual work, including HTML and web UI), or `cleansing-docs` (docs, prose reports, in-repo API reference pages, skills, and the changelog). Each child asks the depth and intensity (aggressive, moderate, conservative) of its structural action, renaming, and removing, and who may checkpoint each step: code asks Module, Class, Function and Refactoring, design System, Component, Element and Restructuring, and docs Set, Document, Passage and Restructuring, and each takes a commit or, for design files outside git, a saved version or copy. The manager talks to the user, a `leader` writes the map and plan as the run's Ideation result, and the role of each Ontology unit applies the approved plan; behavior is kept and every removal carries its evidence. The children live under the entry because Claude Code registers only top-level plugin skills as commands. The designs come from a study and a Socratic analysis of each domain family.
- Design Execution and Authoring Execution are written. Design Execution records a baseline before the first edit and verifies the final tree against it (resolved tokens, token lint, routes and links, accessibility tree, screenshots in one capture environment). Authoring Execution adds an owner-first Rule: before adding text, find the document that owns the fact and edit or link it there. Their placeholder `handoff.md` files are removed.
- A shared Review skill (`skills/review/`) with one short report template. One fresh reviewer reviews by default, and a read-only Partner from another model family joins only when the Partner policy allows one and the change adds user-facing behavior, changes a public interface or a skill's Rules or Principles, touches security or data, or closes a session. Every finding carries evidence (a quote, a walked scenario, or a command and its output); only a defect the change introduced, or a part of the Goal that no passed check shows, blocks; the caller reproduces each blocking finding and records PASS, REVISE, or FAIL with dropped and follow-up items; a fix round re-reviews only the fixes and stops after two failing rounds; a finding that repeats becomes a check.
- `scripts/guard/`: a Python 3.11 standard-library guard for Gobbi's own repository, with `check`, `sync`, and `list`. It checks skill frontmatter, Phase `Done when` lines and Step size, Rules and Step bullets of at most two sentences, References tables, links and anchors, the canonical-to-package mirror, the generated Principles blocks, identical role bodies, version agreement, line length, ALL-CAPS words, and lists MUST and NEVER rule leads as notes. `sync` writes the package mirror and the generated blocks. Tests live in `tests/guard/`; `.githooks/pre-commit` and `.github/workflows/guard.yml` run it.
- `skills/gobbi-skill/scripts/check_skills.py`: the guard's project-independent skill checks now ship in the plugin, so any project can check its skills against Gobbi's skill-writing standard on Python 3.9 or later with only the standard library. It checks frontmatter, Phases and Steps, Rules and Step bullets of at most two sentences, References tables, links and anchors, line length, and ALL-CAPS words, and lists MUST and NEVER rule leads as notes, over every `.gobbi/projects/*/skills` directory by default; `--skills`, `--root`, `--max-line`, `--allow-caps`, and `--only` adjust it. Gobbi Skill's Phase 3 tells authors to run it, `scripts/guard/` runs the same checks over Gobbi's own paths, and the tests live in `tests/skill_checks/`, which CI runs on Python 3.9 and 3.13.

### Removed

- Removed every plugin script and hook, to be reimplemented: the SessionStart settings check, the per-prompt and Stop reminder, the setup scripts for each runtime, `scripts/sync-plugin-package.sh`, `scripts/prove-gobbi-setup.sh`, and `link-project-skills.sh`. The Codex, Cursor, and Grok manifests no longer declare `hooks`. Until they return in a later release, the setup guides and the README give manual steps in their place, and `scripts/guard/guard.py sync` (see Added) keeps the package in step with canonical.
- **Breaking:** Removed the twelve domain phase roles, `{coding,authoring,design}-{leader,planner,executor,reviewer}`, in every runtime. Removed the planner role; leader now owns Planning.
- Removed the Checklist skill and every reusable checklist under Gobbi skills. Review writes one report per reviewer from the Review report template. Workflow, Cowork, and Partner no longer require a sibling `checklist.md`.
- Removed the Domain Skill naming standard. Child names stay `{domain}-{capability}`.
- Removed the data-model Ontology skill; the new Ontology preference skill under Added replaces it.
- Removed the `ontology.md` children of Authoring and Design Execution and Review, and every Ontology step in Coding, Authoring, and Design Ideation, Execution, and Review. Designs no longer give kinds, facets, or Ontology unit ids, and the review Structure checks link the Ontology skill instead of loading it as a step.
- Removed the Memory `ontology/` home. Setup no longer creates or checks `memory/ontology/README.md`, and Closure in Wrap-up and Cowork no longer updates `memory/ontology/`.
- Removed Cursor as a partner because its print mode failed with `Error: Authentication required`. The Partner policy set is now `{claude-code, codex, grok}`, with valid values `disabled`, `claude-code`, `codex`, `grok`, `claude-code,codex`, `claude-code,grok`, and `codex,grok`. A recovered policy that names `cursor` is outside the grammar and stops. Cursor stays a supported runtime.
- Removed the Partner wrapper subagent, the copied Delegation prompt template, the write sets `writing-path-only`, `runtime-directory`, and `worktree`, and the `expected-partner`, `session-directory`, and `writing-path` metadata.
- Removed from Delegation the Metadata section and its role list, the Task and Instructions sections, the locked "world-best" Role and Task sentences, the required skills and docs index tables, the phase-role and phase tables, and the code, design, and writing examples. Gobbi entry, Cowork, Workflow, the review skills, and the manager role already hold role and phase choice, the two indexes, review independence, and `report.md`.

### Changed

- Lesson loop: Gobbi Step 2.6 has the manager scan `memory/learnings/*/*.md` headings before the first brief of a Goal and copy each matching mistake's Correction into Constraints and each matching tip into Context. Mistake entries carry a `Seen` line, a second occurrence goes to Review Step 3.2, Turn a repeated mistake into a check, and a mistake that a check, tool limit, structural change, or skill Rule now holds is removed at Closure.
- Review blocks a defect the change introduced or a part of the Goal that no passed check shows; an inconclusive or unrun check is no evidence. The reviewer contracts point to that rule instead of restating it, and the report's Checked list gives each outcome as passed, failed, or inconclusive.
- Delegation defines check outcomes (passed, failed, inconclusive), the measured-difference rule, and a Finding, Sources, and Limits return for a study result whose claims are marked stated or inferred; Discussion keeps those marks and every participant's Limits.
- Design Cleansing and Docs Cleansing were audited for terms carried over from code. Both now name the first action Restructuring. Their Ontology unit records use Ontology's six fields plus the domain's own: role, exposure, render states, and flags for visual work; reader, job, and Diátaxis kind for docs. Design keeps a checkpoint by file kind (a commit, a saved version, or a file copy), treats only same-role, same-value Ontology units as exact duplicates, and views the work rendered. Docs pins what readers get before a change and has a fresh agent do each document's job before and after. Coding Modularization, Socratic Method, the ideation templates, and the review Structure checks use Ontology's fields.
- Principle 4 now says to take a position even against the request: when the evidence favors a design that conflicts with the user's request, wording, or an earlier decision, say so and recommend it, and the user decides. Delegation passes the user's request as intent, marking what the user decided apart from the terms and examples they used.
- Design Cleansing and Docs Cleansing name their depths in their own field's terms: System, Component, Element for visual work, and Set, Document, Passage for docs. Code keeps Module, Class, Function.
- Authoring Review now judges a kept record (a released changelog entry, a superseded decision) on accuracy, tests when shared text is earned, searches loaders, generated copies, and published links before a removal or rename, and fails a section that mixes steps with background. Its slop list adds formulaic structure, stock transitions, and generic tone.
- The design ideation template asks the accessibility target as a user decision (recommended `WCAG 2.2 AA`) and owns the token categories and naming scheme.
- Gobbi Skill covers renaming, merging, and removing a skill, and says what to search first.
- The `leader` role no longer refuses to question another agent's work; it only does not write the formal review or accept its own result, so a leader can act as the Socratic Method Questioner.
- The operation skill shape allows one section of reference tables that Steps point to, such as Review's stage bars or Cleansing's levels, between Procedure and References.
- Coding, Authoring, and Design Review are short domain bars (preference skills of nine to twelve checks) that the Review skill applies. Each domain now also reviews structure (each Ontology unit's definition, responsibility, boundary, and relations), commonality and variability (shared parts in one place, variation only where it is real), and vocabulary (one term per concept), in its own terms; their procedures, `report.md` templates, `review-depth` tokens, contract labels, and quality opinions are gone. Workflow, Cowork, Gobbi's finding gate, and the reviewer and manager roles point to the Review skill; reviews write one report per reviewer and record the verdict in the work item's receipt or the topic contract. The reviewer role no longer has edit tools.
- A References section is required only when a skill links internal documents.
- Gobbi Skill now tells authors to state the goal and the evidence of done and leave the method to the agent, to earn every line with an observed failure, review finding, requirement, or user boundary, and to improve results through review rather than up-front rules. Every Rule, constraint, and ordered Step needs a source and a one-line reason; section limits are ceilings; Phase 3 adds a step that removes unneeded constraints with Delegation's sort table. Operation skills are goal-led Phases with evidence of done and ordered Steps only where order matters; preference, tool, and domain skills follow the same direction.
- Rules across all skills and role agents are a plain bold lead followed by a reason. `MUST` and `NEVER` remain only for safety, authority, and irreversible boundaries, and ALL-CAPS emphasis is gone, following Anthropic's guidance that emphasis makes agents over-apply rules.
- Every skill `description` now says what the skill is and when to use it.
- Gobbi is user-only: `disable-model-invocation: true` (Claude Code, Cursor, Grok) and `agents/openai.yaml` with `allow_implicit_invocation: false` (Codex). The canonical skill holds only the frontmatter; `guard.py sync` generates the Codex file in the package for every user-only skill, and `guard.py check` reports a hand-written one in the canonical tree. Other skills still reach it by path; after a context loss the manager rereads it by path.
- Principles are rewritten as goals: study in proportion to the stakes, grow in small working steps, decide consequential designs with the user, agree on the goal and how done is judged then proceed (run something instead of asking when it can answer the question), fix the root cause, leave every affected file consistent, and finish the agreed scope. The ALL-CAPS slogans, the mandatory skeleton and CRUD/5W1H procedures, and "ask without limit" are gone. `.claude/CLAUDE.md` and `.codex/AGENTS.md` carry the new text.
- Delegation requires only Goal and Return; other sections appear only when they have content, Role is one optional line, and the stock "Choose the approach…" and no-taste sentences are gone. A brief is one self-contained task with paths instead of pasted history, and new work goes to a fresh agent.
- Discussion resolves a gap before work only when a wrong guess is costly, involves participants for decisions that are hard to reverse or user-owned, and checks by running instead of asking when it can.
- Cowork and Workflow add rulings: after `P1 · User Review`, Workflow's manager decides in-contract choices and records `Ruling: <what> — <why> — <cost if wrong>`; Cowork does the same only for minor choices that change no scope or design.
- Coding Execution drops the world-best persona, the thinking guide, the reach-map method, and repeated self-review passes, and keeps the goal of leaving no stale caller, mirror, generated output, or test. Coding principles are heuristics a reviewer applies.
- Coding, Authoring, and Design Ideation design at the fidelity the decision needs, drop the fixed level ladders, image quotas, and `Inherited` / `Not applicable` / `Material change` markers, and may hold the whole result in `ideation-index.md`; their requirement, discussion, and study templates are free form.
- Role agents drop backstory and method lines; the manager agrees the goal and proceeds and may do trivial work itself, the assistant notes relevant extras, and the developer, designer, and author still self-check but never formally review their own work.
- Wrap-up merges when clean and reruns the accepted checks when the base moved, stopping only on a conflict or a failed check; its note templates require only the fields a reader uses. Gobbi entry drops the root-token grammar and the layout tree, which moves to Claude Code setup.
- Cowork and Workflow are about half as long. Each step states what to do and what must hold; text that other skills own (brief fields, participant follow-up, review rules) and steps agents do anyway were removed. Workflow states the User Review wait and the review gate once instead of in every phase.
- Cowork keeps related requests in one topic. A later request continues the current topic and is added to its contract; a new topic starts only when the user asks for one or approves the manager's proposal that the work is unrelated. Each PASS adds the request's outcome to the topic contract, and PASS does not close the topic. Each Ideation result in a topic gets its own `1-ideation/NN-slug/` directory, plan and task numbers continue across the topic, and recovery resumes the current topic. Cowork temporary work moves from the session `tmp/` to each topic's `topic-NN-slug/tmp/`.
- Coding, Authoring, and Design Planning now split the accepted work into goal-based tasks, with one plan document per major goal (`plan-NN-slug.md`, from one `templates/plan.md`). Each task has a Goal, Context, Constraints, and Taste and Preference, written as Delegation defines them, and each plan has a Mermaid Task Graph whose edge `A --> B` means B uses A's result. Constraints, tastes, and numeric targets appear only when the user, an accepted decision, a project rule, or existing work requires them; quality beyond the Goal is judged in Review. Removed the task hierarchy, task groups, `Requires` and order numbers, the six invariants, and the `plan-index`, `plan-NN`, `tasks-index`, and `tasks-NN` templates.
- The manager decides which ready tasks run in parallel and which in order, in Cowork and Workflow. Tasks that run at the same time must not change the same files, and commits are made one at a time. Removed the one-writer chain.
- Cowork no longer has Fast and Light depths. It uses the same Ideation and Planning as Workflow, running Ideation when the topic has an open design choice and Planning when the work is too large for one task.
- Cowork and Workflow no longer require a native TODO list. Removed the "Route through one native TODO" principle and rule, the fixed `CW · …` and `P1`–`P3` TODO templates, TODO status handling (`pending`, `in_progress`, activation), the Workflow handoff `Next TODO` row, and Gobbi's step that published the selected mode's TODO template. The manager tracks its own position; the TODO tools stay available. Workflow step names such as `P1 · User Review` remain.
- The Git skill is one `SKILL.md` that holds only what an agent cannot infer from Git: branch names, commit messages, pull-request and issue body order, merge method, and release tags, plus four shared safety rules (repository policy wins, stage explicit paths, explicit authority for push, pull request, merge, rewrite, and deletion, and `--force-with-lease` instead of `--force`). Removed the Git command how-to and doc links, general commit advice agents already follow, the Continuation write-safety section, the Cowork and Workflow base-branch line, the References section, and the `templates/` pull-request and issue files.
- Gobbi agents are classified by role, not by domain and phase. The seven roles are manager, assistant, leader, developer, designer, author, and reviewer, with one file per runtime: twenty-eight role files instead of fifty-six. Leader owns the Ideation result and the Planning result in every domain and never changes the product. Execution is split by subject: the developer changes code with no visual surface; the designer changes work with a visual element, including HTML and web UI and UX, and may use the coding skills for it; and the author changes durable docs, skills, and the changelog. Reviewer reads another agent's work, never changes it, and never reviews its own.
- Leader and reviewer role files hold no coding, authoring, or design content. The brief's Role names the domain expert, and the coding, authoring, and design skills hold the domain standards.
- Every role intro is now a persona: the experience, abilities, and character the role needs, shown as working habits. No role file uses the "world-best" frame.
- Claude pins: manager `claude-sonnet-5-5` at `high`, assistant `claude-haiku-5-5` at `high`, leader `claude-opus-5-5` at `high`, developer `claude-sonnet-5-5` at `high`, designer `claude-opus-5-5` at `xhigh`, author `claude-sonnet-5-5` at `medium`, and reviewer `claude-sonnet-5-5` at `xhigh`. Codex keeps `gpt-6.1-sol` at `high` for manager, assistant, leader, and reviewer, and the developer, designer, and author take the former executor's `gpt-6-astra` at `high`. Grok is `grok-4.7` at `xhigh` for every role. Cursor manager and assistant stay `grok-4.7[effort=xhigh]`, and the other Cursor roles use their Claude model and effort in the bracket.
- The manager's specialist pick is now leader for ideate and plan, developer, designer, or author for implement by the result's subject, and reviewer for review. Cowork, Workflow, and the Review skill assign these roles. Gobbi entry Step 2.5 tells the manager to spawn every specialist as its Gobbi role through the runtime's subagent mechanism, never as a general-purpose agent, with a table of which work goes to which role.
- The setup guides name and allow seven roles. The minimum Claude allow list, the Claude and Codex setup guides, the project README, and this checkout's `.claude/settings.json`, `.codex/agents/`, and `.cursor/agents/` name the seven roles.
- Delegation is now a general skill for writing a brief that hands work to another agent, in any project or field, with no Gobbi content. Materials is one `Name | Path | Description` table, and the handoff opens with `Done` or `Blocked` unless the caller names its own status.
- Gobbi entry now has each specialist brief write a Role for the named specialist, name its phase in Context, put the skills and docs indexes in Materials, and tell the specialist to load an index row when it bears on the Goal. Cowork and Workflow review briefs now also name the review skill's report template.
- Memory decides when to write project memory or a session record. Every `memory/` directory is in `memory.md`. `record.md` covers `sessions/` only.
- Sessions no longer keep an ontology directory. The session `README.md` holds only the common matters every agent must read.
- Partner is now a short manual for a manager agent. The manager launches a Codex, Claude Code, or Grok CLI itself as a background process, learns when the run ends, reads its final message and changed files, and follows up by resuming the run's session. It documents three access levels with each runtime's flags: read-only, workspace-write, and full-access, which needs user authorization. The read-only, workspace-write, and resume commands were measured on codex-cli 0.167.0, Claude Code 2.1.319, and grok 1.0.70.
- Partner moved out of the Gobbi entry skill to its own top-level skill, `skills/partner/`. It holds no Gobbi content, so it no longer sits under `skills/gobbi/`.
- A user can now invoke Partner directly. It runs the runtime the user names, or asks which one when none is named.
- Coding Modularization maps to Ontology's six fields plus code's caller contract, which is for each public class and function and separates an Ontology unit that computes from an Ontology unit that changes state. The Ontology Record mapping table and the id-case rule are gone.
- Coding Execution replaces an added Ontology unit that repeats an existing Ontology unit's knowledge with a call to that Ontology unit, and returns a change that breaks an existing Ontology unit's definition as a design choice instead of working around it. The code study template's Sources field also asks how each source's evidence applies to the question, as the Authoring and Design templates do.

## 1.3.3 - 2026-10-01

This patch adds phase roles, ontology support, and session-start settings checks. By project decision,
1.3.3 continues the patch sequence despite feature additions and breaking role-name changes; it is an
exception to Semantic Versioning.

**Upgrade:** Replace `developer`, `author`, and `designer` calls with the corresponding `coding-*`,
`authoring-*`, and `design-*` roles. Choose `leader` for ideation, `planner` for planning, `executor` for
execution, and `reviewer` for review. Update Claude `Agent(...)` permissions and rerun the matching runtime
setup script to create `memory/ontology/`. Codex setup also adds the new role files; Claude Code and Grok load
them from the updated plugin. Update Cursor project adapters from the new Cursor role contracts. Setup leaves
existing Claude settings and old project role files untouched; update permissions and remove obsolete role
files after migrating callers.

### Added

- Added twelve phase roles. The fourteen roles, in order, are manager, assistant, coding-leader,
  coding-planner, coding-executor, coding-reviewer, authoring-leader, authoring-planner,
  authoring-executor, authoring-reviewer, design-leader, design-planner, design-executor, and
  design-reviewer. The twelve names after assistant are phase roles. Leader is ideation.
  Planner is planning. Executor is execution. Reviewer is review. Coding is software.
  Authoring is durable writing. Design is visual work.
- Added a setup proof that the settings `claude.sh` creates allow every role and every permission skill, that
  setup messages report the true entry counts, and that `codex.sh` writes every role's TOML.
- Added the `ontology` preference skill, based on Palantir Foundry's Ontology. An ontology models a domain's
  decisions: the data they use, the logic that evaluates them, the actions that carry them out, and the security
  that governs them. The skill sorts each domain concept into one of nine kinds with Palantir names: Object
  type, Property, Link type, Interface, Function, Action type, Automation, Process, and Security policy. Every
  unit states five facets: Definition, Responsibility, Boundary, Relationship, and Properties. Each facet has
  two test questions that a reviewer answers from the record alone. Its rules include that Functions return
  results and only Action types commit changes, that each fact has one writer, that a rule or decision people
  must review is stored as data, and that an agent or automation never holds a grant that the person or owner it
  acts for lacks. Each unit has the same keys, `null` when empty: `status`, `deprecation`, and the facets
  `definition`, `responsibility`, `boundary`, and `relationship`, then one kind block of Palantir field names,
  such as `primaryKey`, `dataType`, and `operations`. Closed values are UPPER_SNAKE, as in Palantir's API, and
  Action type ids are kebab-case. Each template states its kind's rules and review checklist, and SKILL.md indexes
  the templates. `scripts/ontology.py`, which needs only Python 3.9, creates, extends, lists, shows, and validates
  area files. The skill ships one Flight example file per kind.
- Added a seventh Memory category, `memory/ontology/`, with one YAML file per bounded area of the domain model.
  Setup now creates and checks `memory/ontology/README.md`, and the setup proof expects eight README stubs. In
  an existing project, run setup again to create them; it leaves existing files untouched. Until then, setup
  `--check` fails on the missing directory.
- Added a session ontology at `{session-root}/ontology/<area>.yaml`. Each area file starts from its Memory copy,
  or from the templates when none exists. Ideation writes the domain units it designs, Execution updates a unit
  that a built artifact changes, and Review only reads the file. Workflow Wrap-up and Cowork Wrap-up promote
  each file that passes the record checklist into `memory/ontology/`. They stop on a unit change that no
  accepted handoff names.
- Added an `ontology.md` child to Authoring and Design Execution and Review. The Execution children apply
  Ontology to what the task builds, and the Review children list the questions a reviewer asks.

### Changed

- SessionStart runs the runtime setup check. Grok delivers it once on Stop. The gobbi entry skill no longer probes layout.
- Removed Principle 5, Say/Write Plainly, from the principles skill. The remaining principles are numbered 1 through 7. The remind hook no longer says user-facing messages must be structured rather than narrative.
- This checkout loads Claude, Codex, and Grok from `plugins/gobbi`. Cursor agents stay in `.cursor/agents`
  until a Cursor plugin load is proven. `.cursor/skills` is not a second skill tree, because Grok scans it.
  Grok in this checkout is `/gobbi:gobbi`. The minimum Claude allow list includes `discussion` and
  `delegation`. The Codex checker does not require `.codex/config.toml`.
- Claude and Grok files use `model` and `effort`. Codex uses `model` and `model_reasoning_effort`.
  Cursor uses the form `model: <id>[effort=<effort>]` and no separate effort key.
- Claude executors (coding-executor, authoring-executor, and design-executor) use `claude-opus-5-5` at `high`.
  Codex files for those roles use `gpt-6-astra` at `high`.
- Claude reviewers (coding-reviewer, authoring-reviewer, and design-reviewer) use `claude-sonnet-5-5` at `xhigh`.
  Codex files for those roles use `gpt-6.1-sol` at `high`.
- Every other Claude role, including manager and assistant, uses `claude-sonnet-5-5` at `high`.
  Codex files for those roles use `gpt-6.1-sol` at `high`.
  Cursor manager and assistant stay `grok-4.7[effort=xhigh]`.
- Every Grok role, including manager and assistant, uses `grok-4.7` at `xhigh`.
- Every Cursor role except manager and assistant uses that role's Claude model and effort in the bracket form.
- The Cursor parent session pin stays `grok-4.7[effort=high]`.
- Review goes to the phase reviewer for its subject. `coding-reviewer` reviews software, `authoring-reviewer`
  reviews durable writing, and `design-reviewer` reviews visual work. A reviewer may create or run anything a
  check needs, and it never edits the target or its source inputs. Manager, Delegation, Cowork, Workflow, and
  the Coding, Authoring, and Design Review skills route Review this way. Each artifact class in a subject
  (`code`, `docs`, or `design`) gets its own reviewer. Review reports live at `<class>/<runtime>/` below the
  review directory, and the review passes only when every class passes.
- Setup installs and allows fourteen roles. Setup messages compute their counts from the role and skill lists.
  Setup does not edit an existing `.claude/settings.json`, and it does not delete old role files from a project
  that already has them.
- Re-synced the fourteen `.cursor/agents/` copies with the canonical Cursor contracts.
- Coding, Authoring, and Design Ideation, Execution, and Review now apply the `ontology` skill. All six
  Ideation and Review checklists list it as a governing source, and each Ideation checklist flags a unit that
  lacks a facet. Each Review skill loads the session area files and their copies in `memory/ontology/`.
  Authoring Execution and Design Execution are still placeholders and now carry one line that applies Ontology.
  Coding Modularization is now the code form of the facets. Every new or changed directory, file, public class,
  and public function gets five facet lines: Conceptual definition, Responsibility, Boundary, Relationship, and
  Properties. A public class or function also gets a caller contract, and Modularization maps its parts to the
  record's Function and Action type fields. Code that realizes a Function changes nothing, and each Action type
  has one public entry point; the Coding Review checklist flags a break of either rule. The Modularization
  examples now use an `airline/flight.py` module from the Flight sample.
- Authoring Ideation and Design Ideation now use four flat templates: `ideation-index.md`, `ideation-NN.md`,
  `discussion-index.md`, and `discussion-NN.md`. This is the same record contract as Coding Ideation. Requirements
  live only in the ideation part. A Discussion topic links its decision to the Design heading, and that heading
  holds the chosen option, why it won, the trade-offs, and the reopen condition. Removed the two Ideation
  `ontology.md` files. Facets, kinds, vocabulary, and storage stay in the Ontology skill.

### Removed

- **Breaking:** Removed the developer, designer, and author role files; use the domain's phase roles instead.

### Fixed

- Quoted the design-executor description in the agent markdown files. An unquoted colon in "visual work: UI" made YAML treat the description as a nested mapping, and those files failed to parse.


## 1.3.2 - 2026-09-25

This patch adds the `coding-object-oriented-programming` preference skill and Coding Principles.

### Added

- Added the `coding-object-oriented-programming` preference skill to the `coding` domain. It sets defaults for
  class, interface, and public API design and holds entries for the four OOP principles, the five SOLID
  principles, and 20 design patterns. Coding Ideation loads it, and Coding Execution and Coding Review load it
  for class work. Its guidance against one-implementation and one-method interfaces is a soft default, not a
  ban, and each `solid.md` entry has a description, a good example, and an anti-pattern.
- Added Coding Principles (`coding/principles.md`) with six design principles for procedural and
  object-oriented code: simplicity, modularization, reusability, readability, naming, and intuitive public
  API. Coding Ideation, Coding Execution, and Coding Review link it directly.

### Changed

- Coding Ideation studies with the `coding-object-oriented-programming` skill and Coding Principles, discusses
  the design with independent subagents, and defines each new or changed directory, file, public class, and
  public function by its conceptual definition, responsibility, boundary, and relationship. Callers now supply
  a draft location for unconfirmed work, and Workflow passes one under `{session-root}/tmp/`. Coding Ideation
  shows a tree, schema, and diagram, stops for user confirmation, resumes from the recorded answer, and
  records each decision once. It replaces the four design levels (Architecture and Structure, Strategy and
  Policy, Pattern and Class Diagram, and Public Contract) with three: Conceptual Definition, Class and
  Function Design, and Codebase Structure. Each level starts with `Inherited`, `Not applicable`, or
  `Material change` and is never empty. Coding Ideation uses flat templates and flat results.
- The Coding Ideation checklist adds an Overengineering category with six items: units or options with no
  present need, patterns with no recorded force, forwarding units and one-function classes, excess units,
  one-file directories, and learning depth. It also flags an unconfirmed design, options from one agent,
  private helpers in the design, a decision written in both Discussion and Design, and a result file outside
  the output root's top level or missing from its index. Its design items now check each unit's four
  Modularization terms and each level's label.
- Coding Planning derives leaves and writer frontiers from the accepted design, and uses the caller's topic
  contract as the design when no Ideation ran. The Design fields in its plan and task templates link the
  design instead of restating it. Its checklist adds an item for a leaf or writer frontier that the design
  does not support. Coding Planning uses flat templates and flat results and is no longer marked as a draft.
- Coding Execution applies Coding Principles while writing code and records the design in its handoff when no
  Ideation ran. Its checklist pass now covers only the Coding Review categories the change touches, and its
  handoff records the result.
- Coding Review loads Coding Principles and defines each `review-depth` token. Its checklist adds 26 items
  from Coding Principles and the OOP docs (9 apply only to object-oriented code) and renames "Unintended
  Overengineering" to "Overengineering". Coding Review is no longer marked as a draft.
- Claude role contracts use `claude-opus-5-5` at `high`, and the assistant contract now sets `effort: high`.

### Removed

- Removed `coding-execution/handoff.md`. Coding Execution returns the Delegation Handoff with its own
  fields.
- Removed the optional Requirements snapshot templates from Coding Ideation.

## 1.3.1 - 2026-09-21

This patch includes the breaking removal of the Startup family.

### Changed

- Wrap-up Phase 2 writes a tracked Memory work Note and extracts accepted knowledge into Memory
  homes. Phase 3 still commits, merges, and returns a response-only Git/recovery Note that cites
  that path.
- Grok role contracts use `grok-4.7`. Cursor manager and assistant, and the Cursor parent
  start instruction, use the same model at `high`.
- Codex role contracts use `gpt-6-astra` at `high`.

### Removed

- **Breaking:** Removed the Startup family (Interview, Project Design, Roadmap, and Bootstrap)
  and its discovery name without an alias. Direct calls and `skills/startup/` paths no longer
  resolve.

## 1.3.0 - 2026-09-21

This minor is a project exception to Semantic Versioning 2.0.0 rule 8: Gobbi remains a 1.x minor despite incompatible public skill, agent, and mode removals.

### Added

- Added developer, designer, and author role contracts. They are subject specialists. Designer owns visual work
  including UI, images, video, presentations, reports, and other visual artifacts. Pipeline work comes from
  the Delegation prompt and loaded skills.
- Added the navigation-only `coding` domain for discovering three direct operations: `coding-ideation`,
  `coding-execution`, and `coding-review`.
- Added placeholder navigation-only `authoring` and `design` domains. Each discovers three direct operations:
  `{domain}-ideation`, `{domain}-execution`, and `{domain}-review`. Child procedures are not written yet.
- Added a placeholder `handoff.md` beside `coding-execution`, `authoring-execution`, and `design-execution`.
- Added `report.md` beside each review skill, a placeholder `design-review` checklist, and Evaluation-based
  draft `SKILL.md` files for `coding-review`, `authoring-review`, and `design-review`.
- Added compacted `SKILL.md` files and domain-specific requirements, discussion, and ideation templates for
  `coding-ideation`, `authoring-ideation`, and `design-ideation`. Each idea part's Design headings follow that
  domain's design ladder. Phase 2 is Study and Discuss. Phase 3 is Design. Design Ideation decides from two
  image passes — greybox structure, then styled direction — and lists illustration PNGs in the result.
  Each ideation checklist is a tight problem-sign list with a three-line header.
- Added Planning-based draft `SKILL.md` files and domain-specific plan and task templates for
  `coding-planning`, `authoring-planning`, and `design-planning`.
- Each domain ideation skill now absorbs Study as rough frame, inspect, and compare steps. The required
  discussion view records topic groups keyed to the Design headings (topic, discussion, decision) and a
  pointed Study ledger below. Authoritative ideation parts define the work and the idea for planning and
  execution.

### Changed

- Workflow Ideation and Planning skip independent `REVIEW`. Those units use `DISCUSSION → WORK → RECORD`
  and write a receipt from self-verified WORK. Execution tasks and Wrap-up still run `REVIEW`.
- Workflow has no numeric pass cap. REVISE continues while an authorized in-contract correction remains.
  FAIL means a safe correction is unavailable. `iteration-N` remains an evidence counter.
- `configuration.md` no longer stores live TODO, progress, or idle state. Workflow updates it only when a
  phase `handoff.md` is written. Cowork updates it only at topic PASS. Those updates are pointers only.
- Workflow SKILL.md has no Workflow Frame section. Unique REVIEW and RECORD rules live in Procedure.
- **Breaking:** Independent agent review replaces the evaluation name: Workflow stage `REVIEW`, Cowork call `review` and
  TODO `CW · Review`, token `review-depth`, and paths `review/`. User Review and self-review are unchanged.
- Workflow Execution RECORD now writes the receipt, continues REVISE on a new `iteration-N`, and stops on
  FAIL. Cowork `Accepted topics` is append-only. Authoring and Coding review checklists name the agent pass
  independent review.
- Memory is a preference skill. One `SKILL.md` describes the memory tree and per-directory conventions.
  Category child skills are removed. Temporary Record and Memorize are not Memory actions.
- Wrap-up Note names a Memory directory. Workflow Execution names stage REVIEW, not a user-called review.
  Partner no longer says `eval`. Process memory describes Review as the live independent pass.
- **Breaking:** Gobbi routes only Cowork or Workflow. Agent Teams is removed. Partner default timeout is 3600 seconds.
- Gobbi Setup is a child of Gobbi at `gobbi/gobbi-setup/`. Setup scripts live in `gobbi/scripts/`.
- **Breaking:** Setup is not a skill. Per-runtime guides live at `gobbi/setup/{claude,codex,cursor,grok}.md`. Scripts stay
  in `gobbi/scripts/`.
- Setup scripts are per-runtime under `gobbi/setup/scripts/{claude,codex,cursor,grok}.sh`. Shared helpers
  are `gobbi/setup/scripts/common.sh`.
- Discussion is an operation skill. Its SOP is understand the task, study options with subagents, then decide
  with the user. Structural choices get a schema, diagram, or generated image when text alone is hard to
  compare. The Decision Question card is removed; the runtime ask tool is the ask.
- The Startup conductor skill is removed. Interview, Project Design, Roadmap, and Bootstrap remain as
  independently loadable operations.
- Removed Coverage Account tables from domain child checklists. `coding-review` was the only remaining
  child checklist that still had one. The Checklist skill template and its own document checklist keep the
  account.
- Manager and assistant role contracts now match the thin specialist shape: identity, Responsibility, In scope,
  and Out of scope. Skills-to-load tables and status vocabularies live in the loaded mode and Delegation brief.
- Every role intro names what that agent considers while working. Responsibility is the quality bar the role
  owns. In scope is four CRUD operations, then named specialist subjects. Out of scope bullets start with Never.
  Designer subjects now include visual materials, design concept, and layout, kept separate from composition.
- Delegation Role is a subject specialist (developer, designer, or author). Phase (ideate, plan, implement,
  review) lives in Task and the skills index, not in a pipeline role name.
- Delegation no longer owns the Gobbi root-pair protocol. Specialists validate roots as Gobbi specifies.
  Every brief includes a skills index of skill, path, and description and a docs index of doc, path, and
  description; delegated agents load a listed skill or document only when the assignment cannot proceed
  without it.
- Principles dropped Why, Anti-pattern, and the Practice label while keeping every practice bullet. The
  description and intro now require every agent to follow the principles. Principles 5 (scope contract)
  and 6 (docs as memory) were removed; the remaining eight items are numbered 1–8.
- Domain families now require at least two independently loadable direct children, each truthfully classified as
  an operation, tool, or preference, instead of requiring one child of every type.
- **Breaking:** General discovers applicable operations through the `coding` domain and sequences matching children as their
  dependencies become current. Cowork and Workflow keep their existing conduct and select matching children
  directly inside current stages. Runtime specialist roles load those children directly.
- The shared code-review checklist moves from
  `.gobbi/projects/gobbi/skills/code-review/checklist.md` to
  `.gobbi/projects/gobbi/skills/coding/coding-review/checklist.md`. Coding Execution and Coding Review consume the
  moved baseline directly.
- The documentation checklist moves from
  `.gobbi/projects/gobbi/skills/execution/docs/checklist.md` to
  `.gobbi/projects/gobbi/skills/authoring/authoring-review/checklist.md`. Authoring Review consumes
  the moved baseline.
- Cowork, Workflow, and Delegation route ideate work to `coding-ideation`, `authoring-ideation`, or
  `design-ideation` by subject.
- Cowork, Workflow, and Delegation route plan work to `coding-planning`, `authoring-planning`, or
  `design-planning` by subject.
- Discussion no longer loads a separate Study skill. Bounded design-evidence study belongs to the matching
  domain ideation skill. Discussion consumes evidence and records the user's decision; it does not replace
  that study or decide for the user.

### Removed

- **Breaking:** Removed the `cli`, `desktop`, `electron`, `go`, `html-css`, `python`, `react`, `typescript`, and
  `web` skill families and discovery names without aliases. Direct calls and `skills/<family>/` paths for these
  families no longer resolve.
- **Breaking:** Removed the top-level `code-review` skill and discovery name without an alias. Consumers must
  replace direct `code-review` calls with the `coding-review` child under `coding` and replace
  `skills/code-review/` paths with `skills/coding/coding-review/`; old calls and paths no longer resolve.
- **Breaking:** Removed the top-level `execution` skill and discovery name without an alias. Dispatch uses
  `coding-execution`, `authoring-execution`, or `design-execution` by writer frontier.
  `Skill(execution)` and `skills/execution/` paths no longer resolve.
- **Breaking:** Removed the top-level `evaluation` skill and discovery name without an alias. Independent
  critique now uses `coding-review`, `authoring-review`, or `design-review` by subject.
  `Skill(evaluation)` and `skills/evaluation/` paths no longer resolve.
- **Breaking:** Removed the top-level `ideation` skill and discovery name without an alias. Design work
  now uses `coding-ideation`, `authoring-ideation`, or `design-ideation` by subject.
  `Skill(ideation)` and `skills/ideation/` paths no longer resolve.
- **Breaking:** Removed the top-level `planning` skill and discovery name without an alias. Decomposition
  now uses `coding-planning`, `authoring-planning`, or `design-planning` by subject.
  `Skill(planning)` and `skills/planning/` paths no longer resolve.
- **Breaking:** Removed the top-level `study` skill and discovery name without an alias. Design-evidence
  study now lives in `coding-ideation`, `authoring-ideation`, or `design-ideation`.
  `Skill(study)` and `skills/study/` paths no longer resolve.
- **Breaking:** Removed the `executor`, `leader`, and `evaluator` agent roles without aliases. Dispatch uses
  developer, designer, or author plus a named phase. `Agent(gobbi:executor)`, `Agent(gobbi:leader)`, and
  `Agent(gobbi:evaluator)` no longer resolve.
- Removed the unreleased `coding-evaluation` child. Coding Review remains non-gating and owns the shared code
  checklist; Generic Evaluation remains the independent gate and retains verdict authority.

## 1.2.4 - 2026-08-30

### Fixed

- Ideation and Planning evaluation no longer demand executor-owned implementation details. Managers deliver
  `evaluation-depth` in evaluator briefs, and Evaluation honors a supplied token.

## 1.2.3 - 2026-08-28

### Fixed

- Ideation now follows the caller-supplied design and decision scope, compares supported participant suggestions
  and critique before user decisions, and keeps detail-only out-of-scope findings from reopening accepted design.

## 1.2.2 - 2026-08-23

This patch includes a new public operation and a moved public checklist as project exceptions to Semantic
Versioning 2.0.0 rule 7, following the v1.2.1 precedent.

### Added

- Independent `code-review` inspects the actual code, performs and locks an explicit checklist-free critical
  review, then writes one caller-owned, non-gating report with applicability accounting, Problems,
  Improvements, Strengths, and Gaps. This supersedes the 1.2.0 removal of the separate Code Review operation
  without changing released history.

### Changed

- The reusable language-independent code checklist moves from
  `.gobbi/projects/gobbi/skills/execution/code/checklist.md` to
  `.gobbi/projects/gobbi/skills/code-review/checklist.md`. Its 26-category baseline now covers project, design
  and development, and conditional product lifecycles; Execution and Evaluation consume the same source.

## 1.2.1 - 2026-08-21

This patch includes new public operations as a project exception to Semantic Versioning 2.0.0
rule 7, following the v1.1.3 precedent.

### Added

- Standalone `gobbi-setup` creates only a consumer project's missing Gobbi layout, instruction
  placeholders, Claude Code settings, and Codex role contracts, then reports conditions it cannot
  change. Gobbi entry does not run it.
- `scripts/sync-plugin-package.sh` derives `plugins/gobbi/{skills,agents,runtimes}/` from the canonical tree.
  `--check` exits non-zero on any divergence and `--materialize` rebuilds it, so the package is generated
  rather than hand-synced. `hooks/` and the four plugin manifests stay package-owned and untouched.

### Changed

- The plugin's non-Claude role contracts move from `role-variants/{runtime}/` to `runtimes/{runtime}/`, and
  `.cursor-plugin/plugin.json` and `.grok-plugin/plugin.json` declare the new paths. Canonical keeps all four
  runtimes together under `.gobbi/projects/gobbi/agents/{claude,codex,cursor,grok}/`; only the published
  package differs, because a plugin's `agents/` directory is scanned recursively and any subfolder there
  becomes live agent surface.
- Cowork and Workflow wait after Configuration until the user delivers the work. Workflow waits at each
  phase User Review TODO for Continue or Stop. Continue is not a design question. Inside later phases, work
  stays autonomous until the next User Review.
- Partner writes the authorized worktree set, including write set `runtime-directory`. Delegation briefs name
  Role, a world-best quality bar, and the minimum result.
- Evaluation is critique-first and writes `report.md` plus working `checklist.md`. Checklist records coverage
  accounts. Workflow and Cowork consume complete report-and-checklist pairs and only the contract-gate
  verdict.

### Fixed

- Each runtime now loads its own plugin hook file, and the Claude Code command resolves again through
  `${CLAUDE_PLUGIN_ROOT}`. Claude Code keeps the default `hooks/hooks.json` on `UserPromptSubmit`, while
  `.codex-plugin`, `.grok-plugin`, and `.cursor-plugin` point Codex, Grok, and Cursor at
  `hooks/codex-hooks.json` (`UserPromptSubmit`), `hooks/grok-hooks.json` (`Stop`), and
  `hooks/cursor-hooks.json` (`sessionStart`). The package's `stop-remind.sh` becomes `hooks/remind.sh`, taking
  the runtime name as its first argument instead of probing for its host, and drops the per-turn lock. The
  Grok install section no longer tells users to copy hook files into `~/.grok/hooks/`.

## 1.2.0 - 2026-08-16

### Changed

- Role contracts are now identity-and-load maps. Each of the 20 canonical files keeps frontmatter,
  identity, characteristics, skills to load, out of scope, and status. Procedure lives in the owning
  skills. Plugin agents remain the five Claude-fronted Markdown files for Claude Code and Grok.
  Canonical folders are `.gobbi/projects/gobbi/agents/{claude,grok,codex,cursor}`.
- Delegation now owns the specialist root-pair protocol. A brief supplies both Gobbi roots as
  absolute expanded paths or supplies neither. Specialists validate the three sentinels and stop on
  `NO_GOBBI_ROOT` tokens. Gobbi 1.1 remains the manager entry owner.
- Git now owns continuation write-safety. Specialists re-`cd` to the worktree, write with the
  absolute worktree path, run `git -C <worktree-abs>`, re-anchor by naming the changed file,
  re-state scope and status each continuation turn, and never push from a specialist continuation.
- Gobbi now presents four runtimes: Claude Code, Codex, Cursor, and Grok. Cursor participants are
  checkout-local `.cursor/agents` and `.cursor/skills`. Start the parent as `grok-4.6[effort=xhigh]`.
  The binary is `cursor-agent`, never bare `agent`; official help uses `agent`. No Cursor
  marketplace plugin is added. Agent Teams stays Claude-only.
- Partner policy now accepts `cursor` under the existing one-or-two cap: `disabled` or one or two of
  `{claude-code,codex,cursor,grok}`. Cursor is a named partner and Unavailable. Do not invoke `agent`
  as Gobbi Partner.
- Plugin skill wording now names Cursor. Plugin agents remain Claude Code and Grok. Stop-hook headers
  name currently wired consumers and do not claim Cursor hook support.
- The plugin `agents/` directory is a flat Claude Code and Grok projection (`{role}.md` only).
  Canonical runtime folders stay under `.gobbi/projects/gobbi/agents/{claude,grok,codex,cursor}/`.
  Codex custom agents remain repository-local `.codex/agents/{role}.toml` and are not a plugin
  component. Plugin descriptions name skills for all four runtimes and plugin agents only for
  Claude Code and Grok.
- Gobbi now includes a read-only project prerequisite checker for Claude Code team, role, skill, and
  permission settings; Codex agent, feature, skill, and instruction settings; Grok agent, skill, and
  `.agents/agents` sibling settings; Cursor agent, skill, and `.cursor` pair settings; the
  project-keyed `.gobbi/` layout; effective `.gitignore` ownership; and installed `claude`, `codex`,
  `cursor-agent`, and `grok` CLIs.
- Gobbi, Partner, and Agent Teams now follow the compact Gobbi Skill structures. Gobbi retains only entry and
  routing, Partner is a write-capable Tool Manual that requires one exact session directory and writing path
  in every Delegation prompt, and Agent Teams prefers re-delegating coherent follow-up work to a context-ready
  teammate under a fresh complete brief.
- Partner now saves one authoritative result inside the caller's session directory and returns a separate
  compact final Handoff. The caller starts each launch through one local wrapper subagent so remaining
  runtimes can run in parallel. Codex, Claude Code, and Grok launches use the measured write-capable
  commands, and any unexpected session or project write, invalid result, or Handoff mismatch stops
  acceptance.
- Cowork now uses only Fast and Light delivery. Fast skips Ideation and Planning, while Light runs bounded
  canonical Ideation and Planning before Execution. Cowork and Workflow now share session-root and
  configuration vocabulary, use aligned owner-local configuration templates, and reference the skills that
  own discussion, delegation, shaping, and runtime mechanics instead of repeating their procedures.
- Cowork session records now use topic-owned `1-ideation/`, `2-planning/`, and `3-execution/` directories plus
  a session `wrap-up/`; Workflow uses the same lifecycle directories without the topic wrapper. Both modes
  write drafts and other unfinished inputs to caller-named paths below `tmp/`, then organize accepted results
  and required evidence into the owning phase without a fixed temporary-package shape or filename.
- Workflow now owns its three phase procedures in one skill instead of separate phase children. Each phase
  applies `DISCUSSION → WORK → EVALUATION → RECORD` and writes a fixed `handoff.md` for completion or a safe
  terminal stop. Phase 1 studies and designs with the user, available subagents or teammates, and the remaining
  Partner launch set; after its Complete handoff, the manager proceeds autonomously from the accepted design
  or stops without asking another Workflow question. Continuation and recovery stay in the worktree and
  session directory recorded by Configuration and the latest handoff.
- Renamed `skill-writing` to `gobbi-skill` with no compatibility alias. Its domain, operation, tool, and
  preference type guides are now direct child skills with their own `SKILL.md` files.
- Gobbi Skill and each direct type-writing child now own a reusable checklist. The parent covers shared skill
  design, compactness, and source ownership with independently answerable signs; the child checklists cover
  exact operation SOPs, preference consistency, tool manuals and collections, and domain-family routing. The
  shared References contract now explicitly exempts navigation-only domain roots.
- The canonical Gobbi Skill source now includes a project-local helper that links every top-level skill into
  `.claude/skills/`, `.agents/skills/`, `.grok/skills/`, and `.cursor/skills/`. It accepts only one exact project-owned source
  tree, creates missing relative directory links, and stops on conflicts without migrating existing
  directories or writing to plugin or user-level locations.
- Skill descriptions now identify what each skill is in one or two short sentences. Each Intro states what
  the skill is and when to use it in one to three sentences across no more than two paragraphs.
- Evaluation now uses four phases and a short report template: understand the target, prepare an
  evidence-backed checklist, evaluate the target, and report the results. Checklist is now a standalone root
  skill, and its old nested path has no compatibility alias. Reports state evidence and uncertainty without a
  numeric certainty score. Its checklist template renders Project, Design and Development, and Product lifecycle
  sections with categories, broad mistake-oriented scenarios, and unchecked problem signs. Checklist defines
  the categories first, the scenarios second, and the observable problem signs third before assembling the source.
  Each review step checks coverage; checklist items avoid unnecessary subject-specific detail and use heading
  paths instead of IDs. Design and Development owns work-artifact creation, handoff, project use, maintenance,
  and change; Product is reserved for operating apps, services, libraries, and comparable products. A bundled
  evaluation checklist covers generated checklist documents.
- Evaluation now consumes general code and documentation checklist sources owned by Execution and
  operation-specific baselines owned by Ideation and Planning. Execution applies its matching checklist during
  self-review; the separate Code Review and Documentation Review operations remain removed.
- Execution keeps its evidence-led, bottom-up task procedure while strengthening YAGNI and incremental growth.
  Executors study the project's vision, philosophy, design, architecture, and live evidence before choosing an
  implementation, verify each smallest complete unit before expanding it, and add complexity only for a
  current requirement or observed failure. Each task returns a compact response-only handoff for its result,
  changes, verification, local delivery, concerns, and limits.
- Ideation now records one indexed result with an `ideation-index.md` locator, coherent numbered design
  parts, and optional nested requirements and topics snapshots. Workflow and Cowork freeze, evaluate, recover,
  and hand off the complete listed result while retaining evidence-proved legacy single-file results without
  migration.
- Planning now records one indexed result with a `plan-index.md` locator, direct numbered plan parts, and a
  numbered task hierarchy. Workflow and Cowork consume and freeze the complete listed result while retaining
  an evidence-proved legacy `tasks.md` and `plan.md` pair without migration.
- Wrap-up now uses a compact three-phase closure procedure that reconciles durable memory through
  category-owned CRUD, commits closure changes, rejects base drift, proves the accepted and resulting base
  trees agree, and returns one response-only development, research, or work Note for every terminal state from
  `wrap-up/templates/note.md`. Its reusable checklist covers closure governance, Memory reconciliation,
  exact-tree integration, recovery, and factual Note reporting.
- Memory now permits durable updates only on an explicit user call or a caller skill's named Memory stage.
  Mid-session discoveries use one ignored change-point record, while Memorize reconciles category-owned CRUD,
  merges, reorganization, stale content, and duplicates before creating new memory. No-slug legacy session
  identities and their recovery routes are removed from the active Gobbi, Cowork, Workflow, Agent Teams,
  Memory, and Git contracts.
- Discussion now understands the user's intent within the relevant project vision, roadmap, design,
  architecture, and current state, using Who, What, When, Where, Why, and How to identify material gaps. It
  studies evidence before proposing options and recommends the best-supported direction so the user can make a
  concrete decision. Material design and decision advice actively uses available subagent, teammate, and enabled
  Partner input through the active owner's participant contract, avoiding duplicate or out-of-policy runs.
  Material decisions use one shared question template through `AskUserQuestion` in Claude Code,
  `request_user_input` in Codex, the official Ask questions tool in Cursor, or
  `ask_user_question` in Grok.
- Delegation no longer classifies subagent results as `file`, `commit`, or `response-only`. Every brief now
  names one authoritative result and its acceptance evidence directly. Its `Return` section requires the
  subagent to write a final, verifiable Handoff for every terminal status and distinguishes durable locators from
  response subjects without a result-kind field.
- Study now frames reliable internal and external materials around the design, development approach, or
  decision they must improve. It remains advisory, returns a defined concise response by default, or writes one
  caller-authorized result from a compact template while keeping every studied material read-only.
- Git is now a preference skill for common repository inspection, purpose-based branches, optional worktrees,
  focused commits, explicit integration and publication, tags, recovery, and cleanup. Cowork and Workflow own
  session Git actions, Execution owns task commits, Wrap-up owns closure integration, Go Release owns tag
  specification and verification, and its named executor owns mutation. Compact issue and pull-request
  templates provide repository-agnostic fallback bodies when a project supplies no applicable template.
- New branches use `<type>/<slug>` or `<type>/<issue>-<slug>`; runtime-specific prefixes, date and session
  identifiers, agent provenance trailers, their legacy recovery paths, the separate Git conventions document,
  and the runtime posture probe are removed without migration.
- Gobbi skill dependencies now preserve policy ownership instead of using a stale isolated-skill allowlist.
  Internal References do not load their targets, and task triggers still control loading.
- Removed the repository-level `scripts/` automation. Its hard-coded synchronization, smoke, link, and fixture
  operations will be redesigned before they are reintroduced.

## 1.1.3 - 2026-08-09

### Added

- Added a navigation-only Python skill family with eleven focused children covering conventions,
  debugging, design, development, packaging, performance, project structure, release, testing,
  toolchain, and typing.
- Added a navigation-only CLI skill family for line-oriented TypeScript and Bun tools with six
  focused children covering architecture, development, interface, platform, release, and security.
  The family keeps semantic results separate from terminal presentation and requires named evidence
  for Node.js compatibility.
- Materialized both families in the Claude Code and Codex package views and verified canonical,
  discovery, package, and installed-cache parity.

## 1.1.2 - 2026-08-08

### Changed

- Cowork and Workflow now treat architecture, strategy, naming, vocabulary, functions, classes, interfaces,
  data shapes, and other structure or contract choices as design work, including small local choices. They
  require named independent input and one synthesizer; Partner-enabled design packages also require an
  independent draft and cross-review.
- Delegation now requires exactly one `file`, `commit`, or `response-only` result kind. Durable design and
  evaluation results use exact caller-named files, while intentional commit and response-only flows remain
  valid.
- Claude Plugin repository references now use depth-independent literal paths. Markdown directory checks use
  Git-ignore-aware, NUL-safe product discovery with focused checker coverage.

## 1.1.1 - 2026-08-08

### Changed

- Gobbi entry now loads Principles, Discussion, and Delegation before governed routing and uses the active
  structured user-question control for mode, slug, and partner policy decisions.
- Cowork routes topic discussion through Ideation without a separate `CW · Topic · DISCUSSION` TODO item.
- Workflow Agent Teams continuity guidance now lives inside the shared Agent Teams tool skill, and runtime
  entrypoints keep only the generated Principles content.

### Fixed

- Removed the obsolete Workflow Agent Teams child and stale references from generated package and runtime views.
- Cropped `assets/logo.png` to its alpha-visible content with a small antialiasing margin while preserving the
  original RGBA pixels.

## 1.1.0 - 2026-08-04

### Changed

- Removed the standalone `record` skill with no compatibility alias. Use Memory `Temporary Record` for
  ignored, uncommitted session evidence and Memory `Memorize` for tracked project memory. Workflow retains
  its `RECORD` stage name.
- Renamed three web skills with no compatibility aliases. Direct or explicit invocation of `web-feature`
  now breaks; use `web-development`. Direct or explicit invocation of `web-interface` now breaks; use
  `web-design`. Direct or explicit invocation of `web-topology` now breaks; use `web-project-structure`.
- Added `scripts/sync-runtime-entrypoints.sh`, which keeps the Principles section in both runtime entry
  documents generated from the canonical Principles skill.
- Removed standalone skill-specific checkers and tests. Repository scripts now cover project-level topology,
  package, smoke, link, and runtime-entry validation.

## 1.0.0 - 2026-08-01

First stable release of Gobbi, an open-source ClaudeX system for Claude Code and Codex.

### Added

- Three session modes the user selects at every fresh entry: General for ordinary assistance,
  Cowork for user-led topic-by-topic implementation, and Workflow for durable
  `Configuration → Ideation → Planning → Execution → Wrap-up` orchestration.
- Canonical skills under `.gobbi/projects/gobbi/skills/`, covering the behavioral principles, the
  three modes, delegation, evaluation, git, memory, record, wrap-up, and per-language and
  per-platform implementation domains: 28 skill roots and 62 children.
- Eight language and platform families — `css`, `desktop`, `electron`, `go`, `html`, `react`,
  `typescript`, and `web` — each routing work to the children that own its mechanics. Interface and
  experience obligations sit in the family that owns the surface, in `web/web-interface` and
  `desktop/desktop-interface`, rather than in a cross-surface skill.
- An unchecked `checklists.md` evaluation source for every child of those eight families: 52 sources
  carrying 2,196 rows under the `Perspective → Scenario → Checklist rows` hierarchy.
- Canonical agent role prompts under `.gobbi/projects/gobbi/agents/` for manager, leader, executor,
  evaluator, and assistant, with native Codex wrappers under `.codex/agents/`.
- A dual-system quality contract that keeps independent Claude and Codex drafts, reciprocal
  cross-reviews, and fresh independent evaluators, and applies no finding before the user resolves
  its disposition.
- A hookless shared plugin package at `plugins/gobbi/` that carries both runtime manifests and
  symlinked views of the canonical skills and agents.
- Repo-local runtime entry contracts at `.claude/CLAUDE.md` for Claude Code and `AGENTS.md` for
  Codex.
- Repository checks under `scripts/`: `sync-plugin-package.sh`, `test-sync-plugin-package.sh`,
  `check-codex-plugin-smoke.sh`, and `check-markdown-links.sh`.

### Known gaps

- Command-line, voice, and mobile interface and experience design have no owner. No language or
  platform family hosts those surfaces, and `react/SKILL.md` states that React Native needs
  project-specific guidance.
- What a standalone Go server process should emit, and how it captures its own crashes, has no
  owner. `web/web-observability` owns the emission contracts, but its procedure covers web and
  Electron surfaces, and no `go` child took the server process. `go/SKILL.md` records this as an
  open gap.
