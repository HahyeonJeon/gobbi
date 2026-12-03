# Workbench Canonical Assets: Provenance and Licenses

This file documents provenance and licensing for every canonical asset shipped under
`.gobbi/projects/gobbi/skills/workbench/assets/`, and explains how project-specific Workbench snapshots append
provenance rows for any self-hosted fonts and brand icon sprites they bundle.

## Canonical Assets

| Asset | Contents & Geometry | Authorship / Upstream Source | License |
|---|---|---|---|
| `ui-icons-sprite.svg` | 34 geometric `1.5px`-stroke interface icons (`wb-ico-*`), each a direct-child `<symbol viewBox="0 0 24 24">` with zero nested `<symbol>` elements | Original minimal vector glyphs authored for Gobbi Workbench; zero third-party icon dependencies | Same license as this repository |
| `workbench.css` | Canonical Gobbi Workbench Style System implementing the pure neutral black, white, and grey surface ladder, four disciplined color scopes (brand icons, editorial code syntax, pinpoint semantic glyphs, and Plan/Results structural status cues), unstroked SVG typography, square ink-framed sheets, responsive fixed shell, and `ISO 128` SVG grammar; omits `@font-face` rules so canonical assets stay self-contained without bundled font binaries | Authored for Gobbi Workbench | Same license as this repository |

### Included `ui-icons-sprite.svg` Symbols (34)

`wb-ico-overview`, `wb-ico-design`, `wb-ico-plan`, `wb-ico-verification`, `wb-ico-issues`, `wb-ico-search`,
`wb-ico-sun`, `wb-ico-moon`, `wb-ico-monitor`, `wb-ico-sidebar`, `wb-ico-close`, `wb-ico-comment`,
`wb-ico-inspect`, `wb-ico-play`, `wb-ico-pause`, `wb-ico-prev`, `wb-ico-next`, `wb-ico-zoom-in`,
`wb-ico-zoom-out`, `wb-ico-fit`, `wb-ico-copy`, `wb-ico-download`, `wb-ico-check`, `wb-ico-alert`,
`wb-ico-clock`, `wb-ico-stop`, `wb-ico-external`, `wb-ico-filter`, `wb-ico-chevron`, `wb-ico-spark`,
`wb-ico-layers`, `wb-ico-code`, `wb-ico-git-commit`, `wb-ico-refresh`.

All 34 symbols share an optically normalized `0 0 24 24` coordinate box, `fill="none"`, `stroke="currentColor"`,
`stroke-width="1.5"`, and round caps and joins so they inherit theme ink cleanly in Light and Dark modes.

## Project Snapshot Provenance Extensions

Canonical `workbench.css` does not ship font binaries or third-party product marks. When a project snapshot
bundles self-hosted fonts or technology brand icons alongside `workbench.css`, copy or extend this file into the
snapshot root (`LICENSES.md`) and append the sections below.

### 1. Self-Hosted Fonts (Optional Sibling `fonts.css`)

Snapshots that bundle self-hosted variable fonts (for example, hinted Inter 4.1 and JetBrains Mono 2.304) place
unmodified upstream font files and their license texts under `assets/fonts/<family>/`, declare `@font-face` rules
in a sibling `assets/fonts.css` linked beside `assets/workbench.css`, and append a row per bundled font file:

```markdown
## Self-Hosted Fonts

| Font | File | SHA-256 | Upstream Source | License |
|---|---|---|---|---|
| Inter 4.1 | `assets/fonts/inter/Inter[opsz,wght].ttf` | `<sha256>` | `<upstream release / repo / commit>` | `SIL OFL-1.1` (`assets/fonts/inter/LICENSE.txt`) |
| JetBrains Mono 2.304 | `assets/fonts/jetbrains-mono/JetBrainsMono[wght].ttf` | `<sha256>` | `<upstream release / repo / tag>` | `SIL OFL-1.1` (`assets/fonts/jetbrains-mono/OFL.txt`) |
```

### 2. Project Brand Marks (`assets/brand-icons-sprite.svg`)

Snapshots that depict third-party technologies ship unmodified upstream vector marks as direct-child
`<symbol id="brand-<slug>" viewBox="0 0 24 24">` elements inside `assets/brand-icons-sprite.svg`
(inline-referenced for `file://` safety) and append one row per mark:

```markdown
## Official Brand Marks (`assets/brand-icons-sprite.svg`)

| Technology | Symbol ID | Upstream Source | License / Trademark Terms | Optical & Technical Treatment |
|---|---|---|---|---|
| `<Product Name>` | `brand-<slug>` | `<package version or official repo path>` | `<SPDX license + trademark notice>` | `<scaling to 0 0 24 24 / currentColor or light-dark token note>` |
```

Every snapshot `LICENSES.md` should preserve the canonical `ui-icons-sprite.svg` attribution row above alongside
its project-specific font and brand icon tables.
