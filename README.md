# pictorium-anime-filler

Dati **canon / filler / mixed** per episodio, usati da
[Pictorium](https://github.com/Eful97/Pictorium) per il banner filler.

<!-- stats:start -->
| | |
|---|---:|
| Anime | 261 |
| Episodi classificati | 17,831 |
| Filler | 2,655 (14.9%) |
| Mixed canon/filler | 889 (5.0%) |
| **Copertura** | **100.0%** |
<!-- stats:end -->

Elenco completo: [SUPPORTED.md](SUPPORTED.md). Dati best-effort, non autorevoli.

## Uso

`anime-filler-own-map.json` è lo snapshot letto da Pictorium (aggiornato ogni 24 ore;
`PICTORIUM_FILLER_OWN_URL=off` lo disabilita). Tienilo separato dallo snapshot CC BY 4.0
di Pictorium, senza unirli.

## Contribuire

Modifica solo `titles/<slug>.json`, poi:

```bash
node build-db.mjs && node to-pictorium-snapshot.mjs && node readme-stats.mjs
node build-db.mjs --check && node validate-db.mjs db.json && node --test
```

Dettagli: [schema.md](schema.md), [CONTRIBUTING.md](CONTRIBUTING.md).

## Licenza

**CC BY-SA 4.0** ([LICENSE](LICENSE), [NOTICE](NOTICE)). Riutilizzabile citando la fonte:
[pictorium-anime-filler](https://github.com/Eful97/pictorium-anime-filler), indicando le modifiche.
