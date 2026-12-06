#!/usr/bin/env node
/**
 * check-missing.mjs — read-only: list popular anime (AniList, no API key) that
 * have no entry in titles/*.json. Writes nothing to titles.
 *
 * Only franchise roots are reported (no PREQUEL), so later seasons never show
 * up. A root counts as covered if its MAL id, or a directly related
 * sequel's MAL id, is in the DB. Roots with < 24 episodes are skipped
 * (little room for filler); airing roots with unknown length are kept.
 *
 * `missing-ignore.json` ({ "<malId>": "reason" }) silences a title for good.
 *
 * Usage: node check-missing.mjs [report.md] [--top N]   (default top 400)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const MIN_EPISODES = 24;
const PER_PAGE = 50;
const QUERY = `query($page:Int){Page(page:$page,perPage:${PER_PAGE}){media(type:ANIME,format:TV,isAdult:false,sort:POPULARITY_DESC){
  idMal title{romaji english} episodes status popularity
  relations{edges{relationType node{idMal type}}}}}}`;

export function findMissing(media, dbIds, ignore = {}) {
  return media.filter((m) => {
    if (!m.idMal || ignore[m.idMal]) return false;
    const rel = (m.relations?.edges ?? []).filter((e) => e.node?.type === "ANIME");
    if (rel.some((e) => e.relationType === "PREQUEL")) return false;
    if ((m.episodes ?? MIN_EPISODES) < MIN_EPISODES) return false;
    if (dbIds.has(m.idMal)) return false;
    return !rel.some((e) => ["SEQUEL", "SIDE_STORY", "ALTERNATIVE", "SPIN_OFF"].includes(e.relationType) && dbIds.has(e.node.idMal));
  });
}

async function fetchPage(page) {
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    const res = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: QUERY, variables: { page } }),
    });
    if (res.status === 429 || res.status >= 500) {
      await new Promise((r) => setTimeout(r, 5000 * attempt));
      continue;
    }
    if (!res.ok) throw new Error(`AniList HTTP ${res.status}`);
    return (await res.json()).data.Page.media;
  }
  throw new Error("AniList unavailable");
}

async function main() {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const args = process.argv.slice(2);
  const topIdx = args.indexOf("--top");
  const top = topIdx >= 0 ? Number(args.splice(topIdx, 2)[1]) : 400;
  const out = args[0] ?? "missing-report.md";

  const dir = path.join(here, "titles");
  const dbIds = new Set(
    fs.readdirSync(dir).filter((f) => f.endsWith(".json"))
      .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")).malId).filter(Boolean),
  );
  const ignoreFile = path.join(here, "missing-ignore.json");
  const ignore = fs.existsSync(ignoreFile) ? JSON.parse(fs.readFileSync(ignoreFile, "utf8")) : {};

  const media = [];
  for (let page = 1; media.length < top; page += 1) {
    const batch = await fetchPage(page);
    if (!batch.length) break;
    media.push(...batch.map((m, i) => ({ ...m, rank: media.length + i + 1 })));
    await new Promise((r) => setTimeout(r, 1000));
  }

  const missing = findMissing(media.slice(0, top), dbIds, ignore);
  const date = new Date().toISOString().slice(0, 10);
  const lines = ["", `Ultimo controllo copertura: ${date} (top ${top} anime per popolarità su AniList)`, ""];
  if (!missing.length) lines.push("Nessun titolo popolare mancante.");
  else {
    lines.push(`**${missing.length} titoli popolari mancanti dal DB:**`, "");
    lines.push("| # | Titolo | Episodi | MAL |", "|---|---|---|---|");
    for (const m of missing) {
      const name = m.title.english ?? m.title.romaji;
      lines.push(`| ${m.rank} | ${name} | ${m.episodes ?? "in corso"} | [${m.idMal}](https://myanimelist.net/anime/${m.idMal}) |`);
    }
    lines.push("", "Senza filler? Aggiungi il `malId` a `missing-ignore.json`.");
  }
  fs.writeFileSync(out, `${lines.join("\n")}\n`, "utf8");
  console.log(lines.join("\n"));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
