# Attribution and license boundary

This repository is a separate, standalone own-filler database. It is **not** a copy
of the existing Pictorium filler snapshot and must not be merged into it.

## Own data

The compilation and the episode status classifications in this repository are
released by the repository owner under **CC BY-SA 4.0** (see `LICENSE` and
`NOTICE`). This statement does not cover third-party material, which remains
under its own terms below. The data is best-effort and still carries
`needs-review` rows; see the public-release checklist in `README.md`.

## No AFL / SkipTheFiller content claimed

**No rows in this repository are claimed to originate from Anime Filler List
(AFL) or SkipTheFiller.** The contamination flags in `db.json` are `false` for
`aflHtml` and `skipthefillerPages`, and no AFL HTML or SkipTheFiller page content
is stored here.

If a future contribution ever imports such material, it must be explicitly
recorded, attributed, and reviewed — and this statement must be revised. The
filler DB is not a scrape of those sites.

## Attribution placeholders

The current `db.json` (exact counts: `manifest.json` and `README.md`) is mostly
expanded from the local `anime_filler.md` range list. Titles, slugs, declared totals, and diagnostic
flags derive from the same local audit inputs. The origin, revision and license
of `anime_filler.md` are still unpinned (see below), so the rows remain
`needs-review`. No Fandom article text, Crucible export rows, or upstream episode
mappings are included.

When rows are imported, replace each placeholder with concrete facts. Do not
publish with unresolved placeholders.

### Fandom

- Status: **placeholder — no Fandom text included yet**
- Article title:
- Article URL:
- Revision ID / permalink:
- Retrieved at (UTC):
- Author attribution (page history / contributors):
- License declared by the page (verify at import time):
- Material used (episode list, ranges, titles):

Fandom wikis commonly license text under a Creative Commons
Attribution-ShareAlike license, but the exact license and attribution
requirements must be verified per page before import. Record the verification
date here.

### Crucible

- Status: **placeholder — no Crucible rows included yet**
- Dataset / product name:
- URL or local export identifier:
- Version / revision / export date:
- Retrieved at (UTC):
- License or permission basis:
- Material used:

The audited `out_json` input may be derived from Crucible or another curated
export. Treat it as an input to verify, not as a license grant. Record the exact
provenance before importing rows.

### `anime_filler.md` range list

- Status: **rows imported; origin, revision and license still unpinned**
- Local input: `anime_filler.md` (human-readable range list)
- Original source / compiler:
- URL or export identifier:
- Retrieved at (UTC):
- License or permission basis:
- Material used (Manga Canon / Anime Canon / Mixed / Filler ranges, Totale):

The md file is the preferred range source for future imports because it preserves
the anime-canon split that `out_json` collapses. Its own provenance and license
still need to be pinned before this data is published as authoritative.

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
2. Keep this repository's CC BY-SA 4.0 notices with the own DB.
3. Keep the existing snapshot's CC BY 4.0 notices with that snapshot.
4. Downstream consumers that combine the two must preserve both sets of notices
   and comply with both licenses.
5. Third-party material keeps its own attribution and license; it is not
   relicensed by this repository.

## Reporting attribution or licensing problems

Open an issue in this repository (once it exists) with the title, field, and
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
