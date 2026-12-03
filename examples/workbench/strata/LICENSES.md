# Strata Workbench Assets: Provenance & Licenses

Every third-party asset shipped under `examples/workbench/strata/assets/` alongside its upstream source, checksum or version, license terms, and any optical treatment applied for light/dark readability. Fonts are unmodified upstream release files placed next to their license files. Official technology marks are unmodified upstream vector paths used solely to identify open-source technologies; all trademarks belong to their respective owners.

## Self-Hosted Fonts

| Font | File | SHA-256 | Upstream Source | License |
|---|---|---|---|---|
| Inter 4.1 (font revision 4.001) | `assets/fonts/inter/Inter[opsz,wght].ttf` | `29160a80ff49ddcab2c97711247e08b1fab27a484a329ce8b813d820dc559031` | Inter author's Google Fonts build, `Inter-4.1-GoogleFonts.zip` (`github.com/rsms/inter`, commit `66647c0b`); byte-identical to `ofl/inter/Inter[opsz,wght].ttf` in `github.com/google/fonts` (`e1d64801`) | SIL Open Font License 1.1 (`assets/fonts/inter/LICENSE.txt`, from `rsms/inter` v4.1) |
| JetBrains Mono 2.304 | `assets/fonts/jetbrains-mono/JetBrainsMono[wght].ttf` | `662a196d58f1183bf2d77428b6d5283fe3f45161ab021bea4036bc98e5cac016` | `github.com/JetBrains/JetBrainsMono` release `v2.304` (`JetBrainsMono-2.304.zip`, `fonts/variable/JetBrainsMono[wght].ttf`) | SIL Open Font License 1.1 (`assets/fonts/jetbrains-mono/OFL.txt`, with `assets/fonts/jetbrains-mono/AUTHORS.txt`) |

Both typefaces are variable fonts (one file per family covering all weights used by `workbench.css`). Inter uses the Google Fonts hinted TTF build rather than the unhinted WOFF2 archive because it includes `gasp` and `prep` hinting tables, preventing whole-pixel advance rounding from widening small body text on Linux rasterizers.

`workbench.css` lists `Pretendard Variable` / `Pretendard` after Inter as an optional local Hangul fallback. Pretendard is not bundled and is used only when already installed on the viewer's system.

## Official Brand Marks (`assets/brand-icons-sprite.svg`)

All 11 technology marks live as direct-child `<symbol id="brand-<slug>" viewBox="0 0 24 24">` elements inside `assets/brand-icons-sprite.svg` for `file://`-safe inline referencing. No mark is redrawn; where an upstream file also included a wordmark, only the brandmark paths were retained and uniformly scaled into the normalized `0 0 24 24` optical box via a wrapper `<g transform="...">`.

| Technology | Symbol ID | Upstream Source | License / Trademark Terms | Optical & Technical Treatment |
|---|---|---|---|---|
| MinIO | `brand-minio` | Simple Icons 16.36.0, `icons/minio.svg` | Icon data CC0-1.0; MinIO, Inc. trademark | Path unchanged in brand hex `#C72E49` |
| PostgreSQL | `brand-postgresql` | `wiki.postgresql.org`, `PostgreSQL_logo.3colors.svg` | PostgreSQL trademark policy (artwork license not stated in upstream file) | All elements preserved; uniformly scaled into `0 0 24 24` |
| Apache Iceberg | `brand-iceberg` | `github.com/apache/iceberg`, `site/docs/assets/images/Iceberg-logo.svg` | Repository Apache-2.0; ASF trademark | 17 brandmark paths preserved; wordmark omitted; uniformly scaled into `0 0 24 24` |
| Apache Polaris | `brand-polaris` | `github.com/apache/polaris`, `site/assets/icons/logo.svg` | Repository Apache-2.0; ASF trademark | Brandmark path only; fill mapped to `currentColor` for light/dark ink parity; uniformly scaled into `0 0 24 24` |
| Apache Spark | `brand-spark` | `github.com/apache/spark-website`, `images/spark-logo-rev.svg` | Repository Apache-2.0; ASF trademark | Orange star (`#E25A1C`) only; uniformly scaled into `0 0 24 24` |
| Trino | `brand-trino` | `github.com/trinodb/trino.io`, `assets/images/trino-logo/trino-ko_tiny-alt.svg` | Trino Software Foundation trademark (repository has no license file) | All elements preserved; white parts carry a subtle grey hairline stroke (`paint-order="stroke"`) so the mark reads on light paper; uniformly scaled into `0 0 24 24` |
| Apache Arrow | `brand-arrow` | `github.com/apache/arrow-site`, `img/arrow-logo_chevrons_black-txt_transparent-bg.svg` | Repository Apache-2.0; ASF trademark | Three chevrons preserved; fill/stroke mapped to `currentColor` for light/dark parity; uniformly scaled into `0 0 24 24` |
| Docker | `brand-docker` | Simple Icons 16.36.0, `icons/docker.svg` | Icon data CC0-1.0; Docker, Inc. trademark | Path unchanged in brand hex `#2496ED` |
| Apache Airflow | `brand-airflow` | `github.com/apache/airflow`, `registry/public/airflow_logo_light.svg` | Repository Apache-2.0; ASF trademark | Pinwheel only; center hub follows CSS token `--wb-brand-af-hub` (`#4a4848` light / `#ffffff` dark), matching upstream light/dark artwork; uniformly scaled into `0 0 24 24` |
| Python | `brand-python` | `python.org`, `static/community_logos/python-logo-generic.svg` | PSF trademark policy | Two snakes and official linear gradients preserved (gradient stops inlined in top-level `<defs>` without deprecated `xlink:href`); wordmark and drop shadow omitted; uniformly scaled into `0 0 24 24` |
| TypeScript | `brand-typescript` | Simple Icons 16.36.0, `icons/typescript.svg` | Icon data CC0-1.0; Microsoft trademark | Path unchanged in `#3178C6`; backing rectangle (`--wb-logo-ground`) behind knocked-out letters so they remain white on dark surfaces |

## Workbench UI Interface Icons

The 34 geometric `1.5px`-stroke interface icons in `.gobbi/projects/gobbi/skills/workbench/assets/ui-icons-sprite.svg` (`wb-ico-*`) are original minimal vector glyphs authored directly for the Workbench Design System with zero third-party icon dependencies.
