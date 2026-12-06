// Rigenera il blocco statistiche in README.md da db.json.
// Uso: node readme-stats.mjs [--check]
import { readFileSync, writeFileSync } from "node:fs";

const START = "<!-- stats:start -->";
const END = "<!-- stats:end -->";
const db = JSON.parse(readFileSync("db.json", "utf8"));
const snap = JSON.parse(readFileSync("anime-filler-own-map.json", "utf8"));

const count = { canon: 0, filler: 0, mixed: 0 };
let labeled = 0;
let expected = 0;
let complete = 0;
for (const t of db.titles) {
  const nums = new Set(t.episodes.map((e) => e.number));
  for (const e of t.episodes) count[e.status]++;
  labeled += Math.min(nums.size, t.totalEpisodes);
  expected += t.totalEpisodes;
  if (nums.size >= t.totalEpisodes) complete++;
}
const total = count.canon + count.filler + count.mixed;
const pct = (n, d) => `${((n / d) * 100).toFixed(1)}%`;
const n = (x) => x.toLocaleString("en-US");

const block = `${START}
| | |
|---|---:|
| Anime | ${n(db.titles.length)} |
| Anime nello snapshot Pictorium | ${n(snap.records.length)} |
| Episodi classificati | ${n(total)} |
| Filler | ${n(count.filler)} (${pct(count.filler, total)}) |
| Mixed canon/filler | ${n(count.mixed)} (${pct(count.mixed, total)}) |
| Canon | ${n(count.canon)} (${pct(count.canon, total)}) |
| Copertura episodi | ${n(labeled)} / ${n(expected)} (${pct(labeled, expected)}) |
| Anime con copertura completa | ${n(complete)} / ${n(db.titles.length)} |
${END}`;

const readme = readFileSync("README.md", "utf8");
const re = new RegExp(`${START}[^]*?${END}`);
if (!re.test(readme)) throw new Error("marker stats mancanti in README.md");
const next = readme.replace(re, () => block);
if (process.argv.includes("--check")) {
  if (next !== readme) { console.error("README stats stantie: node readme-stats.mjs"); process.exit(1); }
} else if (next !== readme) writeFileSync("README.md", next);
