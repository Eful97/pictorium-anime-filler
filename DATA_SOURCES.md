# Data sources

What each source is used for in this project, what is known about its terms,
and what is not. Terms listed here were NOT independently verified by this
repository: re-check the source's current terms before relying on them or
before any import. Last reviewed: 2026-12-15.

Roles: **content** (rows in the dataset), **id-mapping** (identifiers only),
**evidence** (cross-check/report only, never copied into the dataset), **not
used**.

| Source | Role | Terms (as understood, to re-verify) | Notes |
|---|---|---|---|
| `anime_filler.md` (local range list) | content (261 titles) | Compiled from various online sources, not recorded per title | All titles personally checked by the maintainer. |
| Maintainer-supplied titles, 2026-12-06 | content (39 titles) | Maintainer's own contribution | Coarse (`coarse-all-anime-canon`), some `airing`. |
| Maintainer-supplied titles, 2027-01-02 | content (2 titles) | Maintainer's own contribution | Every episode classified by the maintainer. |
| AniList (title search) | id-mapping | Terms not asserted here | Used to resolve ids; AniList id is not stored. Targeted queries only, no mirroring. |
| Fribb/anime-lists | id-mapping | Terms under review | `id-from-anilist-fribb`. No license asserted on its behalf. |
| MAL / TMDB / AniZip | id-mapping, count checks | Terms not asserted here | About 20 long series carry an `identity` block; TMDB regular-season sums are recorded as flags. |
| FillerLists | evidence; only candidate for a future import | Reported as CC BY-SA 4.0; verify at import time | Covers a small set of long series. Needs explicit status mapping and attribution first. Not imported. |
| AniFillerPedia | evidence only | Reported non-commercial (CC BY-NC-SA): incompatible with merging into CC BY-SA data | Cross-check and links only. Never copy its classifications. |
| Jikan / MyAnimeList | evidence only | Weak basis for a derived database | Filler/recap flags as a signal; no mixed or canon subtypes. |
| Anime Filler List (AFL) and similar sites | consulted | No permission obtained; re-check their terms | No pages or HTML stored (`contamination` flags are `false`). |
| SkipTheFiller | not used | No permission | No page content stored. |
| Pictorium CC BY 4.0 snapshot | not used | CC BY 4.0, separate artifact | Never merged with this dataset. |

Rules: no import without recorded source, revision/retrieval date and license;
nothing is marked `verified` without them (enforced by `validate-db.mjs`).
