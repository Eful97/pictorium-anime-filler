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

## No AFL / SkipTheFiller content claimed

**No rows in this repository are claimed to originate from Anime Filler List
(AFL) or SkipTheFiller.** The contamination flags in `db.json` are `false` for
`aflHtml` and `skipthefillerPages`, and no AFL HTML or SkipTheFiller page content
is stored here.

If a future contribution ever imports such material, it must be explicitly
recorded, attributed, and reviewed — and this statement must be revised. The
filler DB is not a scrape of those sites.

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

## Provenance status (factual summary)

| Group | Titles | What is known | What is NOT known |
|---|---:|---|---|
| Imported from local `anime_filler.md` | 261 | Rows come from that file (`provenance.plannedSource` is still the placeholder `direct-viewing-or-fandom-dump-TBD`). | Original compiler, URL, revision, license. |
| Supplied by the maintainer on 2026-12-06 | 39 | `provenance.plannedSource` = `user-supplied-2026-12-06`; flags `episodes-user-supplied`, `coarse-all-anime-canon`, `airing`. | Whether the maintainer derived them from a third-party source. |
| MAL/TMDB identifiers | 300 | Resolved via AniList title search and Fribb/anime-lists (flag `id-from-anilist-fribb`); about 20 long series also carry an `identity` block from a MAL/AniZip/TMDB check. | No identifier is verified upstream beyond that check (`ids-unverified-upstream`). |

All rows stay `needs-review`. The validator refuses `verified` unless `source`,
`sourceRevision` and `provenance.license` are all set, so nothing can be
presented as redistributable without a recorded basis. Until the origin of
`anime_filler.md` is established, the CC BY-SA 4.0 statement above applies only
to what the repository owner can license, and the `anime_filler.md`-derived rows
are not certified as freely relicensable. Maintainer decision pending: verify
independently, replace progressively, quarantine, or remove.
