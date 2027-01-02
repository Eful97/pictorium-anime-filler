# Attribution and license boundary

This repository is a separate, standalone own-filler database. It is **not** a copy
of the existing Pictorium filler snapshot and must not be merged into it.

## Own data

The repository contributors license, under **CC BY-SA 4.0** (`LICENSE-DATA`),
only what they hold rights in: the original selection, arrangement, schema,
documentation and classifications they can license. Code is MIT
(`LICENSE-CODE`). The exact perimeter, including what is NOT covered, is in
`NOTICE`; sources and their roles are in `DATA_SOURCES.md`. The data is
best-effort and every row is still `needs-review`.

## Sources consulted

The data was compiled by consulting various online sources, including sites
such as Anime Filler List (AFL); every title was personally checked by the
maintainer. The sources consulted were not recorded per title.

No AFL HTML or SkipTheFiller page content is stored in this repository (the
`aflHtml` and `skipthefillerPages` contamination flags in `db.json` are
`false`). Those flags cover copied pages only; they do not mean that no site was
consulted.

## Third-party material

No Fandom text, Crucible export rows or upstream episode mappings are included.
Per-source status and terms are in `DATA_SOURCES.md`. If rows are ever imported,
record source, revision, retrieval date and license first; do not publish with
unresolved provenance.

### MAL / TMDB identifiers

- Resolved with AniList title search and
  [`Fribb/anime-lists`](https://github.com/Fribb/anime-lists)
  (`anime-list-full.json`), then filtered by season and media type.
- Identifiers are factual references, not creative content. Fribb's own upstream
  terms are still under review (see Pictorium's anime id-mapping notes); no
  license is asserted on Fribb's behalf.
- No id is verified against MAL or TMDB yet: titles keep
  `ids-unverified-upstream`, and TMDB regular-season sums are recorded as
  `tmdb-sum-match` / `tmdb-sum-mismatch` flags.

## License boundary vs the existing Pictorium snapshot

| Artifact | License | Relationship |
|---|---|---|
| This own filler DB (`pictorium-anime-filler`) | CC BY-SA 4.0 | Separate artifact |
| Existing Pictorium anime filler snapshot | CC BY 4.0 (separate) | Never merged into this DB |

Rules:

1. Do not merge both datasets into one file and present it under a single
   license.
2. Keep this repository's notices (`NOTICE`, `LICENSE-DATA`) with the own DB.
3. Keep the existing snapshot's CC BY 4.0 notices with that snapshot.
4. Downstream consumers that combine the two must preserve both sets of notices
   and comply with both licenses.
5. Third-party material keeps its own attribution and license; it is not
   relicensed by this repository.

## Reporting attribution or licensing problems

Open an issue in https://github.com/Eful97/pictorium-anime-filler/issues with the title, field, and
source at fault. Do not publish disputed material until the maintainer resolves
the attribution or removes the row.

## Provenance status

All titles were personally checked by the maintainer (statement of
2026-12-16). See "Sources consulted" above.

| Group | Titles | Notes |
|---|---:|---|
| Imported via local `anime_filler.md` | 261 | `provenance.plannedSource` = `various-online-sources-maintainer-checked`: compiled from various online sources (not recorded per title) and personally checked by the maintainer. |
| Supplied by the maintainer on 2026-12-06 | 39 | `provenance.plannedSource` = `user-supplied-2026-12-06`. |
| Supplied by the maintainer on 2027-01-02 | 2 | `provenance.plannedSource` = `user-supplied-2027-01-02`. |
| Imported from [animecannonhunter-hash/anime-filler-list-data](https://github.com/animecannonhunter-hash/anime-filler-list-data) | 2 | D.Gray-man and D.Gray-man Hallow, CC BY 4.0, revision `a7b28ff590b70652843125b77b9a80f334d2c3ca`. Changes: the single 116-episode source row is split into the two TMDB series (103 + 13, renumbered from 1). |
| MAL/TMDB identifiers | 304 | Resolved via AniList title search and Fribb/anime-lists; no identifier is verified upstream (`ids-unverified-upstream`). |

All rows stay `needs-review` until `source`, `sourceRevision` and
`provenance.license` are recorded (enforced by `validate-db.mjs`).
