# pictorium-anime-filler

Per-episode **canon / filler / mixed** data for anime, used by
[Pictorium](https://github.com/Eful97/Pictorium) for its filler banner.

<!-- stats:start -->
| | |
|---|---:|
| Anime | 300 |
| Episodes classified | 22,545 |
| Filler | 2,710 (12.0%) |
| Mixed canon/filler | 899 (4.0%) |
| Recap | 1 (0.0%) |
| **Coverage** | **100.0%** |
<!-- stats:end -->

Full list: [SUPPORTED.md](SUPPORTED.md). Best-effort data, not authoritative.

## Usage

`anime-filler-own-map.json` is the snapshot Pictorium reads (refreshed every 24 hours;
`PICTORIUM_FILLER_OWN_URL=off` disables that). Keep it separate from Pictorium's
CC BY 4.0 snapshot and never merge the two.

## Contributing

Edit only `titles/<slug>.json`, then:

```bash
node build-db.mjs && node to-pictorium-snapshot.mjs && node readme-stats.mjs && node manifest.mjs
node build-db.mjs --check && node validate-db.mjs db.json && node --test
```

Details: [schema.md](schema.md), [CONTRIBUTING.md](CONTRIBUTING.md).

## Sources

The data was compiled by consulting various online sources, and every title was
personally checked by the maintainer. See [DATA_SOURCES.md](DATA_SOURCES.md).

Code: **MIT** ([LICENSE-CODE](LICENSE-CODE)). Data and documentation: **CC BY-SA 4.0**
([LICENSE-DATA](LICENSE-DATA)), limited to what the contributors can license: see
[NOTICE](NOTICE) for the exact scope and exclusions (third-party material is
not covered), and
[DATA_SOURCES.md](DATA_SOURCES.md) for sources. When reusing the data you must
credit [pictorium-anime-filler](https://github.com/Eful97/pictorium-anime-filler),
link the license, and state any changes you made.
