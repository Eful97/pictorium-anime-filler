#!/usr/bin/env node
/**
 * manifest.mjs — deterministic manifest of generated artifacts + db diff report.
 *
 *   node manifest.mjs                 write manifest.json
 *   node manifest.mjs --check         fail when manifest.json is stale
 *   node manifest.mjs --diff A.json B.json [--max-drop 5] [--max-reclass 2] [--fail-on-removed]
 *                                     report differences between two db.json
 *                                     files; exit 1 if titles or episodes drop
 *                                     by more than --max-drop percent (default 5)
 *
 * No timestamps: output depends only on file contents.
 */
import fs from "node:fs";
import crypto from "node:crypto";
import { convertTitle } from "./to-pictorium-snapshot.mjs";

const ARTIFACTS = ["db.json", "anime-filler-own-map.json"];
const bump = (o, k) => { o[k] = (o[k] ?? 0) + 1; };

export function summarize(db) {
  const c = { titles: db.titles.length, episodes: 0, byStatus: {}, byKind: {}, byReviewState: {}, bySource: {}, byPlannedSource: {}, byLicense: {}, airingTitles: 0, airingEpisodes: 0, coarseTitles: 0, coarseEpisodes: 0 };
  for (const t of db.titles) {
    bump(c.byReviewState, t.review?.status ?? "none");
    bump(c.bySource, t.source ?? "none");
    bump(c.byPlannedSource, t.provenance?.plannedSource ?? "none");
    bump(c.byLicense, t.provenance?.license ?? "none");
    for (const [flag, key] of [["airing", "airing"], ["coarse-all-anime-canon", "coarse"]]) {
      if (t.review?.flags?.includes(flag)) {
        c[`${key}Titles`]++;
        c[`${key}Episodes`] += t.episodes.length;
      }
    }
    for (const e of t.episodes) {
      c.episodes++;
      bump(c.byStatus, e.status);
      bump(c.byKind, e.kind ?? "none");
    }
  }
  return c;
}

export function buildManifest(files) {
  const artifacts = {};
  for (const [name, buf] of Object.entries(files)) {
    artifacts[name] = { bytes: buf.length, sha256: crypto.createHash("sha256").update(buf).digest("hex") };
  }
  const db = JSON.parse(files["db.json"].toString("utf8"));
  const counts = summarize(db);
  const snapshot = files["anime-filler-own-map.json"];
  if (snapshot) {
    const { records, skipped, partial } = JSON.parse(snapshot.toString("utf8")).meta.counts;
    counts.snapshot = { records, skipped, partial };
  }
  return { schemaVersion: 1, counts, artifacts };
}

// Contiguous [start, end, "status/kind"] runs of one title's episodes.
function runs(t) {
  const out = [];
  for (const e of [...t.episodes].sort((a, b) => a.number - b.number)) {
    const s = `${e.status}/${e.kind ?? "-"}`;
    const last = out[out.length - 1];
    if (last && last[2] === s && last[1] === e.number - 1) last[1] = e.number;
    else out.push([e.number, e.number, s]);
  }
  return out;
}

// Snapshot membership of a title: "none" (skipped), "complete" or "partial".
function snapshotState(t) {
  const { record } = convertTitle(t);
  return record ? (record.partial ? "partial" : "complete") : "none";
}

export function diffDb(a, b) {
  const key = (t) => t.slug;
  const A = new Map(a.titles.map((t) => [key(t), t]));
  const B = new Map(b.titles.map((t) => [key(t), t]));
  const r = { added: [], removed: [], changed: [], reclassified: 0, counts: { before: summarize(a), after: summarize(b) } };
  for (const k of B.keys()) if (!A.has(k)) r.added.push(k);
  for (const k of A.keys()) if (!B.has(k)) r.removed.push(k);
  for (const [k, x] of A) {
    const y = B.get(k);
    if (!y) continue;
    const ch = {};
    for (const f of ["malId", "tmdbId", "totalEpisodes", "knownThrough", "publishThrough", "sourceRevision"]) {
      if ((x[f] ?? null) !== (y[f] ?? null)) ch[f] = [x[f] ?? null, y[f] ?? null];
    }
    for (const f of ["plannedSource", "license"]) {
      if ((x.provenance?.[f] ?? null) !== (y.provenance?.[f] ?? null)) {
        ch[`provenance.${f}`] = [x.provenance?.[f] ?? null, y.provenance?.[f] ?? null];
      }
    }
    const sx0 = snapshotState(x), sy0 = snapshotState(y);
    if (sx0 !== sy0) ch.snapshot = [sx0, sy0];
    if ((x.review?.status ?? null) !== (y.review?.status ?? null)) ch.reviewState = [x.review?.status, y.review?.status];
    if (x.source !== y.source) ch.source = [x.source, y.source];
    const rx = runs(x), ry = runs(y);
    const old = new Map(x.episodes.map((e) => [e.number, `${e.status}/${e.kind}`]));
    r.reclassified += y.episodes.filter((e) => old.has(e.number) && old.get(e.number) !== `${e.status}/${e.kind}`).length;
    const sx = new Set(rx.map(String)), sy = new Set(ry.map(String));
    const gone = rx.filter((v) => !sy.has(String(v))), came = ry.filter((v) => !sx.has(String(v)));
    if (gone.length || came.length) ch.ranges = { removed: gone, added: came };
    if (Object.keys(ch).length) r.changed.push({ slug: k, ...ch });
  }
  return r;
}

export function regressions(d, maxDropPct = 5, maxReclassPct = 2) {
  const { before, after } = d.counts;
  const out = [];
  for (const f of ["titles", "episodes"]) {
    const drop = before[f] ? ((before[f] - after[f]) / before[f]) * 100 : 0;
    if (drop > maxDropPct) out.push(`${f} dropped ${drop.toFixed(1)}% (${before[f]} -> ${after[f]})`);
  }
  const reclass = before.episodes ? (d.reclassified / before.episodes) * 100 : 0;
  if (reclass > maxReclassPct) out.push(`${d.reclassified} episodes reclassified (${reclass.toFixed(1)}%)`);
  // Quarantine is an explicit decision, not an accidental loss.
  const lost = d.changed.filter((c) => c.snapshot?.[1] === "none" && c.reviewState?.[1] !== "quarantined").map((c) => c.slug);
  if (lost.length) out.push(`titles dropped from the snapshot: ${lost.join(", ")}`);
  return out;
}

function formatDiff(d) {
  const L = [];
  const { before, after } = d.counts;
  L.push(`titles ${before.titles} -> ${after.titles}, episodes ${before.episodes} -> ${after.episodes}`);
  for (const s of new Set([...Object.keys(before.byStatus), ...Object.keys(after.byStatus)])) {
    const x = before.byStatus[s] ?? 0, y = after.byStatus[s] ?? 0;
    if (x !== y) L.push(`  status ${s}: ${x} -> ${y}`);
  }
  if (d.added.length) L.push(`added: ${d.added.join(", ")}`);
  if (d.removed.length) L.push(`removed: ${d.removed.join(", ")}`);
  for (const c of d.changed) L.push(`changed ${c.slug}: ${JSON.stringify({ ...c, slug: undefined })}`);
  return L.join("\n");
}

function main(argv) {
  const i = argv.indexOf("--diff");
  if (i >= 0) {
    const [pa, pb] = [argv[i + 1], argv[i + 2]];
    const mi = argv.indexOf("--max-drop");
    const maxDrop = mi >= 0 ? Number(argv[mi + 1]) : 5;
    if (!Number.isFinite(maxDrop) || maxDrop < 0 || (mi >= 0 && argv[mi + 1] === undefined)) {
      console.error("INVALID --max-drop: expected a non-negative number");
      process.exitCode = 2;
      return;
    }
    const ri = argv.indexOf("--max-reclass");
    const maxReclass = ri >= 0 ? Number(argv[ri + 1]) : 2;
    if (!Number.isFinite(maxReclass) || maxReclass < 0) {
      console.error("INVALID --max-reclass: expected a non-negative number");
      process.exitCode = 2;
      return;
    }
    const d = diffDb(JSON.parse(fs.readFileSync(pa, "utf8")), JSON.parse(fs.readFileSync(pb, "utf8")));
    console.log(formatDiff(d));
    const bad = regressions(d, maxDrop, maxReclass);
    if (argv.includes("--fail-on-removed") && d.removed.length) {
      bad.push(`titles removed: ${d.removed.join(", ")}`);
    }
    if (bad.length) { console.error(`REGRESSION: ${bad.join("; ")}`); process.exitCode = 1; }
    return;
  }
  const files = Object.fromEntries(ARTIFACTS.map((n) => [n, fs.readFileSync(n)]));
  const out = `${JSON.stringify(buildManifest(files), null, 2)}\n`;
  if (argv.includes("--check")) {
    const cur = fs.existsSync("manifest.json") ? fs.readFileSync("manifest.json", "utf8") : "";
    if (cur !== out) { console.error("STALE manifest.json: run node manifest.mjs"); process.exitCode = 1; }
    else console.log("OK manifest.json is up to date");
    return;
  }
  fs.writeFileSync("manifest.json", out, "utf8");
  console.log("OK manifest.json");
}

import path from "node:path";
import { fileURLToPath } from "node:url";
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) main(process.argv);
