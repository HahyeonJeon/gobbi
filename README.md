![Gobbi logo](assets/logo.png)

# Gobbi

Open-source orchestration for Antigravity, Claude Code, Codex, Cursor, and Grok.

<p>
  <a href="./CHANGELOG.md"><img src="https://img.shields.io/badge/version-1.4.5-blue" alt="Version 1.4.5"></a>
  <img src="https://img.shields.io/badge/runtimes-Antigravity%20%7C%20Claude%20Code%20%7C%20Codex%20%7C%20Cursor%20%7C%20Grok-black" alt="Runtimes: Antigravity, Claude Code, Codex, Cursor, and Grok">
  <a href="./LICENSE"><img src="https://img.shields.io/github/license/HahyeonJeon/gobbi" alt="License: MIT"></a>
</p>

Gobbi is an orchestration system that brings structured planning, implementation, review, and durable handoffs
to the AI coding tools you already use. You choose Cowork for user-led work that keeps related requests
together or Workflow for a fully recorded lifecycle. Gobbi never preselects the mode for you.

The name comes from 고삐 (*gobbi*), Korean for "reins."

## Install

### Claude Code

Run these commands in a Claude Code session:

```text
/plugin marketplace add HahyeonJeon/gobbi
/plugin install gobbi@gobbi
/reload-plugins
```

This checkout enables `gobbi@gobbi` in `.claude/settings.json`. It does not keep `.claude/agents`,
`.claude/skills`, or a settings `hooks` object. Claude loads agents and skills from `plugins/gobbi`. The
package has no hooks and no settings check in this release.

Allow the six Gobbi specialists in your project `.claude/settings.json`.
The roles are assistant, leader, developer, designer, author, and reviewer.
Gobbi entry makes your main agent the manager, coordinating dependencies and acting on specialist handoffs and
review verdicts. It resolves exceptions and user decisions while assigned agents produce and verify the work.
The assistant locates sources, compares revisions, extracts run
evidence for specialists, and handles named record work.
The other five are phase roles, and the named role must match the assignment phase.
Leader owns Ideation and Planning in every domain, and reviewer owns Review.
Developer, designer, and author own Execution: the developer changes code with no visual surface, the
designer changes work with a visual element, including HTML and web UI, and the author changes docs and skills.

```json
{
  "permissions": {
    "allow": [
      "Skill(gobbi:gobbi)",
      "Skill(gobbi:principles)",
      "Skill(gobbi:discussion)",
      "Skill(gobbi:delegation)",
      "Agent(gobbi:assistant)",
      "Agent(gobbi:leader)",
      "Agent(gobbi:developer)",
      "Agent(gobbi:designer)",
      "Agent(gobbi:author)",
      "Agent(gobbi:reviewer)"
    ]
  }
}
```

Gobbi reports any additional skill permissions needed by the selected mode. Approve those loads when prompted,
or add their exact `Skill(gobbi:...)` entries to the same allow list.

### Codex

```bash
codex plugin marketplace add HahyeonJeon/gobbi
codex plugin add gobbi@gobbi-workspace
```

Codex needs no Claude Code permission configuration. This checkout loads Codex skills from `plugins/gobbi`
through `.agents/plugins/marketplace.json`. Role files stay in `.codex/agents`, because Codex does not load
plugin agents; copy them by hand as described under Create the project layout below. The package declares no
hooks, so do not add `.codex/hooks.json`.

### Grok

Use Grok's Marketplace tab to browse and install Gobbi from a configured source. Add this repository in
`~/.grok/config.toml`:

```toml
[[marketplace.sources]]
name = "gobbi"
git = "https://github.com/HahyeonJeon/gobbi.git"
```

Installed Grok 1.0.4 also accepts the same source as GitHub shorthand:

```text
grok plugin marketplace add HahyeonJeon/gobbi
```

Then install Gobbi from the Marketplace tab with trust, or from the command line:

```text
grok plugin install gobbi --trust
```

Do not use Claude `/plugin` as the Grok install path. The package declares no hooks in this release, so there
is no hook to trust or inspect. Start a new Grok session in the consumer project.

A repository checkout already exposes the package through `.grok/plugins/gobbi` → `../../plugins/gobbi`. Prove
that load with `grok inspect --json`: the `plugins` list contains `name` `gobbi`, `scope` `project`,
`enabled` true, and `path` ending in `.grok/plugins/gobbi`.

Grok participants come from the plugin `runtimes/grok` roles plus official Grok subagents. This checkout
does not keep `.grok/agents`, `.grok/skills`, or `.grok/hooks`.

### Cursor

This checkout keeps `.cursor/agents` because a Cursor plugin load is not proven. Those files are symlinks
to the canonical Cursor contracts. It does not keep `.cursor/skills`, because Grok scans that directory and
would load the same skills beside `plugins/gobbi`. The package contains a Cursor manifest for an
installed plugin, with no hooks. This checkout does not load that plugin. Start the parent
session as `grok-4.7[effort=high]`. The required binary is `cursor-agent`, never bare `agent`. Official help
names it `agent`.

Cursor participants in this checkout are the `.cursor/agents` roles plus official Cursor subagents.

### Antigravity

Antigravity ships as its own synced package at `plugins/antigravity/gobbi`, because Antigravity always loads
`<plugin>/agents/*.md` using its own frontmatter schema and rejects Claude Code's `plugins/gobbi/agents/`. From
a local clone of Gobbi:

```bash
agy plugin validate --strict ./plugins/antigravity/gobbi
agy plugin install ./plugins/antigravity/gobbi
agy plugin list --json
```

Start the parent session on `gemini-4-neon-high` (`agy --model gemini-4-neon-high`). All six Antigravity
specialist contracts set `model: inherit`, because Antigravity custom subagent frontmatter accepts only model
tiers (`inherit`, `flash_lite`, `flash`, `pro`) rather than concrete model slugs.

A Gobbi repository checkout already exposes the package through `.agents/plugins.json` pointing to
`plugins/antigravity`. It does not keep `.agents/agents` or `.agents/skills` links, and the package declares no
hooks in this release.

### Create the project layout

The setup scripts and the settings check are removed from 1.4.0 and are planned to return in a later release.
Until then, create the layout by hand after install. From your project's worktree, run the shell block in
[Create the project layout by hand](.gobbi/projects/gobbi/skills/gobbi/setup/claude.md#create-the-project-layout-by-hand);
it makes `.gobbi/.gitignore` and the `.gobbi/projects/<project>/` tree with its six Memory categories, and it
is safe to run again. Commit `.gobbi/` before your first session.

Then follow the steps for your runtime. Setup is not a skill. Gobbi entry does not run it.

- Antigravity: nothing further to write. See
  [antigravity.md](.gobbi/projects/gobbi/skills/gobbi/setup/antigravity.md).
- Claude Code: allow the six specialists in `.claude/settings.json` as shown above. See
  [claude.md](.gobbi/projects/gobbi/skills/gobbi/setup/claude.md).
- Codex: copy the six specialist files from the plugin's `runtimes/codex/` into `.codex/agents/` byte for byte. See
  [codex.md](.gobbi/projects/gobbi/skills/gobbi/setup/codex.md).
- Cursor: nothing further to write. See [cursor.md](.gobbi/projects/gobbi/skills/gobbi/setup/cursor.md).
- Grok: nothing further to write. See [grok.md](.gobbi/projects/gobbi/skills/gobbi/setup/grok.md).

## Update to 1.4.5

Refresh the plugin on every runtime. Claude Code and Cursor specialists now use `claude-opus-5-6` and
`claude-sonnet-5-6`. On Codex, also copy the six files from the plugin's `runtimes/codex/` into `.codex/agents/`
again, because Codex does not load plugin agents: the assistant now uses `gpt-6.2-sol` and the other five roles use
`gpt-6.3-astra`. This release also adds the [Workbench](#workbench) skill.

## Update to 1.4.4

Install the new Antigravity plugin from `plugins/antigravity/gobbi` (`agy plugin install ./plugins/antigravity/gobbi`)
and start sessions on `gemini-4-neon-high`. Existing Claude Code, Codex, Cursor, and Grok installations can
refresh `plugins/gobbi` normally to pick up Antigravity Partner support and the updated entry script.

## Update to 1.4.3

Refresh the plugin and any copied specialist role files together. For a session already in progress, keep
its accepted decisions and passed review points, then use the current Planning guidance for pending tasks.
The plan now records when verification is needed and which work depends on it. Managers advance from the
owners' verified handoffs and planned review verdicts, with remaining in-scope refinement at checkpoints.
When only Low corrections remain, the writer fixes them and passes the affected checks before acceptance.

## Migrate a checkout with the separate manager role

Version 1.4.2 removes the separate manager role. This breaking change ships as a patch in the 1.4 series.
Start the main agent through Gobbi entry. Remove the old `Agent(gobbi:manager)` permission and any
Gobbi-installed `.codex/agents/manager.toml` or `.cursor/agents/manager.md` copy or link. Update the six
specialists from the same plugin revision. Entry now reports `runtime_agents_root` for the active runtime.

## Upgrade to 1.4.1

Version 1.4.1 has breaking changes and keeps a patch version. By the user's explicit decision this is an
exception to Semantic Versioning, as 1.3.3 and 1.4.0 were. The breaking changes are review at the plan's review
points instead of after every task, and the entry script.

- A plan written before 1.4.1 has no `## Review Points` section, and Workflow returns it to Planning. Before you
  continue a session that is in progress, add the section to its plan, covering every task and the final integrated Goal.
- Workflow no longer reviews each Execution task. A task between points is accepted on its own passed checks,
  and the record of each review point lives in `3-execution/review-NN/`.
- Cowork commits accepted work locally when a review point passes, without waiting for `commit`. Merge, push,
  and closure still need your call.
- Gobbi entry now runs `skills/gobbi/scripts/entry.py`, which only reads. It needs Python 3.9 or later and Git
  2.31 or later on the path, and your runtime may ask once for permission to run it.

### From 1.3.3 or earlier

Version 1.4.0 has breaking changes and keeps a minor version. By the user's explicit decision this is an
exception to Semantic Versioning, as 1.3.3 was. The breaking changes are the removed skills, the five phase
roles that replace the twelve domain phase roles (that release retained manager and assistant), the removed setup scripts and hooks,
and the renamed terms.

The five phase roles replace the previous phase roles. Replace each
old role call by its phase:

| Old role | New role |
|---|---|
| `coding-leader`, `coding-planner`, `authoring-leader`, `authoring-planner`, `design-leader`, `design-planner` | `leader` |
| `coding-executor` | `developer` |
| `design-executor` | `designer` |
| `authoring-executor` | `author` |
| `coding-reviewer`, `authoring-reviewer`, `design-reviewer` | `reviewer` |

Work with a visual element, including HTML and web UI, goes to `designer`. Put the domain expert in the brief's
Role instead of the role name.

Then update each runtime by hand, because the setup scripts no longer exist:

- Claude Code: in `.claude/settings.json`, replace the twelve old `Agent(gobbi:...)` phase-role entries with
  `Agent(gobbi:leader)`, `Agent(gobbi:developer)`, `Agent(gobbi:designer)`, `Agent(gobbi:author)`, and
  `Agent(gobbi:reviewer)`. The plugin supplies the roles.
- Codex: refresh the six specialist files in `.codex/agents/` from the plugin's `runtimes/codex/` copies. Delete the twelve old
  role files after you migrate their callers.
- Cursor: update projects that use `.cursor/agents` from the [Cursor role contracts](plugins/gobbi/runtimes/cursor/).
- Grok: the plugin supplies the roles. If you installed a Gobbi Grok hook earlier, remove its copy from
  `~/.grok/hooks/`.

The setup scripts and the settings check are planned to return in a later release. Until then, no hook checks
your settings, and nothing edits an existing `.claude/settings.json` or deletes old role files for you.

## Start your first session

Give Gobbi a concrete objective:

```text
Antigravity: /gobbi prepare the next release
Claude Code: /gobbi prepare the next release
Codex:       $gobbi prepare the next release
Grok:        /gobbi:gobbi prepare the next release
```

This checkout's Grok load is `.grok/plugins/gobbi`, so the entry is `/gobbi:gobbi`. Do not use `/local:gobbi`.
That name belonged to `.grok/skills/gobbi`, which this checkout does not register. Do not invent a `$gobbi`
alias for Grok.

Gobbi uses the mode, privacy-safe session slug, and Partner policy you supply, and asks for missing choices.
Choose Cowork or Workflow and a Partner policy of `disabled` or one or two of `antigravity`, `claude-code`,
`codex`, and `grok`. When setup is complete, a request you already supplied can proceed.

## Cowork

Cowork is the fast path for implementation work that you direct request by request. Related requests stay in
one topic; a new topic starts only when you ask for one or approve the manager's proposal. It uses the same
Ideation and Planning as Workflow, and runs each only when a request needs it before verified Execution.

The manager can move a pending review point when a user flow becomes testable, a dependency is about to
be used, or new risk warrants earlier feedback. The final point verifies the integrated Goal. The
manager assigns local commits of accepted work when a point passes, and you can still call `review` or `commit`
at any time. Closure runs only when you request it. One isolated branch and linked worktree hold the session, keeping
your main checkout separate from the ordered local commits.

## Workflow

Workflow is the durable path for work that needs recorded decisions and quality gates. It follows:

```text
Configuration → Ideation → Planning → Execution → Wrap-up
```

For each task, the manager selects ready work and settles any open decision, the specialist produces and
verifies the result, and the assistant records the outcome. New consultation is needed when a decision is
unsettled. Records link the original evidence, and their writing can overlap the next task once its inputs
are verified and any required review has passed.

The plan places independent reviews where their verdicts inform dependent work and at the final integrated
Goal. When only Low corrections remain, the writer fixes them and passes the affected checks before the
manager accepts the result.

After Configuration, Workflow proceeds with delivered work and waits only when the request is missing.
Phase 1 studies the project and develops the design with the user, available subagents or teammates, and
the remaining Partner launch set.
After each Complete phase handoff, Workflow waits at that phase's User Review for Continue or Stop.
Continue is not a new design question. Inside later phases, work stays autonomous until the next User Review.
Recorded evidence can rebuild the active route after a context boundary. A task advances on its
passed checks until the review point that covers it; a review point and Wrap-up must accept the frozen result
before work that builds on them advances. Workflow uses one isolated branch and linked worktree
for the full session.

## Partner

Partner is an optional session-wide policy selected after the mode and applicable slug. The policy is
`disabled` or one or two of `{antigravity,claude-code,codex,grok}`. The launch set is the selected names minus
the active runtime. An empty launch set after that skip is valid and is not rewritten to `disabled`.

With `disabled`, Gobbi makes no external runtime calls. With a named set, Discussion and Review start a
partner run from the launch set when the work calls for one. The manager launches each partner CLI itself as a
background process, with no wrapper agent, and gives it a Delegation brief and the access level the work
needs: read-only, workspace-write, or full-access only when you authorize it. On completion, the manager reads
the status and exceptions and directs the consumer to the result. The appropriate authorized owner inspects
changes and performs required verification, while the manager resolves exceptions and may resume the partner
session for a follow-up. A failed launch is recorded as Unavailable evidence.

Cursor remains a supported runtime but is not a partner, because its print mode failed authentication when
measured. The active runtime decides what to accept and remains the session authority.

## Cleansing

Run `/gobbi:cleansing` (Codex: `$cleansing`) when code, visual work, or docs have grown messy. Gobbi sends the
subject to the child for its main result: Code Cleansing, Design Cleansing (including HTML and web UI), or
Docs Cleansing. It asks how deep (code: Module, Class, Function; design: System, Component, Element; docs:
Set, Document, Passage) and how bold (aggressive, moderate, conservative) refactoring or restructuring,
renaming, and removing may go, and who may checkpoint each step (a commit or, for design files outside git, a
saved version or copy). It maps what each Ontology unit is for, shows you a simpler target, and changes files only after you approve it. What the subject does,
shows, or tells its reader stays the same. Only you can start it.

## Socratic Method

Run `/gobbi:socratic-method` (Codex: `$socratic-method`) to understand a subject in depth, physical or
conceptual. Gobbi asks the subject and where to write the result, then two agents work in rounds: one studies
the subject and breaks it into defined components, actions, and relations; the other challenges that
understanding until no real gap is left. The result is one document from a template, with sources, open
questions, and the challenge log. Only you can start it.

## Ontology

Agents load Ontology (`gobbi:ontology`, Codex: `$ontology`) when they create, split, merge, rename, review, or
cleanse an Ontology unit of work, as Principle 8 requires. It defines an Ontology unit by six fields: definition, responsibility,
boundary, relations, dependencies, and properties. It keeps one term, one shape, and one home for each concept.
Each domain adds its own fields in its own skill.

## Workbench

Use [Workbench](.gobbi/projects/gobbi/skills/workbench/SKILL.md) (`gobbi:workbench`, Codex: `$workbench`) when a
Coding, Authoring, or Design session under Cowork or Workflow needs figure-first visual review. This cross-domain
`operation` skill composes a self-contained, revision-scoped HTML, CSS, and TypeScript workspace directly from
session evidence (`file://`-safe classic bundle, zero external network dependencies) without forcing heavy
ceremony or template cloning. Its normalized 26-unit Ontology covers 1 System, 6 optional canonical page kinds
(`Overview`, `Topic` for multi-topic Cowork sessions, pure `Design` with clickable `Discussion` cross-link chips,
`Codebase Structure` views, and opt-in ontology tables, `Discussion` with expanded open choices and compact
decided summaries, task-centric `Plan` ordered as a pure topological `dependsOn` graph, and `Results`
consolidating Deliverables, `Checks`, `Reviews` with latest verdicts plus historical review tables, Mirrors, and
concise `Open Risks`), 5 Shell Chrome units, 3 Drafting Framing Primitives (`Title Block`, `Sheet`,
`Summary Strip`), 6 Sheet Views (`Diagram`, `Codebase Structure`, `Decision`, `Comparison`, `Specimen Sheet`,
`Register`), 3 Records (including structured `AgentAttribution`), and 2 Assets. A 10-factor Craft Contract
enforces a brighter near-white neutral surface ladder (`#f6f6f6` ground, `#f7f7f7`–`#ffffff` layers), subtle
layered CSS `drop-shadow` SVG elevation, sharp `rx=2..3` rectangular corners, semantic-only dashed strokes, pure-ink
active focus with emerald green and crimson red 4-state opacity hierarchy (zero orange), high-signal minimalism
with plain natural vocabulary (`Index`, `Changes since r1`, `Tasks`, `Checks`, `Reviews`, `Revisit if`),
unconstrained overlap-free tall Figures, unstroked crisp SVG typography, editorial color syntax highlighting in
code viewers, restrained reduced-motion-safe figure micro-motion, a 38-symbol `24x24` SVG sprite with official
Claude, Antigravity, Codex, and Grok runtime marks (`wb-rt-*`) plus optional strictly semantic service icons,
viewport-fixed desktop and narrow navigation, and explicit provenance and execution states. Target-addressed
`Feedback Request` drafts bind to stable `targetId` anchors, route direction choices to Discussion and edits to
their owning domain workflows, and reconcile each returned `commentId` as `received`, `resolved`, or `deferred` in
the next revision.

See the plugin-distributable
[Analytics Platform showcase](.gobbi/projects/gobbi/skills/workbench/examples/analytics-platform/README.md)
(`.gobbi/projects/gobbi/skills/workbench/examples/analytics-platform/`) for a complete multi-domain reference
workspace (illustrative only—sessions compose only the pages backed by real evidence) spanning seven pages across
five page kinds, containing 21 numbered sheets (`01–02` on `Overview` plus 19 across `Design`, `Discussion`,
`Plan`, and `Results`), semantic official open-source icons on architecture nodes and specimens, official runtime
marks beside agent attribution, 8 verification check tiers (`576` executed checks plus `1` live tier `not run`),
historical reviews, and an end-to-end `r1` to `r2` reconciliation proof. It bundles zero font binaries, linking
`../../assets/workbench.css` and `../../engine/dist/workbench-engine.js` with system `Inter` and `JetBrains Mono`
fallbacks. Open
`.gobbi/projects/gobbi/skills/workbench/examples/analytics-platform/index.html` directly over `file://`, or serve
the skill directory locally with
`python3 -m http.server 4040 --bind 0.0.0.0 --directory .gobbi/projects/gobbi/skills/workbench` and open
`http://<host>:4040/examples/analytics-platform/`.

## Develop Gobbi

Edit skills and roles in the canonical tree under `.gobbi/projects/gobbi/`, never in `plugins/gobbi/` or
`plugins/antigravity/gobbi/`. Then run the repository guard from the repository root (Python 3.11 or later):

```text
python3 scripts/guard/guard.py sync    # write the package mirror and the generated Principles blocks
python3 scripts/guard/guard.py check   # report every finding; exit 0 means clean
python3 -m unittest discover -s tests/guard -t .
python3 -m unittest discover -s tests/entry -t .   # the Gobbi entry script
```

Sync also adapts the mirror to each runtime: for a skill with `disable-model-invocation: true`, it writes the
Codex `agents/openai.yaml` that keeps the skill user-only, so do not add that file to the canonical tree.

The guard's skill checks ship in the Gobbi Skill skill, so any project can run them on its own skills (Python 3.9
or later). By default they check every `.gobbi/projects/*/skills` directory; `--help` lists the options:

```text
python3 .gobbi/projects/gobbi/skills/gobbi-skill/scripts/check_skills.py
python3 -m unittest discover -s tests/skill_checks -t .
```

CI runs the guard and the three test suites on every push, the skill checks and the entry script on Python 3.9
and 3.13. To run the guard
before each commit, enable the hook once per clone with `git config core.hooksPath .githooks`.

## License

[MIT](./LICENSE)
