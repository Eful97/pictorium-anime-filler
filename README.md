# pictorium-anime-filler

Episode-level **canon / filler / mixed** data for anime, used by
[Pictorium](https://github.com/Eful97/Pictorium) for the filler banner.

Supported anime: see [SUPPORTED.md](SUPPORTED.md). Every title is `needs-review`:
best-effort data, not authoritative.

## Statistiche

<!-- stats:start -->
| | |
|---|---:|
| Anime | 261 |
| Anime nello snapshot Pictorium | 261 |
| Episodi classificati | 17,831 |
| Filler | 2,655 (14.9%) |
| Mixed canon/filler | 889 (5.0%) |
| Canon | 14,287 (80.1%) |
| Copertura episodi | 17,831 / 17,831 (100.0%) |
| Anime con copertura completa | 261 / 261 |
<!-- stats:end -->

Generate da `db.json` con `node readme-stats.mjs`.

## Use

`anime-filler-own-map.json` is the generated snapshot Pictorium reads. Keep it
as a **separate file** next to Pictorium's CC BY 4.0 snapshot and never merge
the two. Pictorium refreshes it every 24 hours from the public raw URL
(`PICTORIUM_FILLER_OWN_URL=off` disables that).

## Edit

Edit `titles/<slug>.json` only, then regenerate and validate:

```bash
node build-db.mjs                # db.json
node to-pictorium-snapshot.mjs   # anime-filler-own-map.json
node readme-stats.mjs            # statistiche README
node build-db.mjs --check && node validate-db.mjs db.json && node --test
```

`db.json` and the snapshot are generated: never edit them by hand.
Details: [schema.md](schema.md), [CONTRIBUTING.md](CONTRIBUTING.md).

## License

**CC BY-SA 4.0** (see `LICENSE`, `NOTICE`). You may reuse it, but you must credit
the source:

> Data from **pictorium-anime-filler** —
> https://github.com/Eful97/pictorium-anime-filler — CC BY-SA 4.0.
> Changes: <what you changed>.

Il database si può riutilizzare, ma **devi indicare da dove proviene**.
