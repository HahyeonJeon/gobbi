# Analytics Platform Example Assets: Provenance and Licenses

This file records provenance and licensing for every third-party vector mark shipped under
`examples/analytics-platform/assets/` and inlined from `../../assets/ui-icons-sprite.svg` inside
the Workbench skill, along with the typography note. Official marks preserve unmodified upstream
vector silhouette paths used solely to identify technologies and agent runtimes (with any
sprite-safe paint or theme-ink adaptations noted explicitly below); trademarks belong to their
owners.

## Typography Note (No Bundled Font Binaries)

No `.ttf` or `.woff2` font binaries are bundled inside the Workbench skill or plugin package.
The Analytics Platform example links the canonical stylesheet (`../../assets/workbench.css`), which
resolves `--wb-font-sans` and `--wb-font-mono` against locally installed `Inter`, `Pretendard`, and
`JetBrains Mono` fonts and degrades cleanly to system interface and monospace stacks offline.

## Canonical Interface & Runtime Sprite (`../../assets/ui-icons-sprite.svg`)

`index.html` inlines `../../assets/ui-icons-sprite.svg` verbatim (`38` direct-child
`<symbol viewBox="0 0 24 24">` entries with zero nested `<symbol>` elements): `34` geometric
`1.5px`-stroke interface icons (`wb-ico-*`) authored for Gobbi Workbench, plus `4` official agent
runtime marks sourced from `@lobehub/icons-static-svg@1.107.0` (`MIT` License).

`wb-rt-claude`, `wb-rt-codex`, and `wb-rt-grok` preserve unmodified upstream
`@lobehub/icons-static-svg@1.107.0` geometry and paint (`icons/claude-color.svg`,
`icons/openai.svg`, `icons/grok.svg`). `wb-rt-antigravity` preserves the unmodified upstream
Antigravity silhouette path (`M21.751 22.607...` from `icons/antigravity-color.svg`) with an
explicit sprite-safe 4-stop `<linearGradient id="wb-grad-antigravity">` paint adaptation
(`#3186FF` → `#00B95C` → `#FBBC04` → `#FC413D`), replacing the 11 upstream `feGaussianBlur` filters
for crisp `12–14px` `<use href>` rendering.

| Runtime | Symbol ID | Upstream Source | License / Trademark Terms | Optical & Technical Treatment |
|---|---|---|---|---|
| Anthropic Claude | `wb-rt-claude` | `@lobehub/icons-static-svg@1.107.0` (`icons/claude-color.svg`) | `MIT`; Anthropic, PBC trademark | Unmodified upstream geometry and `#D97757` paint, `24×24` |
| Google Antigravity | `wb-rt-antigravity` | `@lobehub/icons-static-svg@1.107.0` (`icons/antigravity-color.svg`) | `MIT`; Google LLC trademark | Unmodified upstream silhouette path (`M21.751 22.607...`); sprite-safe 4-stop `<linearGradient id="wb-grad-antigravity">` replacing 11 upstream `feGaussianBlur` filters for crisp `12–14px` `<use href>` rendering, `24×24` |
| OpenAI Codex | `wb-rt-codex` | `@lobehub/icons-static-svg@1.107.0` (`icons/openai.svg`) | `MIT`; OpenAI, Inc. trademark | Unmodified upstream geometry and `currentColor` paint, `24×24` |
| xAI Grok | `wb-rt-grok` | `@lobehub/icons-static-svg@1.107.0` (`icons/grok.svg`) | `MIT`; xAI Corp. trademark | Unmodified upstream geometry and `currentColor` paint, `24×24` |

### `MIT` License (`@lobehub/icons-static-svg@1.107.0`)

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

## Official Brand Marks (`assets/brand-icons-sprite.svg`)

All 11 technology marks live as direct-child `<symbol id="brand-<slug>" viewBox="0 0 24 24">`
elements inside `assets/brand-icons-sprite.svg` for `file://`-safe inline referencing. No mark is
redrawn; where an upstream file included a wordmark, only the brandmark paths were retained and
uniformly scaled into the normalized `0 0 24 24` optical box via a wrapper `<g transform="...">`.

| Technology | Symbol ID | Upstream Source | License / Trademark Terms | Optical Treatment |
|---|---|---|---|---|
| MinIO | `brand-minio` | Simple Icons 16.36.0, `icons/minio.svg` | Icon data `CC0-1.0`; MinIO, Inc. trademark | Path unchanged in `#C72E49` |
| PostgreSQL | `brand-postgresql` | `wiki.postgresql.org`, `PostgreSQL_logo.3colors.svg` | PostgreSQL trademark policy | All elements preserved; scaled to `24×24` |
| Apache Iceberg | `brand-iceberg` | `github.com/apache/iceberg`, `Iceberg-logo.svg` | Repository `Apache-2.0`; ASF trademark | 17 brandmark paths preserved; scaled to `24×24` |
| Apache Polaris | `brand-polaris` | `github.com/apache/polaris`, `logo.svg` | Repository `Apache-2.0`; ASF trademark | Fill mapped to `currentColor` for theme parity |
| Apache Spark | `brand-spark` | `github.com/apache/spark-website`, `spark-logo-rev.svg` | Repository `Apache-2.0`; ASF trademark | Orange star (`#E25A1C`) only; scaled to `24×24` |
| Trino | `brand-trino` | `github.com/trinodb/trino.io`, `trino-ko_tiny-alt.svg` | Trino Software Foundation trademark | White fills carry subtle grey hairline stroke |
| Apache Arrow | `brand-arrow` | `github.com/apache/arrow-site`, `arrow-logo_chevrons...svg` | Repository `Apache-2.0`; ASF trademark | Three chevrons mapped to `currentColor` |
| Docker | `brand-docker` | Simple Icons 16.36.0, `icons/docker.svg` | Icon data `CC0-1.0`; Docker, Inc. trademark | Path unchanged in `#2496ED` |
| Apache Airflow | `brand-airflow` | `github.com/apache/airflow`, `airflow_logo_light.svg` | Repository `Apache-2.0`; ASF trademark | Hub follows `--wb-brand-af-hub` across themes |
| Python | `brand-python` | `python.org`, `python-logo-generic.svg` | Python Software Foundation trademark policy | Two snakes and linear gradients preserved |
| TypeScript | `brand-typescript` | Simple Icons 16.36.0, `icons/typescript.svg` | Icon data `CC0-1.0`; Microsoft trademark | `#3178C6` mark with `--wb-logo-ground` backing |
