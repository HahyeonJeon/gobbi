# Workbench Craft Contract

This contract defines the ten-factor drafting-sheet craft standard, monochrome ink chrome, figure-first layout,
concise title discipline, icon sprite validation rules, and viewport-fixed navigation geometry enforced across
every Workbench snapshot. Every token and layout rule below binds [Style System](assets/workbench.css),
[Icon Sprite](assets/ui-icons-sprite.svg), [Workbench Engine](engine/dist/workbench-engine.js), and
[Workbench Verifier](scripts/verify_workbench.py).

## 1. Ten-Factor Drafting-Sheet Craft Standard

### Factor 1 — Monochrome Ink Chrome and Quarantined Color

- Build 100% of chrome on pure black, white, and warm grey drafting surfaces: warm drafting ground (`#ebebe9`
  light / `#0c0c0c` dark) framing opaque crisp paper sheets (`#fbfbf9` light / `#161616` dark) with `1px solid
  var(--wb-ink)` outer sheet frames and `1px` internal rules.
- Drive every interactive control state strictly with ink and paper contrast: active `Navigation` sits directly on
  the drafting ground with bold ink plus a `2px` vertical ink bar; active revision toggles (`r1 | r2`) and active
  filter chips use inverted ink fills; step playback uses a monochrome segmented `.wb-tp` transport; issue
  severity uses a monochrome 3-bar meter (`1`, `2`, or `3` filled bars beside `Low`, `Medium`, or `High`).
- **Prohibited color surfaces:** zero pastel card or badge fills, zero cobalt blue chrome, and zero decorative
  colored `border-top` accent stripes on sheets, summary clusters, callouts, or register rows. Stacked chart bars,
  progress bars, and syntax highlighting stay pure monochrome (ink, stepped grey, or SVG hatching).
- **Strict color quarantine:** permit color in only two places:
  1. Official full-color brand icons (`<symbol id="brand-<slug>">`) inside diagrams and specimen sheets.
  2. Pinpoint semantic glyphs paired with text labels—`.wb-status-ok` (`✓` ok / passed / resolved),
     `.wb-status-wait` (`○` or `△` wait / pending / in-progress), `.wb-status-stop` (`◇` or `×` stop / failed /
     blocked / stale), and `.wb-status-neutral` (muted monochrome for `not run` / `inconclusive` / `deferred`)—all
     meeting WCAG `AA` contrast without tinting surrounding surfaces.
- Support Light, Dark, and System themes through root `data-theme="light" | "dark"`, persisting explicit user
  selection in `localStorage` without layout shift while inverting ground, paper, ink, and rules cleanly.

### Factor 2 — Typography, Concise Titles, and Figure-First Copy

- Ship canonical [Style System](assets/workbench.css) with system `Inter` and `JetBrains Mono` fallback stacks so
  it stays zero-dependency on disk with zero font binaries inside the plugin and zero network loads on `file://`.
  The bundled [Strata Example](examples/strata/README.md) links canonical `../../assets/workbench.css` and
  `../../engine/dist/workbench-engine.js` directly, whereas generated session snapshots copy CSS and JavaScript
  locally and optionally pair a project-local `fonts.css` with [Asset Licenses](assets/LICENSES.md) provenance.
- Apply an editorial type scale with optical tracking (`-0.02em` on display headings, `+0.05em` on uppercase
  micro-labels), `font-variant-numeric: tabular-nums` on counts, line numbers, and timestamps, and
  `font-variant-ligatures: none` on code and target identifiers.
- Measure dynamic SVG text lengths with `getComputedTextLength()` (and calibrated static metrics during build
  generation) so node titles, chips, and wire labels never clip or collide.
- **Concise noun-phrase titles:** write page titles as `1–3` word noun phrases (`Overview`, `Platform`,
  `Telemetry`, `Plan`, `Verification`, `Issues`) shared verbatim across `Navigation`, `Title Block`, and contents.
  Pair each `Sheet` title with a boxed monospace `.wb-sno` code (`01`, `S1`, `T1`, `P1`, `V1`, `I1`) and a `1–3`
  word noun phrase (`S1 Architecture`, `T1 Recount`, `P1 Delivery Graph`, `V1 Coverage Pipeline`, `I2 Issue
  Register`), omitting version boilerplate, explanatory dashes, and parenthetical counts from titles.
- **Figure-first composition:** open every page immediately with a `Title Block` followed by a visual
  `Sheet Index`, `Diagram`, `Summary Strip`, or `Register`. Multi-paragraph prose walls, filler ledes, decorative
  subtitles, and footer boxes are prohibited; optional `.wb-cap` captions stay at most one sentence, and deeper
  context belongs in the docked `Inspector`.

### Factor 3 — Drafting-Sheet Frame and Stroke Grammar

- Frame each `Title Block` (`.wb-tb`) and `Sheet` (`.wb-sheet`) on opaque paper with crisp square `1px solid
  var(--wb-ink)` outer borders and `1px` internal rules separating header, local controls, visual body, legend,
  and optional `.wb-cap` caption.
- Render `Title Block` metadata across a ruled architectural grid (`TITLE`, `PAGE`, `STATUS`, `DATE`, `COMMIT`,
  `REV`) that stacks cleanly on narrow viewports, and place a boxed monospace `.wb-sno` code beside each sheet
  title. Store `sheetNo` separately from `title` and stable `targetId` so renumbering preserves deep links.
- Render `Summary Strip` (`.wb-strip`) as `3–4` ruled monochrome horizontal clusters with `1px` dividers and
  pinpoint semantic glyphs rather than tinted metric boxes.
- Follow `ISO 128` semantic SVG stroke weights across technical figures:
  - Thin (`0.75px` to `1px`): auxiliary guides, grids, and secondary annotations.
  - Medium (`1.25px` to `1.5px`): structural boxes, containers, and standard connectors.
  - Heavy (`2px`): primary system boundaries and highlighted causal paths.
- Render active target selection and keyboard focus rings at `1.5px` to `2px` in pure monochrome ink
  (`var(--wb-ink)`) without altering layout geometry.

### Factor 4 — Elevation, Corners, and Lighting

- Keep outer drafting-sheet frames (`.wb-tb`, `.wb-sheet`, `.wb-strip`) crisp and square (`0px` corner radius) to
  anchor the architectural grid; reserve subtle concentric radii (`4px` to `6px`) for nested diagram regions,
  interactive chips, and docked floating overlays.
- Apply a dark-mode specular top rim (`inset 0 1px 0 rgba(255, 255, 255, 0.08)`) on elevated dark paper sheets
  and docked drawers so depth planes separate crisply without muddy drop shadows.
- Pre-compose SVG elevation with monochrome luminance planes and crisp borders rather than per-rectangle SVG
  `drop-shadow()` filters that degrade zoom and scroll responsiveness.

### Factor 5 — Layers and Depth Stack

Every Workbench shell organizes surfaces into four non-overlapping depth planes:

| Plane | Layer | Surface and Behavior |
|---|---|---|
| Plane 0 | Ground | Warm drafting ground (`#ebebe9` light / `#0c0c0c` dark) inside `.wb-stage` and directly behind `.wb-rail`. |
| Plane 1 | Sheet | Opaque drafting paper (`.wb-tb`, `.wb-sheet`, `.wb-strip`) framed by square `1px solid var(--wb-ink)` outlines and `1px` internal rules. |
| Plane 2 | Sticky Controls | Fixed `44px` monochrome `.wb-topbar`, viewport-fixed `.wb-rail` on ground, and sticky `Register` headers. |
| Plane 3 | Docked Drawers | Right-docked `360px` `.wb-inspector` and `.wb-feedback` drawers (bottom sheet or modal drawer below `768px`). |

- Dock `Inspector` beside the active stage instead of spawning floating popovers that obscure neighboring diagram
  nodes or connectors.

### Factor 6 — Always-Fixed Navigation

Primary `Navigation` remains permanently anchored to the viewport at every screen width so standard `1280px` to
`1440px` laptops and narrow screens never lose multi-page switching:

| Viewport Range | Navigation Chrome | Geometry and Behavior |
|---|---|---|
| Desktop (`>= 768px`) | Fixed `.wb-rail` on ground + fixed `44px` `.wb-topbar` | Collapsible rail (`236px` expanded, `52px` icon-only collapsed via `data-rail-collapsed="true" \| "false"`). Active item uses bold ink plus a `2px` vertical ink bar; stage reserves rail width without overflow. |
| Narrow (`< 768px`) | Fixed `44px` `.wb-topbar` + fixed mobile nav drawer | Compact top monochrome bar stays pinned; menu toggle opens a viewport-fixed navigation drawer with focus trap and `Escape` dismissal. |

- Drive `Navigation`, narrow drawer, and `Cmd+K` jump list from one single-source `pages[]` registry in the
  snapshot data.
- Maintain `36px` to `40px` ergonomic hit targets for rail links, theme toggles, filter chips, and drawer actions,
  with live scroll-spy highlighting and monochrome attention counts for open decisions or blockers.

### Factor 7 — Motion and Causal Playback

- Use asymmetric exponential-out (`expo-out`) easing curves—snappy entry with gentle settling and faster exit—for
  drawer transitions, rail collapse, focus highlights, and panel switches.
- Animate causal steps on `Diagram` sheets via monochrome segmented `.wb-tp` transport controls (`Prev`,
  `Play/Pause`, `Next`), optional scenario tabs, and horizontal step strips (`1..N` with branch steps), driving an
  energized `stroke-dashoffset` connector trail and monochrome ink packet head.
- **Opt-in playback only:** never auto-play diagram animations on initial render.
- Honor `@media (prefers-reduced-motion: reduce)` by disabling packet travel, dash animations, and smooth-scroll
  sweeps while keeping immediate state updates and active-path highlighting intact.

### Factor 8 — Technical Illustration and Diagram Layout

- Give `Diagram` figures full-sheet horizontal breathing room inside `.wb-sheet`; never crush multi-node drawings
  into narrow multi-column cards or nest card-in-card wrappers.
- Route orthogonal connectors with filleted `5px` quadratic (`Q`) Bezier elbows (`FILLET_RADIUS = 5`), clear
  wire-crossing bridges when orthogonal lines intersect, paper-haloed wire labels (`paint-order: stroke` matched
  to sheet paper), and badge chips at least `22px` tall.
- Support orthogonal architecture, flow, operations, and dependency drawings plus `chartKind` modes (`pipeline`,
  `stacked-bars`, `rate-scope`), recomposing wide horizontal diagrams vertically on narrow viewports so labels
  stay legible without microscopic scaling.
- Emit SVG geometry from typed TypeScript renderers that verify explicit `viewBox`, finite coordinates, and
  non-overlapping label boxes.

### Factor 9 — Build-Validated Icon Sprite

- Package monochrome interface chrome icons (`assets/ui-icons-sprite.svg`) and official product brand marks inside
  inline SVG `<symbol>` sprites so every icon renders reliably on `file://` without external requests.
- Enforce strict build-time invariants via [Workbench Verifier](scripts/verify_workbench.py):
  - Every `<symbol>` declares an exact `viewBox="0 0 24 24"`.
  - Zero nested `<symbol>` elements inside another `<symbol>`.
  - Strict symbol ID prefixes: `<symbol id="wb-ico-<name>">` for monochrome UI icons and
    `<symbol id="brand-<slug>">` for unmodified official upstream brand marks.
- Keep `wb-ico-*` icons strictly monochrome (`currentColor`), while official `brand-*` icons are explicitly
  permitted inside the color quarantine to render full official brand colors.
- Pair every sprite and optional bundled font set with [Asset Licenses](assets/LICENSES.md) recording upstream
  project name, source URL or package version, license identifier (`MIT`, `Apache-2.0`, `ISC`, `OFL-1.1`, or
  brand guidelines), and modification notice.

### Factor 10 — Active HTML, CSS, and TypeScript Architecture

- Author interactive behavior in strict TypeScript and compile it to a single `file://`-safe classic non-module
  bundle ([Workbench Engine](engine/dist/workbench-engine.js)) loaded with `<script defer src="...">`.
  [Workbench Verifier](scripts/verify_workbench.py) enforces classic script syntax (rejecting
  `<script type="module">` and module import/export syntax that fail under `file://` `CORS` rules) alongside
  immutable cross-revision feedback reconciliation.
- Maintain pure monochrome syntax highlighting (ink shades, weight, and italics) with tabular line numbers in
  `Comparison` sheets (`live-param`, `before-after`, `prose-diff`), aligning live renders, baselines, or prose
  diffs beside paired source code without breaking color quarantine.
- Deliver built-in inspection affordances across every snapshot:
  - `Cmd+K` / `Ctrl+K` quick search across pages, targets, decisions, tasks, checks, and issues.
  - Keyboard navigation (`Escape` closes active drawer, arrow keys traverse registers, `Enter` opens `Inspector`).
  - Client-side facet chip filtering, instant text search, column sorting, and monochrome 3-bar severity meters on
    `Register` sheets.
  - Smooth pan, zoom, and fit-to-sheet controls on `Diagram` sheets.
  - Reload-safe `Feedback` drafts in `localStorage` with Markdown and JSON export plus selectable `<textarea>`
    fallback when `navigator.clipboard` is unavailable on `file://`.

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
| `Navigation` | `.wb-rail` | Viewport-fixed collapsible rail on ground (`>= 768px`) and mobile drawer (`< 768px`) |
| Active stage | `.wb-stage` | Recessed drafting ground hosting `[data-wb-page="<pageId>"]` |
| `Title Block` | `.wb-tb` | Ruled architectural header grid (`TITLE`, `PAGE`, `STATUS`, `DATE`, `COMMIT`, `REV`) |
| `Sheet` | `.wb-sheet` | Opaque paper frame with square `1px solid var(--wb-ink)` outline and `1px` rules |
| Sheet number | `.wb-sno` | Boxed monospace code (`01`, `S1`, `T1`, `P1`, `V1`, `I1`) beside each sheet title |
| `Summary Strip` | `.wb-strip` | Ruled `3–4` cluster monochrome horizontal count bar |
| Sheet caption | `.wb-cap` | Optional `<= 1` sentence sheet caption beneath visual body |
| Playback transport | `.wb-tp` | Monochrome segmented `Prev` / `Play` / `Next` step control bar |
| `Inspector` | `.wb-inspector` | Right-docked `360px` target specification, ontology, relations, and handoff panel |
| `Feedback` | `.wb-feedback` | Right-docked reload-safe target-addressed change request collector and exporter |
| Page root | `[data-wb-page="<pageId>"]` | Canonical page root matching snapshot `pages[].pageId` |
| Target binding | `[data-wb-target="<targetId>"]` | Any selectable diagram node, sheet, decision, task, check, specimen, or row |
| Semantic glyphs | `.wb-status-ok`, `.wb-status-wait`, `.wb-status-stop`, `.wb-status-neutral` | Pinpoint status glyph classes (`✓`, `○`/`△`, `◇`/`×`, neutral) with text labels |
| Snapshot data | `<script id="wb-snapshot-data" type="application/json">` | Embedded revision-scoped JSON payload parsed on boot |

## 3. Craft Acceptance Checklist

Before marking Phase 2 complete, confirm every item holds on the rendered disk snapshot:

- Zero broken relative links, missing optional local fonts, missing images, or `404` local assets.
- 100% pure black, white, and grey ink chrome: zero pastel card or badge fills, zero cobalt blue chrome, and zero
  colored top accent borders; stacked chart bars, progress bars, and syntax highlighting stay pure monochrome, and
  color appears only in official `brand-*` icons and pinpoint semantic glyphs (`✓`/`○`/`◇`).
- Every page opens with a ruled `Title Block` (`.wb-tb`) and leads immediately with a figure, `Summary Strip`, or
  `Register`; zero multi-paragraph prose walls, filler ledes, or decorative footer boxes; `.wb-cap` captions stay
  `<= 1` sentence.
- Page titles are `1–3` word noun phrases and numbered `Sheet` titles pair boxed `.wb-sno` with `1–3` word noun
  phrases, free of version boilerplate, explanatory dashes, and parenthetical counts.
- Fixed `Navigation` stays visible and operable at `1440px`, `1280px`, `768px`, and `390px` widths without
  horizontal page overflow.
- Every SVG `<symbol>` declares exact `viewBox="0 0 24 24"`, zero nested symbols, valid `wb-ico-` or `brand-`
  prefixes, and paired [Asset Licenses](assets/LICENSES.md) provenance.
- [Workbench Verifier](scripts/verify_workbench.py) passes with zero errors and `prefers-reduced-motion` disables
  non-essential motion cleanly.
