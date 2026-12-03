# Workbench Craft Contract

This contract defines the ten-factor drafting-sheet craft standard, pure neutral black/white/grey surface ladder,
four disciplined color scopes, unstroked SVG typography, concise title discipline, icon sprite validation rules,
and viewport-fixed navigation geometry enforced across every Workbench snapshot. Every token and layout rule
below binds [Style System](assets/workbench.css), [Icon Sprite](assets/ui-icons-sprite.svg),
[Workbench Engine](engine/dist/workbench-engine.js), and [Workbench Verifier](scripts/verify_workbench.py).

## 1. Ten-Factor Drafting-Sheet Craft Standard

### Factor 1 — Pure Neutral Surface Ladder and Four Disciplined Color Scopes

- Build outer chrome, navigation rail, sheet frames, and card or row backgrounds on a **pure neutral black,
  white, and grey surface ladder** with zero beige or warm tint:
  - Light: ground `#e5e5e5`, paper `#ffffff`, band `#f4f4f4`, ink `#111111`, internal rule `#bdbdbd`, outer `1px`
    frame `#111111`.
  - Dark (both `[data-theme="dark"]` and `@media (prefers-color-scheme: dark)`): ground `#0a0a0a`, paper
    `#141414`, band `#1c1c1c`, ink `#f2f2f2`, internal rule `#3a3a3a`, outer `1px` frame `#d8d8d8`.
- Drive interactive chrome states strictly with ink and paper contrast: active `Navigation` sits directly on the
  ground with bold ink plus a `2px` vertical ink bar; active revision toggles (`r1 | r2`) and active filter chips
  use inverted ink fills; step playback uses a monochrome segmented `.wb-tp` transport; severity meters render as
  monochrome 3-bar glyphs (`1`, `2`, or `3` filled bars beside `Low`, `Medium`, or `High`).
- **Prohibited color surfaces:** zero pastel card or row backgrounds, zero cobalt blue chrome, and zero
  decorative colored `border-top` accent stripes on sheets, summary clusters, callouts, or register rows.
- **Four disciplined color scopes:** permit color strictly within these four bounded surfaces, each meeting WCAG
  `AA` contrast in Light and Dark themes:
  1. **Full-color official brand icons (`brand-*`):** visibly rendered across multiple pages (`Overview`,
     `Design`, `Discussion`, `Plan`, `Results`) with zero grayscale damping at rest.
  2. **Editorial syntax highlighting:** WCAG `AA` color syntax tokens inside code viewers (`.wb-code-pane`) in
     both Light and Dark themes.
  3. **Pinpoint semantic status glyphs and hairline chips:** `.wb-status-ok` (`✓` green), `.wb-status-wait` (`◐`
     amber), `.wb-status-stop` (`×` red), and `.wb-status-neutral` (`○` neutral grey, including `Plan` `queued`
     rendered as `○ Planned`) paired with text labels.
  4. **Point-color structural status cues in `Plan` and `Results`:** `3.5px` left semantic status stripe on
     `Plan` task nodes and `Results` coverage pipeline nodes; semantic segmented progress bar in `Plan` (`done`
     emerald plus `in-progress` amber on a neutral track); semantic proportional bars in `Results` (`passed`
     emerald, `failed` crimson, `not run` dashed empty); and `3px` left semantic accent border on Review Verdict
     cards—never tinted card or row fills.
- Support Light, Dark, and System themes through root `data-theme="light" | "dark"`, persisting explicit user
  selection in `localStorage` without layout shift.

### Factor 2 — Typography, Concise Titles, and Figure-First Copy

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
- **Concise noun-phrase titles:** write page titles as `1–3` word noun phrases (`Overview`, `Platform`,
  `Telemetry`, `Discussion`, `Plan`, `Results`) shared verbatim across `Navigation`, `Title Block`, and contents.
  Pair each `Sheet` title with a boxed monospace `.wb-sno` code (`01`, `S1`, `C1`, `P1`, `R1`) and a `1–3` word
  noun phrase (`S1 Architecture`, `C1 Decision Map`, `P1 Delivery Graph`, `R2 Verification Pipeline`, `R3 Test
  Tiers`), omitting version boilerplate, explanatory dashes, and parenthetical counts from titles.
- **Figure-first composition:** open every page immediately with a `Title Block` followed by a visual
  `Sheet Index`, `Diagram`, `Summary Strip`, or `Register`. Multi-paragraph prose walls, filler ledes, decorative
  subtitles, and footer boxes are prohibited; optional `.wb-cap` captions stay at most one sentence, and deeper
  context belongs in the docked `Inspector`.

### Factor 3 — Drafting-Sheet Frame and Darker Wire Grammar

- Frame each `Title Block` (`.wb-tb`) and `Sheet` (`.wb-sheet`) on opaque paper with crisp square `1px` outer
  frames (`#111111` light / `#d8d8d8` dark) and `1px` internal rules (`#bdbdbd` light / `#3a3a3a` dark)
  separating header, local controls, visual body, legend, and optional `.wb-cap` caption.
- Render `Title Block` metadata across a ruled architectural grid (`TITLE`, `PAGE`, `STATUS`, `DATE`, `COMMIT`,
  `REV`) that stacks cleanly on narrow viewports, and place a boxed monospace `.wb-sno` code beside each sheet
  title. Store `sheetNo` separately from `title` and stable `targetId` so renumbering preserves deep links.
- Render `Summary Strip` (`.wb-strip`) as `3–4` ruled monochrome horizontal clusters with `1px` dividers and
  pinpoint semantic glyphs rather than tinted metric boxes.
- Follow `ISO 128` semantic SVG stroke weights with high-contrast neutral connectors:
  - Data wire: `2.5px` (`#111111` light / `#f2f2f2` dark).
  - Command wire: `1.5px` (`#242424` light / `#e0e0e0` dark).
  - Metadata wire: `1.4px` dashed (`#333333` light / `#c0c0c0` dark).
  - Boundary wire: `1.35px` (`#484848` light / `#9c9c9c` dark).
- Render active target selection and keyboard focus rings at `1.5px` to `2px` in pure monochrome ink
  (`var(--wb-ink)`) without altering layout geometry.

### Factor 4 — Elevation, Nested SVG Layers, and Lighting

- Keep outer drafting-sheet frames (`.wb-tb`, `.wb-sheet`, `.wb-strip`) crisp and square (`0px` corner radius) to
  anchor the architectural grid; reserve subtle concentric radii (`4px` to `8px`) for nested SVG diagram regions,
  interactive chips, and docked floating overlays.
- Separate nested SVG depth layers with wide, unmistakable neutral steps and crisp borders rather than SVG
  `drop-shadow()` filters:
  - Light nested SVG layers: `el-1` `#c4c4c4` (edge `#555555`), `el-2` `#d8d8d8` (edge `#444444`), `el-3`
    `#ececec` (edge `#333333`), `el-4` `#ffffff` (edge `#181818`).
  - Dark nested SVG layers: `el-1` `#1c1c1c` (edge `#6b6b6b`), `el-2` `#2c2c2c` (edge `#8a8a8a`), `el-3`
    `#404040` (edge `#aaaaaa`), `el-4` `#555555` (edge `#e0e0e0`).
- Apply a dark-mode specular top rim (`inset 0 1px 0 rgba(255, 255, 255, 0.08)`) on elevated dark paper sheets
  and docked drawers so depth planes separate crisply without muddy drop shadows.

### Factor 5 — Layers and Depth Stack

Every Workbench shell organizes surfaces into four non-overlapping depth planes:

| Plane | Layer | Surface and Behavior |
|---|---|---|
| Plane 0 | Ground | Pure neutral drafting ground (`#e5e5e5` light / `#0a0a0a` dark) inside `.wb-stage` and directly behind `.wb-rail`. |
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
| Desktop (`>= 768px`) | Fixed `.wb-rail` on ground + fixed `44px` `.wb-topbar` | Collapsible rail (`236px` expanded, `52px` icon-only collapsed via `data-rail-collapsed="true" \| "false"`). Active item uses bold ink plus a `2px` vertical ink bar; stage reserves rail width without overflow. |
| Narrow (`< 768px`) | Fixed `44px` `.wb-topbar` + fixed mobile nav drawer | Compact top monochrome bar stays pinned; menu toggle opens a viewport-fixed navigation drawer with focus trap and `Escape` dismissal. |

- Drive `Navigation`, narrow drawer, and `Cmd+K` jump list from one single-source `pages[]` registry in the
  snapshot data.
- Maintain `36px` to `40px` ergonomic hit targets for rail links, theme toggles, filter chips, and drawer actions,
  with live scroll-spy highlighting and monochrome attention counts for open decisions or risks.

### Factor 7 — Motion and Causal Playback

- Use asymmetric exponential-out (`expo-out`) easing curves—snappy entry with gentle settling and faster exit—for
  drawer transitions, rail collapse, focus highlights, and panel switches.
- Animate causal steps on `Diagram` sheets via monochrome segmented `.wb-tp` transport controls (`Prev`,
  `Play/Pause`, `Next`), optional scenario tabs, and horizontal step strips (`1..N` with branch steps), driving an
  energized `stroke-dashoffset` connector trail and monochrome ink packet head.
- **Opt-in playback only:** never auto-play diagram animations on initial render.
- Honor `@media (prefers-reduced-motion: reduce)` by disabling packet travel, dash animations, and smooth-scroll
  sweeps while keeping immediate state updates and active-path highlighting intact.

### Factor 8 — Technical Illustration, Unstroked SVG Text, and Diagram Layout

- Give `Diagram` figures full-sheet horizontal breathing room inside `.wb-sheet`; never crush multi-node drawings
  into narrow multi-column cards or nest card-in-card wrappers.
- **Strict unstroked SVG typography:** never apply `.wb-el-1..4` to SVG `<g>` wrappers; apply level fills and
  strokes exclusively to shape `<rect>` elements and enforce `stroke: none; stroke-width: 0; paint-order: normal;`
  on all SVG `<text>` and `<tspan>` elements so text stays razor-sharp in both themes. Place opaque paper label
  backing rectangles behind wire labels instead of stroking `<text>`.
- Route orthogonal connectors with filleted `5px` quadratic (`Q`) Bezier elbows (`FILLET_RADIUS = 5`), clear
  wire-crossing bridges when orthogonal lines intersect, and badge chips at least `22px` tall.
- Support orthogonal architecture, flow, operations, and dependency drawings plus `chartKind` modes (`pipeline`,
  `stacked-bars`, `rate-scope`, `decision-map`), recomposing wide horizontal diagrams vertically on narrow
  viewports so labels stay legible without microscopic scaling.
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
- Keep `wb-ico-*` icons strictly monochrome (`currentColor`), while rendering official `brand-*` icons in full
  official brand colors with zero grayscale damping across `Overview`, `Design`, `Discussion`, `Plan`, and
  `Results`.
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
  diffs beside paired source code.
- Deliver built-in inspection affordances across every snapshot:
  - `Cmd+K` / `Ctrl+K` quick search across pages, targets, decisions, tasks, checks, outputs, and risks.
  - Keyboard navigation (`Escape` closes active drawer, arrow keys traverse registers, `Enter` opens `Inspector`).
  - Client-side facet chip filtering, instant text search, column sorting, and monochrome 3-bar severity meters on
    `Register` sheets.
  - Clickable `decisionRefs` chips on `Design` sheets jumping to `Discussion`, and `affectedRefs` chips on
    `Discussion` sheets jumping back to `Design` and `Plan`.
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
| Active stage | `.wb-stage` | Recessed pure neutral ground hosting `[data-wb-page="<pageId>"]` |
| `Title Block` | `.wb-tb` | Ruled architectural header grid (`TITLE`, `PAGE`, `STATUS`, `DATE`, `COMMIT`, `REV`) |
| `Sheet` | `.wb-sheet` | Opaque paper frame with square `1px` outer border and `1px` internal rules |
| Sheet number | `.wb-sno` | Boxed monospace code (`01`, `S1`, `C1`, `P1`, `R1`) beside each sheet title |
| `Summary Strip` | `.wb-strip` | Ruled `3–4` cluster monochrome horizontal count bar |
| Sheet caption | `.wb-cap` | Optional `<= 1` sentence sheet caption beneath visual body |
| Playback transport | `.wb-tp` | Monochrome segmented `Prev` / `Play` / `Next` step control bar |
| Code viewer | `.wb-code-pane` | Tabular line-numbered code pane with WCAG `AA` editorial color syntax tokens |
| `Inspector` | `.wb-inspector` | Right-docked `360px` target specification, ontology, relations, and handoff panel |
| `Feedback` | `.wb-feedback` | Right-docked reload-safe target-addressed change request collector and exporter |
| Page root | `[data-wb-page="<pageId>"]` | Canonical page root matching snapshot `pages[].pageId` |
| Target binding | `[data-wb-target="<targetId>"]` | Any selectable diagram node, sheet, decision, task, check, specimen, or row |
| Semantic glyphs | `.wb-status-ok`, `.wb-status-wait`, `.wb-status-stop`, `.wb-status-neutral` | Pinpoint status glyph classes (`✓`, `◐`, `×`, `○`) with text labels |
| Snapshot data | `<script id="wb-snapshot-data" type="application/json">` | Embedded revision-scoped JSON payload parsed on boot |

## 3. Craft Acceptance Checklist

Before marking Phase 2 complete, confirm every item holds on the rendered disk snapshot:

- Zero broken relative links, missing optional local fonts, missing images, or `404` local assets.
- Pure neutral black, white, and grey surface ladder (zero warm/beige tint, zero pastel card or row fills, zero
  cobalt blue chrome, zero decorative top borders); color appears strictly in the four disciplined scopes (official
  `brand-*` icons across pages, `.wb-code-pane` WCAG `AA` syntax highlighting, pinpoint semantic glyphs/hairline
  chips, and `Plan`/`Results` point-color status cues).
- Strict unstroked SVG typography: zero `.wb-el-1..4` classes on `<g>` wrappers, and `stroke: none; stroke-width:
  0; paint-order: normal;` on all SVG `<text>` and `<tspan>` nodes.
- Every page opens with a ruled `Title Block` (`.wb-tb`) and leads immediately with a figure, `Summary Strip`, or
  `Register`; zero `decision-gate` sections on `Design` pages; zero multi-paragraph prose walls or filler ledes;
  `.wb-cap` captions stay `<= 1` sentence.
- Page titles are `1–3` word noun phrases and numbered `Sheet` titles pair boxed `.wb-sno` with `1–3` word noun
  phrases, free of version boilerplate, explanatory dashes, and parenthetical counts.
- Fixed `Navigation` stays visible and operable at `1440px`, `1280px`, `768px`, and `390px` widths without
  horizontal page overflow.
- Every SVG `<symbol>` declares exact `viewBox="0 0 24 24"`, zero nested symbols, valid `wb-ico-` or `brand-`
  prefixes, and paired [Asset Licenses](assets/LICENSES.md) provenance.
- [Workbench Verifier](scripts/verify_workbench.py) passes with zero errors and `prefers-reduced-motion` disables
  non-essential motion cleanly.
