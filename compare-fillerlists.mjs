#!/usr/bin/env node
/**
 * compare-fillerlists.mjs — read-only: compare our classifications with the
 * FillerLists dataset (CC BY-SA 4.0, https://fillerlists.com/data) and write a
 * range-by-range report. Never edits titles/. Shows are matched by TMDB id;
 * every source file is pinned in the report as retrieval date + sha256.
 *
 * Usage: node compare-fillerlists.mjs [report.md]
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const INDEX = "https://fillerlists.com/data/shows.json";

/** Our row in FillerLists vocabulary (canon | anime-canon | mixed | filler). */
export function ourType({ status, kind }) {
  if (status === "filler" || status === "mixed") return status;
  return kind === "anime-canon" ? "anime-canon" : "canon";
}

/** Contiguous [start, end, ours, theirs] runs where the two sources disagree. */
export function diffShow(title, theirs) {
  const ours = new Map(title.episodes.map((e) => [e.number, ourType(e)]));
  const out = [];
  for (const { n, type } of [...theirs].sort((a, b) => a.n - b.n)) {
    const mine = ours.get(n) ?? "missing";
    if (type === "unknown" || mine === type) continue;
    const last = out[out.length - 1];
    if (last && last[1] === n - 1 && last[2] === mine && last[3] === type) last[1] = n;
    else out.push([n, n, mine, type]);
  }
  return out;
}

async function get(url) {
  const res = await fetch(url, { headers: { "User-Agent": "pictorium-anime-filler-compare" } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const text = await res.text();
  return { data: JSON.parse(text), sha256: crypto.createHash("sha256").update(text).digest("hex") };
}

async function main() {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const out = process.argv[2] ?? "fillerlists-report.md";
  const byTmdb = new Map(
    JSON.parse(fs.readFileSync(path.join(here, "db.json"), "utf8")).titles.map((t) => [t.tmdbId, t]),
  );
  const date = new Date().toISOString().slice(0, 10);
  const { data: index } = await get(INDEX);
  const lines = [`# FillerLists comparison, ${date}`, "", "Source: FillerLists, CC BY-SA 4.0. Ranges are `episodes: ours -> theirs`.", ""];
  for (const show of index.shows) {
    const title = byTmdb.get(show.ids?.tmdb);
    if (!title) { lines.push(`## ${show.name}`, "", "Not in our database.", ""); continue; }
    const { data, sha256 } = await get(show.json);
    const diff = diffShow(title, data.episodes);
    lines.push(`## ${title.title} (\`${title.slug}\`)`, "",
      `Pin: \`${date}@sha256:${sha256}\`. Episodes: ours ${title.episodes.length}, theirs ${data.episodes.length}.`, "");
    lines.push(...(diff.length ? diff.map(([a, b, x, y]) => `- ${a === b ? a : `${a}-${b}`}: ${x} -> ${y}`) : ["Identical."]), "");
  }
  fs.writeFileSync(out, lines.join("\n"), "utf8");
  console.log(`OK ${out}: ${index.shows.length} shows compared`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
