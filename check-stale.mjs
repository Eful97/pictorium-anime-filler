#!/usr/bin/env node
/**
 * check-stale.mjs — read-only: compare each title's `totalEpisodes` with TMDB
 * regular seasons, in both directions, and classify the differences. Writes
 * nothing to titles.
 *
 * `stale-ignore.json` silences a difference. Value per slug: a TMDB episode sum,
 * or `{ "tmdb": sum, "aired": n, "reason": "...", "until": "YYYY-MM-DD" }`. It
 * applies while neither the TMDB sum nor the aired count (if set) has grown and
 * `until` (if set) has not passed.
 *
 * Known differences (unchanged since the previous report, or on a quarantined
 * title) are listed in a collapsed section; aired episodes to classify never are.
 *
 * Usage: TMDB_API_KEY=... node check-stale.mjs [report.md] [previous-report.md]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Above this many aired-but-missing episodes it is a numbering/scope difference.
const MAX_INCREMENT = 26;
export const CLASSES = {
  new: "Nuovi episodi usciti (da classificare)",
  ahead: "Il DB ha più episodi di TMDB (controllare la numerazione)",
  structural: "Differenza grande: numerazione o franchise diversi",
  upcoming: "Solo annunciati, non ancora usciti",
  unknown: "TMDB ha più episodi, ma non dice quali sono usciti",
};

/** Sum of regular-season episodes, and how many of them have aired. */
export function tmdbCounts(show) {
  const seasons = (show.seasons ?? []).filter((s) => s.season_number > 0);
  const sum = seasons.reduce((n, s) => n + (s.episode_count ?? 0), 0);
  const last = show.last_episode_to_air;
  if (!(last?.season_number > 0)) return { sum, aired: null };
  let unaired = 0;
  for (const s of seasons) {
    if (s.season_number > last.season_number) unaired += s.episode_count ?? 0;
    // Some shows number episodes absolutely: then the season rest is unknown.
    else if (s.season_number === last.season_number && last.episode_number <= s.episode_count) {
      unaired += s.episode_count - last.episode_number;
    }
  }
  return { sum, aired: sum - unaired };
}

/** Class key of a difference, or null when the title matches. */
export function classify(total, { sum, aired }) {
  if (sum < total) return "ahead";
  if (sum === total) return null;
  if (aired === null) return "unknown";
  if (aired <= total) return "upcoming";
  return aired - total > MAX_INCREMENT ? "structural" : "new";
}

export function isIgnored(entry, { sum, aired }, today) {
  if (entry === undefined) return false;
  const { tmdb, until, aired: seen } = typeof entry === "number" ? { tmdb: entry } : entry;
  return sum <= tmdb && (seen === undefined || !(aired > seen)) && (!until || today <= until);
}

/** Markdown report; a hidden state comment lets the next run show what changed. */
export function buildReport(rows, { date, checked, failed = [], previous = "" }) {
  const before = JSON.parse(previous.match(/<!-- state:(.*?) -->/)?.[1] ?? "null");
  const state = Object.fromEntries(rows.map((r) => [r.slug, { sum: r.sum, aired: r.aired, total: r.total }]));
  // Older reports stored only the sum, or no DB total.
  const changed = (old, r) =>
    typeof old === "number"
      ? old !== r.sum
      : old.sum !== r.sum || old.aired !== r.aired || (old.total !== undefined && old.total !== r.total);
  const mark = (r) => (!before ? "" : before[r.slug] === undefined ? "nuovo" : changed(before[r.slug], r) ? "cambiato" : "");
  const isKnown = (r) => r.quarantined || (before && !["new", "unknown"].includes(r.kind) && !mark(r));
  // A title TMDB could not answer for keeps its old state.
  for (const slug of failed) if (before?.[slug] !== undefined) state[slug] = before[slug];
  const lines = [`Ultimo controllo: ${date} (${checked} titoli controllati su TMDB)`, ""];
  if (!rows.length) lines.push("Tutti i titoli sono aggiornati.");
  const pushTables = (list) => {
    for (const [key, heading] of Object.entries(CLASSES)) {
      const group = list.filter((r) => r.kind === key);
      if (!group.length) continue;
      lines.push("", `### ${heading} (${group.length})`, "", "| Titolo | DB | TMDB | Usciti | |", "|---|---|---|---|---|");
      for (const r of group) {
        lines.push(`| ${r.title} (\`${r.slug}\`) | ${r.total} | ${r.sum} | ${r.aired ?? "?"} | ${mark(r)} |`);
      }
    }
  };
  const known = rows.filter(isKnown);
  if (rows.length && known.length === rows.length) lines.push("Nessuna novità da controllare.");
  pushTables(rows.filter((r) => !isKnown(r)));
  if (known.length) {
    lines.push("", `<details><summary>Differenze già note o in quarantena (${known.length})</summary>`);
    pushTables(known);
    lines.push("", "</details>");
  }
  const resolved = Object.keys(before ?? {}).filter((slug) => !(slug in state));
  if (resolved.length) lines.push("", `Risolti dall'ultimo controllo: ${resolved.map((s) => `\`${s}\``).join(", ")}`);
  if (failed.length) lines.push("", `Non verificabili su TMDB: ${failed.map((s) => `\`${s}\``).join(", ")}`);
  lines.push("", `<!-- state:${JSON.stringify(state)} -->`);
  return `${lines.join("\n")}\n`;
}

async function fetchShow(id, key) {
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    const res = await fetch(`https://api.themoviedb.org/3/tv/${id}?api_key=${key}&language=en-US`);
    if (res.status === 429 || res.status >= 500) {
      await new Promise((r) => setTimeout(r, 2000 * attempt));
      continue;
    }
    return res.ok ? res.json() : null;
  }
  return null;
}

async function main() {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const key = process.env.TMDB_API_KEY?.trim();
  if (!key) {
    console.error("TMDB_API_KEY is required");
    process.exit(2);
  }
  const [out = "stale-report.md", previousFile] = process.argv.slice(2);
  const previous = previousFile && fs.existsSync(previousFile) ? fs.readFileSync(previousFile, "utf8") : "";
  const ignoreFile = path.join(here, "stale-ignore.json");
  const ignore = fs.existsSync(ignoreFile) ? JSON.parse(fs.readFileSync(ignoreFile, "utf8")) : {};
  const titles = fs
    .readdirSync(path.join(here, "titles"))
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => JSON.parse(fs.readFileSync(path.join(here, "titles", f), "utf8")))
    .filter((t) => t.tmdbId && (t.tmdbSide ?? "tv") === "tv");

  const date = new Date().toISOString().slice(0, 10);
  const rows = [];
  const failed = [];
  let cursor = 0;
  async function worker() {
    while (cursor < titles.length) {
      const t = titles[cursor++];
      const show = await fetchShow(t.tmdbId, key);
      if (!show) { failed.push(t.slug); continue; }
      const counts = tmdbCounts(show);
      const kind = classify(t.totalEpisodes, counts);
      if (kind && !isIgnored(ignore[t.slug], counts, date)) {
        rows.push({ slug: t.slug, title: t.title, total: t.totalEpisodes, kind, quarantined: t.review?.status === "quarantined", ...counts });
      }
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));

  if (failed.length > titles.length * 0.2) {
    console.error(`TMDB lookup failed for ${failed.length}/${titles.length} titles (bad key or outage); aborting`);
    process.exit(1);
  }
  rows.sort((a, b) => Math.abs(b.sum - b.total) - Math.abs(a.sum - a.total) || a.slug.localeCompare(b.slug));
  const report = buildReport(rows, { date, checked: titles.length, failed: failed.sort(), previous });
  fs.writeFileSync(out, report, "utf8");
  console.log(report);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
