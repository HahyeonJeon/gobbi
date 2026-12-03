# Analytics Platform Example Assets: Provenance and Licenses

This file records provenance and licensing for every third-party vector mark shipped under
`examples/analytics-platform/assets/` inside the Workbench skill, along with the typography note.
Official technology marks are unmodified upstream vector paths used solely to identify open-source
technologies; all trademarks belong to their respective owners.

## Typography Note (No Bundled Font Binaries)

No `.ttf` or `.woff2` font binaries are bundled inside the Workbench skill or plugin package.
The Analytics Platform example links the canonical stylesheet (`../../assets/workbench.css`), which
resolves `--wb-font-sans` and `--wb-font-mono` against locally installed `Inter`, `Pretendard`, and
`JetBrains Mono` fonts and degrades cleanly to system interface and monospace stacks offline.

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

## Workbench Interface Icons

The 34 geometric `1.5px`-stroke interface icons in `../../assets/ui-icons-sprite.svg` (`wb-ico-*`)
are original minimal vector glyphs authored directly for the Workbench Design System.
