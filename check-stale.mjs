#!/usr/bin/env node
/**
 * check-stale.mjs — read-only: list titles whose TMDB regular-season episode
 * sum is higher than `totalEpisodes` in titles/*.json. Writes nothing to titles.
 *
 * `stale-ignore.json` ({ slug: tmdbSum }) silences a title while its TMDB sum
 * is <= the acknowledged value (e.g. announced but not yet aired episodes).
 *
 * Usage: TMDB_API_KEY=... node check-stale.mjs [report.md]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const key = process.env.TMDB_API_KEY?.trim();
if (!key) {
  console.error("TMDB_API_KEY is required");
  process.exit(2);
}
const ignoreFile = path.join(here, "stale-ignore.json");
const ignore = fs.existsSync(ignoreFile) ? JSON.parse(fs.readFileSync(ignoreFile, "utf8")) : {};

async function fetchSum(id) {
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    const res = await fetch(`https://api.themoviedb.org/3/tv/${id}?api_key=${key}&language=en-US`);
    if (res.status === 429 || res.status >= 500) {
      await new Promise((r) => setTimeout(r, 2000 * attempt));
      continue;
    }
    if (!res.ok) return null;
    const data = await res.json();
    return (data.seasons ?? [])
      .filter((s) => s.season_number > 0)
      .reduce((total, s) => total + (s.episode_count ?? 0), 0);
  }
  return null;
}

const titles = fs
  .readdirSync(path.join(here, "titles"))
  .filter((f) => f.endsWith(".json"))
  .sort()
  .map((f) => JSON.parse(fs.readFileSync(path.join(here, "titles", f), "utf8")))
  .filter((t) => t.tmdbId && (t.tmdbSide ?? "tv") === "tv");

const stale = [];
const failed = [];
let cursor = 0;
async function worker() {
  while (cursor < titles.length) {
    const t = titles[cursor++];
    const sum = await fetchSum(t.tmdbId);
    if (sum === null) failed.push(t.slug);
    else if (sum > t.totalEpisodes && sum > (ignore[t.slug] ?? 0)) stale.push({ t, sum });
  }
}
await Promise.all(Array.from({ length: 6 }, worker));

if (failed.length > titles.length * 0.2) {
  console.error(`TMDB lookup failed for ${failed.length}/${titles.length} titles (bad key or outage); aborting`);
  process.exit(1);
}

stale.sort((a, b) => b.sum - b.t.totalEpisodes - (a.sum - a.t.totalEpisodes));
const date = new Date().toISOString().slice(0, 10);
const lines = [`Ultimo controllo: ${date} (${titles.length} titoli controllati su TMDB)`, ""];
if (stale.length === 0) lines.push("Tutti i titoli sono aggiornati.");
else {
  lines.push(`**${stale.length} titoli da aggiornare** (TMDB ha più episodi del DB):`, "");
  lines.push("| Titolo | DB | TMDB | Mancano |", "|---|---|---|---|");
  for (const { t, sum } of stale) {
    const from = t.totalEpisodes + 1;
    lines.push(`| ${t.title} (\`${t.slug}\`) | ${t.totalEpisodes} | ${sum} | ${from === sum ? from : `${from}–${sum}`} |`);
  }
}
if (failed.length) lines.push("", `Non verificabili su TMDB: ${failed.map((s) => `\`${s}\``).join(", ")}`);
const out = process.argv[2] ?? "stale-report.md";
fs.writeFileSync(out, `${lines.join("\n")}\n`, "utf8");
console.log(lines.join("\n"));
