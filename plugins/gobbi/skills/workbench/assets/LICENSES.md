# Workbench Canonical Assets: Provenance and Licenses

This file documents provenance and licensing for every canonical asset shipped under
`.gobbi/projects/gobbi/skills/workbench/assets/`, and explains how project-specific Workbench snapshots append
provenance rows for any self-hosted fonts and brand icon sprites they bundle.

## Canonical Assets

| Asset | Contents & Geometry | Authorship / Upstream Source | License |
|---|---|---|---|
| `ui-icons-sprite.svg` | 38 direct-child `<symbol viewBox="0 0 24 24">` entries with zero nested `<symbol>` elements: 34 geometric `1.5px`-stroke interface icons (`wb-ico-*`) plus 4 official agent runtime marks (`wb-rt-claude`, `wb-rt-antigravity`, `wb-rt-codex`, `wb-rt-grok`) | 34 original minimal vector glyphs authored for Gobbi Workbench; 4 official runtime marks sourced from `@lobehub/icons-static-svg@1.107.0` | Repository license (`wb-ico-*`); `MIT` (`@lobehub/icons-static-svg`) plus respective owner trademark terms (`wb-rt-*`) |
| `workbench.css` | Canonical Gobbi Workbench Style System implementing the brighter near-white neutral surface ladder, subtle layered CSS `drop-shadow` SVG elevation, sharp `rx=2..3` rectangular corners, semantic-only dashed strokes, pure-ink active plus emerald/crimson 4-state opacity hierarchy (zero orange), four disciplined color scopes, unstroked SVG typography, responsive fixed shell, and `ISO 128` SVG grammar; omits `@font-face` rules so canonical assets stay self-contained without bundled font binaries | Authored for Gobbi Workbench | Same license as this repository |

### Included `ui-icons-sprite.svg` Interface Symbols (34 `wb-ico-*`)

`wb-ico-overview`, `wb-ico-design`, `wb-ico-plan`, `wb-ico-verification`, `wb-ico-issues`, `wb-ico-search`,
`wb-ico-sun`, `wb-ico-moon`, `wb-ico-monitor`, `wb-ico-sidebar`, `wb-ico-close`, `wb-ico-comment`,
`wb-ico-inspect`, `wb-ico-play`, `wb-ico-pause`, `wb-ico-prev`, `wb-ico-next`, `wb-ico-zoom-in`,
`wb-ico-zoom-out`, `wb-ico-fit`, `wb-ico-copy`, `wb-ico-download`, `wb-ico-check`, `wb-ico-alert`,
`wb-ico-clock`, `wb-ico-stop`, `wb-ico-external`, `wb-ico-filter`, `wb-ico-chevron`, `wb-ico-spark`,
`wb-ico-layers`, `wb-ico-code`, `wb-ico-git-commit`, `wb-ico-refresh`.

All 34 interface symbols share an optically normalized `0 0 24 24` coordinate box, `fill="none"`,
`stroke="currentColor"`, `stroke-width="1.5"`, and round caps and joins so they inherit theme ink cleanly in
Light and Dark modes.

### Official Agent Runtime Marks (4 `wb-rt-*`)

Four official agent runtime marks are bundled in `ui-icons-sprite.svg` from `@lobehub/icons-static-svg@1.107.0`
(`MIT` License) so agent runtimes render with recognizable marks in Provenance strips, `Plan` task cards,
`Comparison` runtime headers, and `Results` reviews. `wb-rt-claude`, `wb-rt-codex`, and `wb-rt-grok` preserve
unmodified upstream `@lobehub/icons-static-svg@1.107.0` geometry and paint, whereas `wb-rt-antigravity` preserves
the unmodified upstream Antigravity silhouette path (`M21.751 22.607...` from `icons/antigravity-color.svg`)
paired with a documented sprite-safe 4-stop `<linearGradient id="wb-grad-antigravity">` paint adaptation
(replacing 11 upstream `feGaussianBlur` filters so `<use href>` renders crisply at `12–14px` across browsers
without filter-clipping artifacts). Each mark remains subject to its owner's trademark terms:

| Runtime | Symbol ID | Upstream Source | License / Trademark Terms | Optical & Technical Treatment |
|---|---|---|---|---|
| Anthropic Claude | `wb-rt-claude` | `@lobehub/icons-static-svg@1.107.0` (`icons/claude-color.svg`) | `MIT` License; Claude and Anthropic marks are trademarks of Anthropic, PBC | Unmodified upstream starburst geometry and `#D97757` paint, normalized to `0 0 24 24` |
| Google Antigravity | `wb-rt-antigravity` | `@lobehub/icons-static-svg@1.107.0` (`icons/antigravity-color.svg`) | `MIT` License; Antigravity and Google marks are trademarks of Google LLC | Unmodified upstream silhouette path (`M21.751 22.607...`) with sprite-safe 4-stop `<linearGradient id="wb-grad-antigravity">` (`#3186FF` → `#00B95C` → `#FBBC04` → `#FC413D`) replacing 11 upstream `feGaussianBlur` filters for crisp `12–14px` `<use href>` rendering |
| OpenAI Codex | `wb-rt-codex` | `@lobehub/icons-static-svg@1.107.0` (`icons/openai.svg`) | `MIT` License; OpenAI and Codex marks are trademarks of OpenAI, Inc. | Unmodified upstream blossom geometry using `currentColor` for crisp Light/Dark ink contrast, normalized to `0 0 24 24` |
| xAI Grok | `wb-rt-grok` | `@lobehub/icons-static-svg@1.107.0` (`icons/grok.svg`) | `MIT` License; Grok and xAI marks are trademarks of xAI Corp. | Unmodified upstream orbital slash geometry using `currentColor` for crisp Light/Dark ink contrast, normalized to `0 0 24 24` |

#### Upstream `MIT` License Notice (`@lobehub/icons-static-svg@1.107.0`)

```text
MIT License

Copyright (c) 2023 LobeHub

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Project Snapshot Provenance Extensions

Canonical `workbench.css` does not ship font binaries or third-party service marks beyond the four runtime marks
above. When a project snapshot bundles self-hosted fonts or technology brand icons alongside `workbench.css`,
copy or extend this file into the snapshot root (`LICENSES.md`) and append the sections below.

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

Every snapshot `LICENSES.md` should preserve the canonical `ui-icons-sprite.svg` attribution rows above alongside
its project-specific font and brand icon tables.
