// Rigenera il blocco statistiche in README.md da db.json.
// Uso: node readme-stats.mjs [--check]
import { readFileSync, writeFileSync } from "node:fs";

const START = "<!-- stats:start -->";
const END = "<!-- stats:end -->";
const db = JSON.parse(readFileSync("db.json", "utf8"));

const count = { canon: 0, filler: 0, mixed: 0, recap: 0 };
let labeled = 0;
let expected = 0;
for (const t of db.titles) {
  const nums = new Set(t.episodes.map((e) => e.number));
  for (const e of t.episodes) count[e.status]++;
  labeled += Math.min(nums.size, t.totalEpisodes);
  expected += t.totalEpisodes;
}
const total = count.canon + count.filler + count.mixed + count.recap;
const pct = (n, d) => `${((n / d) * 100).toFixed(1)}%`;
const n = (x) => x.toLocaleString("en-US");

const block = `${START}
| | |
|---|---:|
| Anime | ${n(db.titles.length)} |
| Episodes classified | ${n(total)} |
| Filler | ${n(count.filler)} (${pct(count.filler, total)}) |
| Mixed canon/filler | ${n(count.mixed)} (${pct(count.mixed, total)}) |
| Recap | ${n(count.recap)} (${pct(count.recap, total)}) |
| **Coverage** | **${pct(labeled, expected)}** |
${END}`;

const readme = readFileSync("README.md", "utf8");
const re = new RegExp(`${START}[^]*?${END}`);
if (!re.test(readme)) throw new Error("marker stats mancanti in README.md");
const next = readme.replace(re, () => block);
if (process.argv.includes("--check")) {
  if (next !== readme) { console.error("README stats stantie: node readme-stats.mjs"); process.exit(1); }
} else if (next !== readme) writeFileSync("README.md", next);

// SUPPORTED.md: elenco titoli, generato da db.json + snapshot.
const snap = JSON.parse(readFileSync("anime-filler-own-map.json", "utf8"));
const emitted = new Set(snap.records.map((r) => r.t));
const rows = [...db.titles]
  .sort((a, b) => a.title.localeCompare(b.title, "en", { sensitivity: "base" }))
  .map((t) => `| ${t.title} | ${t.totalEpisodes} | ${t.malId ?? "-"} | ${t.tmdbId} | ${emitted.has(t.tmdbId) ? "yes" : "no"} |`);
const out = emitted.size;
const supported = `# Supported anime

${db.titles.length} anime with a TMDB id (and a MAL id where one exists). ${
  out === db.titles.length
    ? "All are emitted in the Pictorium snapshot."
    : `${out} are emitted in the Pictorium snapshot; the remaining ${db.titles.length - out} are excluded because they are quarantined or have numbering anomalies (flagged in the DB).`
}

| Title | Episodes | MAL | TMDB | Snapshot |
|---|---:|---:|---:|:---:|
${rows.join("\n")}
`;
const cur = readFileSync("SUPPORTED.md", "utf8");
if (process.argv.includes("--check")) {
  if (cur !== supported) { console.error("SUPPORTED.md stale: node readme-stats.mjs"); process.exit(1); }
} else if (cur !== supported) writeFileSync("SUPPORTED.md", supported);
