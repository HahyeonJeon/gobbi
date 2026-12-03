# Workbench Craft Contract

This contract defines the ten-factor visual craft standard, active HTML/CSS/TypeScript architecture, icon sprite
validation rules, and viewport-fixed navigation geometry enforced across every Workbench snapshot. Every token
and layout rule below binds [Workbench CSS](assets/workbench.css), [UI Icons Sprite](assets/ui-icons-sprite.svg),
[Workbench Engine](engine/dist/workbench-engine.js), and [Workbench Verifier](scripts/verify_workbench.py).

## 1. Ten-Factor Design Craft Standard

### Factor 1 — Color and Value

- Build chrome on a warm monochrome `oklch` neutral ramp across recessed canvas, primary surface, muted borders,
  and readable ink steps so technical diagrams and code carry visual weight.
- Reserve **one focal accent** strictly for active selection, keyboard focus rings, active navigation state, and
  animated packet heads; never color passive cards, headers, or chrome containers with it.
- Express status exclusively through four semantic classes—`.wb-status-ok` (`passed`/`ok`/`resolved`),
  `.wb-status-wait` (`pending`/`in-progress`/`wait`), `.wb-status-stop`
  (`failed`/`blocked`/`stop`/`stale-needs-rerun`), and `.wb-status-neutral`
  (`not run`/`inconclusive`/`neutral`/`deferred`)—meeting WCAG `AA` contrast in both themes.
- Support Light, Dark, and System themes through root `data-theme="light" | "dark"`, persisting explicit user
  selection in `localStorage` without layout shift.
- **Zero colored card top borders:** never place decorative `border-top` accent stripes on cards, callouts, or
  summary panels.

### Factor 2 — Typography and Copy Discipline

- Ship canonical [Workbench CSS](assets/workbench.css) with clean system fallback stacks so it remains
  zero-dependency on disk and never triggers network font loads on `file://`. Snapshots bundling self-hosted
  `Inter` and `JetBrains Mono` pair an optional project-local `fonts.css` beside `workbench.css` together with
  [Asset Licenses](assets/LICENSES.md) provenance.
- Apply a crisp editorial type scale with optical tracking (`-0.02em` on display headings, `+0.05em` on uppercase
  micro-labels), `font-variant-numeric: tabular-nums` on counts, line numbers, and timestamps, and
  `font-variant-ligatures: none` on code and target identifiers.
- Measure dynamic SVG text lengths with `getComputedTextLength()` (and calibrated static metrics during build
  generation) so node titles, chips, and wire labels never clip or collide.
- **Zero filler ledes, decorative subtitles, or footer boxes:** omit introductory fluff, redundant banner
  subtitles, and decorative page footers; every displayed line must carry goal, specification, or evidence.

### Factor 3 — Stroke and Border Grammar

- Separate HTML cards and panels with hairline `1px` translucent borders and subtle surface luminance shifts
  rather than heavy `1.5px` high-contrast ink cages.
- Follow `ISO 128` semantic SVG stroke weights across technical figures:
  - Thin (`0.75px` to `1px`): auxiliary guides, grids, and secondary annotations.
  - Medium (`1.25px` to `1.5px`): structural boxes, containers, and standard connectors.
  - Heavy (`2px`): primary system boundaries and highlighted causal paths.
- Render active selection and keyboard focus outlines at `1.5px` to `2px` in the single focal accent so selected
  targets read immediately without altering geometry.

### Factor 4 — Elevation and Lighting

- Enforce unified concentric corner radii across both HTML containers and SVG primitives (`outerRadius =
  innerRadius + padding`) so nested panels, pills, and diagram boxes share one optical rhythm.
- Apply a dark-mode specular top rim (`inset 0 1px 0 oklch(1 0 0 / 0.06)`) on elevated dark surfaces so depth
  planes separate crisply without muddy drop shadows.
- Pre-compose SVG elevation with clean luminance planes and crisp borders rather than expensive per-rectangle SVG
  `drop-shadow()` filters that degrade zoom and scroll responsiveness.

### Factor 5 — Layers and Depth Stack

Every Workbench shell organizes surfaces into four non-overlapping depth planes:

| Plane | Layer | Surface and Behavior |
|---|---|---|
| Plane 0 | Canvas | Recessed viewport ground inside `.wb-stage` holding generous-width figures and sections. |
| Plane 1 | Surface | Primary cards, tables, code panels, decision gates, and figure frames with `1px` hairline borders. |
| Plane 2 | Sticky Controls | Fixed `48px` frosted `.wb-topbar` (`backdrop-filter: blur(12px)`), fixed `.wb-rail`, and sticky table headers. |
| Plane 3 | Docked Drawers | Right-docked `360px` `.wb-inspector` and `.wb-feedback` drawers (`bottom sheet` or modal drawer below `768px`). |

- Dock the `Inspector Drawer` beside the stage instead of spawning floating popups that obscure neighboring nodes
  or connectors.

### Factor 6 — Always-Fixed Navigation

Primary navigation remains permanently anchored to the viewport at every screen width so standard `1280px` to
`1440px` laptops never lose multi-page switching:

| Viewport Range | Navigation Chrome | Geometry and Behavior |
|---|---|---|
| Desktop (`>= 768px`) | Fixed `.wb-rail` + fixed `48px` `.wb-topbar` | Collapsible rail (`248px` expanded, `56px` icon-only collapsed via `data-rail-collapsed="true" \| "false"`). Stage reserves rail width without horizontal overflow. |
| Narrow (`< 768px`) | Fixed `48px` `.wb-topbar` + fixed mobile nav drawer | Compact top utility bar stays pinned; menu toggle opens a viewport-fixed navigation drawer with focus trap and `Escape` dismissal. |

- Drive the rail, narrow drawer, and `Cmd+K` jump list from one single-source page registry in the snapshot data.
- Maintain `36px` to `40px` ergonomic hit targets for rail links, theme toggles, filter chips, and drawer actions,
  with live scroll-spy highlighting and attention counts for open decision gates or blockers.

### Factor 7 — Motion and Causal Playback

- Use asymmetric exponential-out (`expo-out`) easing curves—snappy entry with gentle settling and faster exit—for
  drawer transitions, rail collapse, focus highlights, and panel switches.
- Animate causal steps on `Interactive Figure Stage` diagrams with a packet scale-and-fade arrival envelope paired
  with an energized `stroke-dashoffset` connector trail.
- **Opt-in playback only:** never auto-play diagram animations on initial render; provide explicit `Prev`,
  `Play/Pause`, and `Next` step controls.
- Honor `@media (prefers-reduced-motion: reduce)` by disabling packet travel, dash animations, and smooth-scroll
  sweeps while keeping immediate state updates and active-path highlighting intact.

### Factor 8 — Technical Illustration and Diagram Layout

- Give technical figures generous horizontal breathing room inside `.wb-stage`; never crush multi-node diagrams
  into narrow multi-column cards.
- Route orthogonal connectors with filleted `5px` cubic Bezier elbows, clear wire-crossing bridges when orthogonal
  lines intersect, paper-haloed wire labels (`paint-order: stroke` matched to canvas background), and badge chips
  at least `22px` tall.
- Recompose wide horizontal pipelines vertically on narrow viewports so labels stay legible without microscopic
  scaling.
- Emit SVG geometry from typed TypeScript renderers that verify explicit `viewBox`, finite coordinates, and
  non-overlapping label boxes at build time.

### Factor 9 — Build-Validated Official Icon Sprite

- Package interface icons and product brand marks inside an inline SVG `<symbol>` sprite so every icon renders
  reliably on `file://` without external requests or broken image tags.
- Enforce strict build-time invariants via [Workbench Verifier](scripts/verify_workbench.py):
  - Every `<symbol>` declares an exact `viewBox="0 0 24 24"`.
  - Zero nested `<symbol>` elements inside another `<symbol>`.
  - Strict symbol ID prefixes: `<symbol id="wb-ico-<name>">` for interface chrome and
    `<symbol id="brand-<slug>">` for unmodified upstream brand marks.
- Apply grayscale-quiet styling (`currentColor` or low-chroma neutral) at rest and transition to full brand or
  focal color on hover, keyboard focus, or active selection.
- Pair every sprite and optional bundled font set with [Asset Licenses](assets/LICENSES.md) recording upstream
  project name, source URL or package version, license identifier (`MIT`, `Apache-2.0`, `ISC`, `OFL-1.1`, or
  brand guidelines), and modification notice.

### Factor 10 — Active HTML, CSS, and TypeScript Architecture

- Author interactive behavior in strict TypeScript and compile it to a single `file://`-safe classic non-module
  bundle ([Workbench Engine](engine/dist/workbench-engine.js)) loaded with `<script defer src="...">`.
  [Workbench Verifier](scripts/verify_workbench.py) enforces classic script syntax (rejecting
  `<script type="module">` and module import/export syntax that fail under `file://` `CORS` rules) alongside
  immutable cross-revision feedback reconciliation.
- Maintain Visual Studio Code Light+ and Dark+ syntax-highlighting parity with tabular line numbers in
  `Spec & Code Parity Panel` views, pairing live visual renders or before/after baselines beside source code at
  equal width.
- Deliver built-in inspection affordances across every snapshot:
  - `Cmd+K` / `Ctrl+K` quick search across pages, targets, tasks, checks, and issues.
  - Keyboard navigation (`Escape` closes active drawer, arrow keys traverse matrices, `Enter` opens inspector).
  - Client-side facet chip filtering, instant text search, and column sorting on `Evidence & Ledger Table`.
  - Smooth pan, zoom, and fit-to-stage controls on `Interactive Figure Stage`.
  - Reload-safe `Feedback Drawer` drafts in `localStorage` with Markdown + JSON copy and selectable `<textarea>`
    fallback when `navigator.clipboard` is unavailable on `file://`.

## 2. Shared Layout and Style Hook Contract

Every generated workbench HTML document must preserve these exact hooks defined jointly with
[Workbench Schema](schema.md), [Workbench CSS](assets/workbench.css), and
[Workbench Engine](engine/dist/workbench-engine.js):

| Surface | Required Hook or Attribute | Allowed Values / Role |
|---|---|---|
| Root `<html>` | `data-theme` | `"light"` or `"dark"` |
| Root `<html>` | `data-rail-collapsed` | `"true"` or `"false"` |
| Root `<html>` | `data-inspector-open` | `"true"` or `"false"` |
| Root `<html>` | `data-feedback-open` | `"true"` or `"false"` |
| Root `<html>` | `data-rev` | Active revision identifier (`"<revId>"`) |
| Shell container | `.wb-shell` | Outer grid framing fixed chrome, stage, and drawers |
| Top utility bar | `.wb-topbar` | Fixed `48px` frosted bar with breadcrumb, provenance, search, theme, feedback |
| Navigation rail | `.wb-rail` | Fixed collapsible desktop rail and mobile drawer target |
| Active stage | `.wb-stage` | Main scrollable inspection canvas hosting `[data-wb-page="<pageId>"]` |
| Inspector panel | `.wb-inspector` | Right-docked `360px` target ontology, relations, and handoff drawer |
| Feedback panel | `.wb-feedback` | Persistent target-addressed change request collector and exporter |
| Page section | `[data-wb-page="<pageId>"]` | Canonical page root matching snapshot `pages[].pageId` |
| Target element | `[data-wb-target="<targetId>"]` | Any selectable node, gate, task, check, specimen, or row |
| Semantic status | `.wb-status-ok`, `.wb-status-wait`, `.wb-status-stop`, `.wb-status-neutral` | Strict status styling bound to verified evidence states |
| Snapshot data | `<script id="wb-snapshot-data" type="application/json">` | Embedded revision-scoped JSON payload parsed on boot |

## 3. Craft Acceptance Checklist

Before marking Phase 2 complete, confirm every item holds on the rendered disk snapshot:

- Zero broken relative links, missing optional local fonts, missing images, or `404` local assets.
- Zero colored top accent borders on cards; zero filler ledes, redundant subtitles, or decorative footer boxes.
- Single focal accent used exclusively for selection, focus, active nav, and animated packet heads.
- Fixed navigation stays visible and operable at `1440px`, `1280px`, `768px`, and `390px` widths without
  horizontal page overflow.
- Every SVG `<symbol>` declares exact `viewBox="0 0 24 24"`, zero nested symbols, valid `wb-ico-` or `brand-`
  symbol ID prefixes, and paired [Asset Licenses](assets/LICENSES.md) provenance.
- [Workbench Verifier](scripts/verify_workbench.py) passes with zero errors—enforcing exact `0 0 24 24` viewBox
  and `wb-ico-`/`brand-` prefixes, classic script syntax, and immutable feedback reconciliation—and
  `prefers-reduced-motion` disables non-essential motion cleanly.
