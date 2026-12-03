# Strata Example Assets: Provenance and Licenses

This file records provenance and licensing for every third-party vector mark shipped under
`examples/strata/assets/` inside the Workbench skill, along with the typography note for this in-skill example.
Official technology marks are unmodified upstream vector paths used solely to identify open-source technologies;
all trademarks belong to their respective owners.

## Typography Note (No Bundled Font Binaries)

No `.ttf` or `.woff2` font binaries are bundled inside the Workbench skill or plugin package. The Strata example
links the canonical Workbench stylesheet (`../../assets/workbench.css`), which resolves `--wb-font-sans` and
`--wb-font-mono` against locally installed `Inter`, `Pretendard`, and `JetBrains Mono` fonts and degrades cleanly
to system interface and monospace stacks with zero network requests.

## Official Brand Marks (`assets/brand-icons-sprite.svg`)

All 11 technology marks live as direct-child `<symbol id="brand-<slug>" viewBox="0 0 24 24">` elements inside
`assets/brand-icons-sprite.svg` for `file://`-safe inline referencing. No mark is redrawn; where an upstream file
also included a wordmark, only the brandmark paths were retained and uniformly scaled into the normalized
`0 0 24 24` optical box via a wrapper `<g transform="...">`.

| Technology | Symbol ID | Upstream Source | License / Trademark Terms | Optical & Technical Treatment |
|---|---|---|---|---|
| MinIO | `brand-minio` | Simple Icons 16.36.0, `icons/minio.svg` | Icon data `CC0-1.0`; MinIO, Inc. trademark | Path unchanged in brand hex `#C72E49` |
| PostgreSQL | `brand-postgresql` | `wiki.postgresql.org`, `PostgreSQL_logo.3colors.svg` | PostgreSQL trademark policy (artwork license not stated in upstream file) | All elements preserved; uniformly scaled into `0 0 24 24` |
| Apache Iceberg | `brand-iceberg` | `github.com/apache/iceberg`, `site/docs/assets/images/Iceberg-logo.svg` | Repository `Apache-2.0`; Apache Software Foundation trademark | 17 brandmark paths preserved; wordmark omitted; uniformly scaled into `0 0 24 24` |
| Apache Polaris | `brand-polaris` | `github.com/apache/polaris`, `site/assets/icons/logo.svg` | Repository `Apache-2.0`; Apache Software Foundation trademark | Brandmark path only; fill mapped to `currentColor` for light/dark ink parity; uniformly scaled into `0 0 24 24` |
| Apache Spark | `brand-spark` | `github.com/apache/spark-website`, `images/spark-logo-rev.svg` | Repository `Apache-2.0`; Apache Software Foundation trademark | Orange star (`#E25A1C`) only; uniformly scaled into `0 0 24 24` |
| Trino | `brand-trino` | `github.com/trinodb/trino.io`, `assets/images/trino-logo/trino-ko_tiny-alt.svg` | Trino Software Foundation trademark (repository has no license file) | All elements preserved; white parts carry a subtle grey hairline stroke (`paint-order="stroke"`) so the mark reads on light paper; uniformly scaled into `0 0 24 24` |
| Apache Arrow | `brand-arrow` | `github.com/apache/arrow-site`, `img/arrow-logo_chevrons_black-txt_transparent-bg.svg` | Repository `Apache-2.0`; Apache Software Foundation trademark | Three chevrons preserved; fill/stroke mapped to `currentColor` for light/dark parity; uniformly scaled into `0 0 24 24` |
| Docker | `brand-docker` | Simple Icons 16.36.0, `icons/docker.svg` | Icon data `CC0-1.0`; Docker, Inc. trademark | Path unchanged in brand hex `#2496ED` |
| Apache Airflow | `brand-airflow` | `github.com/apache/airflow`, `registry/public/airflow_logo_light.svg` | Repository `Apache-2.0`; Apache Software Foundation trademark | Pinwheel only; center hub follows `--wb-brand-af-hub` (`#4a4848` light / `#ffffff` dark), matching upstream light/dark artwork; uniformly scaled into `0 0 24 24` |
| Python | `brand-python` | `python.org`, `static/community_logos/python-logo-generic.svg` | Python Software Foundation trademark policy | Two snakes and official linear gradients preserved (gradient stops inlined in top-level `<defs>` without deprecated `xlink:href`); wordmark and drop shadow omitted; uniformly scaled into `0 0 24 24` |
| TypeScript | `brand-typescript` | Simple Icons 16.36.0, `icons/typescript.svg` | Icon data `CC0-1.0`; Microsoft trademark | Path unchanged in `#3178C6`; backing rectangle (`--wb-logo-ground`) behind knocked-out letters so they remain white on dark surfaces |

## Workbench Interface Icons

The 34 geometric `1.5px`-stroke interface icons in `../../assets/ui-icons-sprite.svg` (`wb-ico-*`) are original
minimal vector glyphs authored directly for the Workbench Design System with zero third-party icon dependencies.
