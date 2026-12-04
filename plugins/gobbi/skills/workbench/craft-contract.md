# Workbench Craft Contract

This contract defines the ten-factor architectural drafting-sheet craft standard, brighter near-white neutral
surface ladder, subtle layered SVG elevation shadows, sharp rectangular corners, semantic-only dashed strokes,
zero-orange pure-ink and green/red 4-state opacity hierarchy, high-signal minimalism, unstroked SVG typography,
38-symbol icon sprite validation, overlap-free tall figure routing, and viewport-fixed navigation geometry
enforced across every Workbench snapshot. Every token and layout rule below binds
[Style System](assets/workbench.css), [Icon Sprite](assets/ui-icons-sprite.svg),
[Workbench Engine](engine/dist/workbench-engine.js), and [Workbench Verifier](scripts/verify_workbench.py).

## 1. Ten-Factor Architectural Craft Standard

### Factor 1 — Brighter Neutral Surface Ladder, Zero Orange, and Pure-Ink 4-State Hierarchy

- Build outer chrome, navigation rail, sheet frames, and card or row backgrounds on a **brighter pure neutral
  black, white, and grey surface ladder** with zero beige or warm tint:
  - Light: ground `#f6f6f6`, paper `#ffffff`, band `#f8f8f8`, highlight `#ededed`, ink `#0f0f0f`, internal rule
    `#c8c8c8`, outer `1px` frame `#111111` (`--wb-rule-ink`).
  - Dark (both `[data-theme="dark"]` and `@media (prefers-color-scheme: dark)`): ground `#0a0a0a`, paper
    `#141414`, band `#1b1b1b`, ink `#f2f2f2`, internal rule `#383838`, outer `1px` frame `#dcdcdc`.
- Drive interactive chrome states strictly with ink and paper contrast: active `Navigation` sits directly on the
  ground with bold ink plus a `2px` vertical ink bar; active revision toggles (`r1 | r2`) and active filter chips
  use inverted ink fills; step playback uses a monochrome segmented `.wb-tp` transport; severity meters render as
  monochrome 3-bar glyphs (`1`, `2`, or `3` filled bars beside `Low`, `Medium`, or `High`).
- **Prohibited color surfaces—zero orange and zero left-side accent bars:** eliminate all orange and warm warning
  hues across chrome, status glyphs, progress bars, and diagram boxes; prohibit pastel card or row backgrounds,
  cobalt blue chrome, decorative colored `border-top` stripes, and left-edge vertical color bars or stripes
  (`border-left: 3px` or SVG left bar `<rect>`s) on diagram nodes, verdict cards, or decision outcome banners.
- **Four disciplined color scopes and pure-ink 4-state opacity hierarchy:** only **emerald green** (`#16a34a`
  light / `#22c55e` dark, done/ok) and **crimson red** (`#dc2626` light / `#ef4444` dark, blocked/fail) carry
  chromatic status point color, while **Active / In-progress** uses pure ink (`#111111` light / `#f2f2f2` dark):
  1. **Strictly semantic official brand and runtime icons (`brand-*`, `wb-rt-*`):** official runtime icons
     (`wb-rt-claude`, `wb-rt-antigravity`, `wb-rt-codex`, `wb-rt-grok`) render automatically beside agent
     runtimes in Provenance strips, `Plan` task cards, `Comparison` runtime headers, and `Results` reviews;
     optional service `brand-*` icons render in full color (zero grayscale damping) only where a real service or
     tool is the visual subject—never in `Index`, `Plan` task rows or graph nodes, or `Reviews` cards.
  2. **Editorial syntax highlighting:** WCAG `AA` color syntax tokens inside code viewers (`.wb-code-pane`) in
     both Light and Dark themes.
  3. **Pinpoint semantic status glyphs and hairline chips:** `.wb-status-ok` (`✓` emerald green),
     `.wb-status-wait` (`◐` pure ink, never orange), `.wb-status-stop` (`×` crimson red), and
     `.wb-status-neutral` (`○` neutral grey, including `Plan` `queued` rendered as `○ Planned`) paired with text
     labels.
  4. **Perimeter stroke/border cues and 4-state opacity hierarchy:** status point color lives on each box's full
     perimeter `stroke` or `border`—never left-side bars or tinted fills:
     - **Active / In-progress (`active` / `wait`):** `opacity: 1.0`, `2px` solid pure-ink stroke (`#111111` light
       / `#f2f2f2` dark), lifted shadow, and subtle pulse dot.
     - **Blocked / Failed (`stop`):** `opacity: 1.0`, `1.75px` solid crimson stroke (`#dc2626` / `#ef4444`), and
       lifted shadow.
     - **Completed (`done` / `ok`):** `opacity: 0.80` (restores `1.0` on hover), solid emerald stroke (`#16a34a`
       / `#22c55e`), and `✓` glyph.
     - **Planned (`queued` / `not run`):** `opacity: 0.56` (restores `0.94` on hover), dashed neutral hairline,
       and flat shadow.
     - Review Verdict cards and decision outcome banners use `1.5px` perimeter semantic borders (`2px` on chosen
       option cards); `Plan` segmented progress bars pair emerald (`done`) plus pure ink (`in-progress`) on a
       neutral track; `Results` proportional bars pair emerald (`passed`), crimson (`failed`), and dashed empty
       (`not run`).
- Support Light, Dark, and System themes through root `data-theme="light" | "dark"`, persisting explicit user
  selection in `localStorage` without layout shift.

### Factor 2 — Typography, Plain Vocabulary, and High-Signal Minimalism

- Ship canonical [Style System](assets/workbench.css) with system `Inter` and `JetBrains Mono` fallback stacks so
  it stays zero-dependency on disk with zero font binaries inside the plugin and zero network loads on `file://`.
  The bundled [Analytics Platform Example](examples/analytics-platform/README.md) links canonical
  `../../assets/workbench.css` and `../../engine/dist/workbench-engine.js` directly, whereas generated session
  snapshots copy CSS and JavaScript locally and optionally pair a project-local `fonts.css` with
  [Asset Licenses](assets/LICENSES.md) provenance.
- Apply an editorial type scale with optical tracking (`-0.02em` on display headings, `+0.05em` on uppercase
  micro-labels), `font-variant-numeric: tabular-nums` on counts, line numbers, and timestamps, and
  `font-variant-ligatures: none` on code and target identifiers.
- Measure dynamic SVG text lengths with `getComputedTextLength()` (and calibrated static metrics during build
  generation) so node titles, chips, and wire labels never clip or collide.
- **Plain, concise noun-phrase titles:** write page titles as `1–3` word noun phrases (`Overview`, `Platform`,
  `Telemetry`, `Discussion`, `Plan`, `Results`) and use natural section headings (`Index` or `Topics`/`Pages`,
  `Changes since r1`, `Commit history`, `Codebase`, `Tasks`, `Checks`, `Reviews`, `Revisit if`). Pair each `Sheet`
  title with a boxed monospace `.wb-sno` code (`01`, `S1`, `C1`, `P1`, `R1`) and a `1–3` word noun phrase,
  omitting version boilerplate, explanatory dashes, and parenthetical counts. Reserve `Release` for actual
  releases.
- **High-signal minimalism and zero UI noise:**
  - Open every page immediately with a `Title Block` followed by a visual `Index`, `Diagram`, `Codebase
    Structure`, `Summary Strip`, or `Register`; prohibit prose walls, filler ledes, decorative subtitles, and
    footer boxes, keeping optional `.wb-cap` captions at most one sentence.
  - Drop redundant inner Figure or Register titles inside `.wb-sheet` (the sheet header owns the title), hide
    `.wb-toc` (`CONTENTS`) on desktop, and omit sidebar target-count footers.
  - Render inline row metrics as plain muted text—never `.wb-chip` boxes—and collapse repeated
    `provenance: unverified` warning pills into quiet muted `unverified` text.
  - Keep concise repo- or session-relative `sourcePath` anchors (never full absolute machine paths).
  - On `Discussion`, expand open decisions in full and render decided (`locked`) items compactly (choice, reason,
    source, affected links, with compared options collapsed in `<details>` or `Inspector`), showing `Revisit if`
    only when recorded, placing one non-binding note in `Feedback` (never repeated per card), and omitting
    duplicate `Decision Log` tables on small sessions.

### Factor 3 — Drafting-Sheet Frame, Semantic-Only Dashed Strokes, and Wire Grammar

- Frame each `Title Block` (`.wb-tb`) and `Sheet` (`.wb-sheet`) on opaque paper with crisp square `1px` outer
  frames (`#111111` light / `#dcdcdc` dark) and `1px` internal rules (`#c8c8c8` light / `#383838` dark)
  separating header, local controls, visual body, legend, and optional `.wb-cap` caption.
- Render `Title Block` metadata across a ruled architectural grid (`TITLE`, `PAGE`, `STATUS`, `DATE`, `COMMIT`,
  `REV`) that stacks cleanly on narrow viewports, and place a boxed monospace `.wb-sno` code beside each sheet
  title. Store `sheetNo` separately from `title` and stable `targetId` so renumbering preserves deep links.
- Render `Summary Strip` (`.wb-strip`) as `3–4` ruled monochrome horizontal clusters with `1px` dividers and
  pinpoint semantic glyphs rather than tinted metric boxes.
- **Semantic-only dashed strokes:** solid strokes are the default for all real and active containers and service
  nodes. Dashed strokes (`4 3` across `.wb-edge-meta` and `.is-dashed`) are strictly reserved for planned,
  unexecuted, future, or optional elements—or explicitly legend-explained secondary, metadata, or audit
  wires—never decorative. Live, active, hover, or playback emphasis on ordinary solid wires keeps them solid
  (never converting a solid wire to dashed).
- Follow `ISO 128` semantic SVG stroke weights with high-contrast neutral connectors:
  - Data wire: `2.5px` solid (`#0f0f0f` light / `#f2f2f2` dark).
  - Command wire: `1.5px` solid (`#242424` light / `#e0e0e0` dark).
  - Metadata / audit wire: `1.4px` dashed `4 3` (`#333333` light / `#c0c0c0` dark, legend-explained).
  - Boundary wire: `1.35px` solid (`#484848` light / `#9c9c9c` dark).
- Render active target selection and keyboard focus rings at `1.5px` to `2px` in pure monochrome ink
  (`var(--wb-ink)`) without altering layout geometry.

### Factor 4 — Brighter Figure Ladder, Layered SVG Elevation Shadows, and Sharp Corners

- **Sharp architectural rectangular corners:** keep outer drafting-sheet frames (`.wb-tb`, `.wb-sheet`,
  `.wb-strip`) strictly square (`0px` radius), and keep nested SVG geometry crisply rectangular—`--wb-r-1: 3px`
  and `--wb-r-2..4: 2px` (containers `rx=3` / `rx=2`, nodes, cards, and badges `rx=2`, never pill-like rounded
  boxes).
- **Brighter Figure surface ladder:** separate nested SVG depth planes with clean near-white surfaces and crisp
  dark hairlines:
  - Light nested SVG layers: `--wb-el-1: #f7f7f7`, `--wb-el-2: #fafafa`, `--wb-el-3: #fcfcfc`, `--wb-el-4:
    #ffffff`, `--wb-el-well: #f8f8f8`; crisp dark hairlines from `--wb-eg-1: #c8c8c8` down to `--wb-eg-4:
    #242424`.
  - Dark nested SVG layers: `el-1` `#161616` (edge `#6b6b6b`), `el-2` `#222222` (edge `#888888`), `el-3`
    `#2e2e2e` (edge `#a8a8a8`), `el-4` `#3a3a3a` (edge `#e0e0e0`).
- **Subtle layered SVG elevation shadows:** apply restrained, multi-step CSS `drop-shadow` elevation across SVG
  boxes (`el-1` flat → `el-2` soft lift → `el-3` medium lift → `el-4` crisp card lift → `active`/`blocked` focal
  lift; `planned`/`queued` flat) so layer depth is unmistakable on bright near-white surfaces.
- Apply a dark-mode specular top rim (`inset 0 1px 0 rgba(255, 255, 255, 0.08)`) on elevated dark paper sheets
  and docked drawers so depth planes separate crisply.

### Factor 5 — Layers and Depth Stack

Every Workbench shell organizes surfaces into four non-overlapping depth planes:

| Plane | Layer | Surface and Behavior |
|---|---|---|
| Plane 0 | Ground | Brighter pure neutral drafting ground (`#f6f6f6` light / `#0a0a0a` dark) inside `.wb-stage` and directly behind `.wb-rail`. |
| Plane 1 | Sheet | Opaque drafting paper (`#ffffff` light / `#141414` dark) for `.wb-tb`, `.wb-sheet`, and `.wb-strip` with square `1px` frames and `1px` rules. |
| Plane 2 | Sticky Controls | Fixed `44px` monochrome `.wb-topbar`, viewport-fixed `.wb-rail` on ground, and sticky `Register` headers. |
| Plane 3 | Docked Drawers | Right-docked `360px` `.wb-inspector` and `.wb-feedback` drawers (bottom sheet or modal drawer below `768px`). |

- Dock `Inspector` beside the active stage instead of spawning floating popovers that obscure neighboring diagram
  nodes or connectors.

### Factor 6 — Always-Fixed Navigation

Primary `Navigation` remains permanently anchored to the viewport at every screen width so standard `1280px` to
`1440px` laptops and narrow screens never lose multi-page switching:

| Viewport Range | Navigation Chrome | Geometry and Behavior |
|---|---|---|
| Desktop (`>= 768px`) | Fixed `.wb-rail` on ground + fixed `44px` `.wb-topbar` | Collapsible rail (`236px` expanded, `52px` icon-only collapsed via `data-rail-collapsed="true" \| "false"`). Active item uses bold ink plus a `2px` vertical ink bar; zero target-count footer; desktop `.wb-toc` hidden; stage reserves rail width without overflow. |
| Narrow (`< 768px`) | Fixed `44px` `.wb-topbar` + fixed mobile nav drawer | Compact top monochrome bar stays pinned; menu toggle opens a viewport-fixed navigation drawer with focus trap and `Escape` dismissal. |

- Drive `Navigation`, narrow drawer, and `Cmd+K` jump list from one single-source `pages[]` registry in the
  snapshot data.
- Maintain `36px` to `40px` ergonomic hit targets for rail links, theme toggles, filter chips, and drawer actions,
  with live scroll-spy highlighting and monochrome attention counts for open decisions or risks.

### Factor 7 — Motion, Causal Playback, and Restrained Figure Micro-Motion

- Use asymmetric exponential-out (`expo-out`) easing curves—snappy entry with gentle settling and faster exit—for
  drawer transitions, rail collapse, focus highlights, and panel switches.
- Animate causal steps on `Diagram` sheets via monochrome segmented `.wb-tp` transport controls (`Prev`,
  `Play/Pause`, `Next`), optional scenario tabs, and horizontal step strips (`1..N` with branch steps), driving
  crisp solid-wire emphasis (`.is-energized`) and a monochrome ink packet head without converting solid wires to
  dashed. **Opt-in playback only:** never auto-play step playback on initial render.
- Apply four restrained, purposeful SVG figure micro-interactions (never decorative bounce or constant motion):
  1. **Hover/focus connected-edge spotlight:** `.is-hover-connected` emphasizes directly incident wires while
     keeping solid wires solid (directional dash-march applies only to wires that are already semantically dashed
     with `4 3`).
  2. **Subtle live-flow emphasis:** `.is-live-flow` and `.is-energized` emphasize active or playback paths while
     preserving solid strokes on ordinary wires (animating `4 3` dashes only on `.wb-edge-meta` / `.is-dashed`).
  3. **Restrained breathing pulse dot:** `.wb-live-pulse-dot` and `.wb-live-pulse-ring` appear exclusively on
     active `in-progress` or `open` figure nodes in pure ink.
  4. **Smooth bar reveal:** `scaleX` reveal (`360ms`) animates proportional pipeline and budget bars cleanly.
- Honor `@media (prefers-reduced-motion: reduce)` by automatically disabling all four figure micro-interactions,
  packet travel, dash animations, and smooth-scroll sweeps while keeping immediate state updates and active-path
  highlighting intact.

### Factor 8 — Overlap-Free Tall Figures, Unstroked SVG Text, and Diagram Layout

- **Unconstrained figure heights and overlap-free wires:** figures have no artificial height cap—prefer taller,
  spacious vertical architectures with dedicated routing lanes (`>= 56px` vertical tier gap, `>= 72px` horizontal
  corridor) and automatic multi-port offset distribution so wires never overlap boxes or other wires. Never crush
  multi-node drawings into narrow multi-column cards or nest card-in-card wrappers.
- **Strict unstroked SVG typography and container label budget:** never apply `.wb-el-1..4` to SVG `<g>`
  wrappers; apply level fills and strokes exclusively to shape `<rect>` elements and enforce `stroke: none;
  stroke-width: 0; paint-order: normal;` on all SVG `<text>` and `<tspan>` elements. Place opaque paper label
  backing rectangles behind wire labels instead of stroking `<text>`, and keep container labels `<= 24`
  characters whenever `badge` is set so container titles and badges never collide.
- **Task-centric `Plan` graphs:** render `Plan` task graphs as pure topological dependency waves ordered by
  `dependsOn` with zero outer milestone wrapper boxes, zero `[Complete]`/`[authoring]` chips, and zero tech/brand
  icons on task nodes.
- Route orthogonal connectors with filleted `5px` quadratic (`Q`) Bezier elbows (`FILLET_RADIUS = 5`), clear
  wire-crossing bridges when orthogonal lines intersect, and badge chips at least `22px` tall.
- Support orthogonal architecture, flow, operations, and dependency drawings plus `chartKind` modes (`pipeline`,
  `stacked-bars`, `rate-scope`, `decision-map`), recomposing wide horizontal diagrams vertically on narrow
  viewports so labels stay legible without microscopic scaling.
- Emit SVG geometry from typed TypeScript renderers that verify explicit `viewBox`, finite coordinates, and
  non-overlapping label boxes.

### Factor 9 — Build-Validated 38-Symbol Icon Sprite and Official Agent Runtime Icons

- Package the 38-symbol canonical sprite (`assets/ui-icons-sprite.svg`: `34` monochrome `wb-ico-*` interface
  glyphs plus `4` official agent runtime marks) and optional product brand marks inside inline SVG `<symbol>`
  sprites so every icon renders reliably on `file://` without external requests.
- **Official agent runtime icons:** `Claude` (`wb-rt-claude`), `Antigravity` (`wb-rt-antigravity`), `Codex`
  (`wb-rt-codex`), and `Grok` (`wb-rt-grok`) ship canonically in `ui-icons-sprite.svg` and render automatically
  beside agent runtimes in Provenance strips, `Plan` task cards, `Comparison` runtime headers, and `Results`
  reviews.
- Enforce strict build-time invariants via [Workbench Verifier](scripts/verify_workbench.py):
  - Every `<symbol>` declares an exact `viewBox="0 0 24 24"`.
  - Zero nested `<symbol>` elements inside another `<symbol>`.
  - Strict symbol ID prefixes: `<symbol id="wb-ico-<name>">` for monochrome UI icons,
    `<symbol id="wb-rt-<runtime>">` for canonical official agent runtime marks, and `<symbol id="brand-<slug>">`
    for unmodified optional upstream service brand marks.
- Keep `wb-ico-*` icons strictly monochrome (`currentColor`). Optional service `brand-*` icons are strictly
  semantic—render them in full brand color only where a real service or tool is the visual subject (architecture
  node or specimen), never in `Index`, `Plan` task rows/nodes, or `Reviews` cards.
- Pair every sprite and optional bundled font set with [Asset Licenses](assets/LICENSES.md) recording upstream
  project name, source URL or package version, license identifier (`MIT`, `Apache-2.0`, `ISC`, `OFL-1.1`, or
  brand guidelines), and modification notice.

### Factor 10 — Active HTML, CSS, and TypeScript Architecture

- Author interactive behavior in strict TypeScript and compile it to a single `file://`-safe classic non-module
  bundle ([Workbench Engine](engine/dist/workbench-engine.js)) loaded with `<script defer src="...">`.
  [Workbench Verifier](scripts/verify_workbench.py) enforces classic script syntax (rejecting
  `<script type="module">` and module import/export syntax that fail under `file://` `CORS` rules) alongside
  immutable cross-revision feedback reconciliation.
- Provide WCAG `AA` editorial color syntax highlighting inside `.wb-code-pane` with tabular line numbers in
  `Comparison` sheets (`live-param`, `before-after`, `prose-diff`), aligning live renders, baselines, or prose
  diffs beside paired source code, and interactive hierarchy drill-down in `Codebase Structure` sheets.
- Deliver built-in inspection affordances across every snapshot:
  - `Cmd+K` / `Ctrl+K` quick search across pages, targets, modules, symbols, decisions, tasks, checks, reviews,
    outputs, and risks.
  - Keyboard navigation (`Escape` closes active drawer, arrow keys traverse registers, `Enter` opens `Inspector`).
  - Client-side facet chip filtering, instant text search, column sorting, plain muted inline metrics, and
    monochrome 3-bar severity meters on `Register` sheets.
  - Clickable `decisionRefs` chips on `Design` sheets jumping to `Discussion`, and `affectedRefs` chips on
    `Discussion` sheets jumping back to `Design` and `Plan`.
  - Reload-safe `Feedback` drafts in `localStorage` with plain action labels (`Report a difference`, `Endorse
    option`), a single non-binding note inside `Feedback`, and Markdown + JSON export plus selectable
    `<textarea>` fallback on `file://`.

## 2. Shared Layout and Style Hook Contract

Every generated Workbench HTML document preserves these hooks jointly with [Workbench Schema](schema.md),
[Style System](assets/workbench.css), and [Workbench Engine](engine/dist/workbench-engine.js):

| Surface | Required Hook or Attribute | Allowed Values / Role |
|---|---|---|
| Root `<html>` | `data-theme` | `"light"` or `"dark"` |
| Root `<html>` | `data-rail-collapsed` | `"true"` or `"false"` |
| Root `<html>` | `data-inspector-open` | `"true"` or `"false"` |
| Root `<html>` | `data-feedback-open` | `"true"` or `"false"` |
| Root `<html>` | `data-rev` | Active revision identifier (`"<revId>"`) |
| `Shell` container | `.wb-shell` | Outer grid framing fixed chrome, drafting stage, and docked drawers |
| `Top Bar` | `.wb-topbar` | Fixed `44px` monochrome strip with revision switcher, search, theme, feedback |
| `Navigation` | `.wb-rail` | Viewport-fixed collapsible rail on ground (`>= 768px`, no footer count) and mobile drawer (`< 768px`) |
| Active stage | `.wb-stage` | Recessed brighter neutral ground (`#f6f6f6` / `#0a0a0a`) hosting `[data-wb-page="<pageId>"]` |
| `Title Block` | `.wb-tb` | Ruled architectural header grid (`TITLE`, `PAGE`, `STATUS`, `DATE`, `COMMIT`, `REV`) |
| `Sheet` | `.wb-sheet` | Opaque paper frame with square `1px` outer border and `1px` internal rules |
| Sheet number | `.wb-sno` | Boxed monospace code (`01`, `S1`, `C1`, `P1`, `R1`) beside each sheet title |
| `Summary Strip` | `.wb-strip` | Ruled `3–4` cluster monochrome horizontal count bar |
| Sheet caption | `.wb-cap` | Optional `<= 1` sentence sheet caption beneath visual body |
| Playback transport | `.wb-tp` | Monochrome segmented `Prev` / `Play` / `Next` step control bar |
| Code viewer | `.wb-code-pane` | Tabular line-numbered code pane with WCAG `AA` editorial color syntax tokens |
| `Inspector` | `.wb-inspector` | Right-docked `360px` target specification, ontology, attribution, relations, and handoff panel |
| `Feedback` | `.wb-feedback` | Right-docked reload-safe target-addressed change request collector and exporter |
| Page root | `[data-wb-page="<pageId>"]` | Canonical page root matching snapshot `pages[].pageId` |
| Target binding | `[data-wb-target="<targetId>"]` | Any selectable diagram node, module, symbol, sheet, decision, task, check, review, specimen, or row |
| Semantic glyphs | `.wb-status-ok`, `.wb-status-wait`, `.wb-status-stop`, `.wb-status-neutral` | Pinpoint status glyph classes (`✓` emerald, `◐` pure ink, `×` crimson, `○` neutral) with text labels |
| Snapshot data | `<script id="wb-snapshot-data" type="application/json">` | Embedded revision-scoped JSON payload parsed on boot |

## 3. Craft Acceptance Checklist

Before marking Phase 2 complete, confirm every item holds on the rendered disk snapshot:

- Zero broken relative links, missing optional local fonts, missing images, or `404` local assets.
- Brighter near-white neutral surface ladder (`#f6f6f6` ground, `#f7f7f7`–`#ffffff` layers), subtle layered CSS
  `drop-shadow` SVG elevation, sharp `rx=2..3` rectangular corners, and semantic-only dashed strokes (`4 3`
  consistently on `.wb-edge-meta` and `.is-dashed` only; hover, live, and playback states keep solid wires solid).
- Zero orange across all surfaces, zero pastel card or row fills, zero cobalt blue chrome, zero decorative top
  borders, and zero left-edge vertical color bars; chromatic status uses emerald green (`done`/`ok`) and crimson
  red (`blocked`/`fail`) only, with pure-ink active focus (`2px` stroke + lifted shadow + pulse dot, `opacity:
  1.0`), completed `opacity: 0.80`, and planned `opacity: 0.56`.
- High-signal minimalism: official `wb-rt-*` runtime icons beside agent runtimes; optional `brand-*` icons on
  architecture nodes or specimens only (zero in `Index`, `Plan` tasks, or `Reviews` cards); zero outer milestone
  wrapper boxes or status/domain chips on `Plan` task nodes; zero redundant inner Figure/Register titles inside
  `.wb-sheet`; hidden desktop `.wb-toc`; no sidebar target-count footer; plain muted inline row metrics; quiet
  muted `unverified` provenance text; container labels `<= 24` chars when `badge` is set.
- Overlap-free unconstrained tall figures (`>= 56px` vertical tier gap, `>= 72px` horizontal corridor, multi-port
  offset distribution) and strict unstroked SVG typography (zero `.wb-el-1..4` on `<g>` wrappers; `stroke: none;
  stroke-width: 0; paint-order: normal;` on all `<text>` and `<tspan>` nodes).
- Every page opens with a ruled `Title Block` (`.wb-tb`) and leads immediately with a figure, `Codebase
  Structure`, `Summary Strip`, or `Register`; zero `decision-gate` sections on `Design` pages; `.wb-cap` captions
  `<= 1` sentence; `1–3` word noun-phrase titles using plain vocabulary (`Index`, `Changes since r1`, `Tasks`,
  `Checks`, `Reviews`, `Revisit if`).
- Fixed `Navigation` stays visible and operable at `1440px`, `1280px`, `768px`, and `390px` widths without
  horizontal page overflow.
- Every SVG `<symbol>` declares exact `viewBox="0 0 24 24"`, zero nested symbols, valid `wb-ico-`, `wb-rt-`, or
  `brand-` prefixes, and paired [Asset Licenses](assets/LICENSES.md) provenance.
- [Workbench Verifier](scripts/verify_workbench.py) passes with zero errors and `prefers-reduced-motion` disables
  non-essential motion cleanly.
