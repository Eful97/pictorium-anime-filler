import test from "node:test";
import assert from "node:assert/strict";
import { buildManifest, diffDb, regressions, summarize } from "./manifest.mjs";

const ep = (n, status = "canon", kind = "manga-canon") => ({ number: n, status, kind });
const t = (slug, eps, extra = {}) => ({ slug, malId: 1, tmdbId: 2, totalEpisodes: eps.length, source: "s", review: { status: "needs-review" }, episodes: eps, ...extra });
const db = (...titles) => ({ titles });

test("summarize counts titles, episodes, statuses", () => {
  const c = summarize(db(t("a", [ep(1), ep(2, "filler", "filler")])));
  assert.equal(c.titles, 1);
  assert.equal(c.episodes, 2);
  assert.deepEqual(c.byStatus, { canon: 1, filler: 1 });
});

test("diff: added/removed titles", () => {
  const d = diffDb(db(t("a", [ep(1)])), db(t("b", [ep(1)])));
  assert.deepEqual([d.added, d.removed], [["b"], ["a"]]);
});

test("diff: range reclassification and id change", () => {
  const a = db(t("a", [ep(1), ep(2), ep(3)]));
  const b = db(t("a", [ep(1), ep(2, "filler", "filler"), ep(3)], { malId: 9 }));
  const [c] = diffDb(a, b).changed;
  assert.deepEqual(c.malId, [1, 9]);
  assert.deepEqual(c.ranges.removed, [[1, 3, "canon/manga-canon"]]);
  assert.ok(c.ranges.added.some((r) => r[0] === 2 && r[2] === "filler/filler"));
});

test("diff: identical dbs produce no changes", () => {
  const a = db(t("a", [ep(1)]));
  assert.deepEqual(diffDb(a, a).changed, []);
});

test("regressions flag drops over threshold", () => {
  const big = db(...Array.from({ length: 10 }, (_, i) => t(`s${i}`, [ep(1)])));
  const small = db(...Array.from({ length: 8 }, (_, i) => t(`s${i}`, [ep(1)])));
  assert.equal(regressions(diffDb(big, small)).length, 2);
  assert.equal(regressions(diffDb(big, big)).length, 0);
});

test("manifest hashes match content", () => {
  const buf = Buffer.from(JSON.stringify(db(t("a", [ep(1)]))));
  const m = buildManifest({ "db.json": buf });
  assert.equal(m.artifacts["db.json"].bytes, buf.length);
  assert.equal(m.counts.episodes, 1);
});

test("diff: knownThrough added changes snapshot state to partial", () => {
  const base = t("a", Array.from({ length: 3 }, (_, i) => ep(i + 1)), { totalEpisodes: 5, tmdbSide: "tv" });
  const [c] = diffDb(db(base), db({ ...base, knownThrough: 3 })).changed;
  assert.deepEqual(c.knownThrough, [null, 3]);
  assert.deepEqual(c.snapshot, ["none", "partial"]);
});

test("diff: license change is reported", () => {
  const a = t("a", [ep(1)], { provenance: { plannedSource: "x" } });
  const b = t("a", [ep(1)], { provenance: { plannedSource: "x", license: "CC-BY-SA-4.0" } });
  const [c] = diffDb(db(a), db(b)).changed;
  assert.deepEqual(c["provenance.license"], [null, "CC-BY-SA-4.0"]);
});

test("diff: title leaving the snapshot is listed", () => {
  const a = t("a", [ep(1)], { totalEpisodes: 1 });
  const b = t("a", [ep(1)], { totalEpisodes: 2 });
  assert.deepEqual(diffDb(db(a), db(b)).changed[0].snapshot, ["complete", "none"]);
});

test("CLI: --max-drop without a valid number is rejected", async () => {
  const { spawnSync } = await import("node:child_process");
  const r = spawnSync(process.execPath, ["manifest.mjs", "--diff", "db.json", "db.json", "--max-drop"], { encoding: "utf8" });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /INVALID --max-drop/);
});

test("CLI: --fail-on-removed flags a removed title even under the drop threshold", async () => {
  const { spawnSync } = await import("node:child_process");
  const fs = await import("node:fs");
  const os = await import("node:os");
  const path = await import("node:path");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mf-"));
  const real = JSON.parse(fs.readFileSync("db.json", "utf8"));
  const a = path.join(dir, "a.json"), b = path.join(dir, "b.json");
  fs.writeFileSync(a, JSON.stringify(real));
  fs.writeFileSync(b, JSON.stringify({ ...real, titles: real.titles.slice(1) }));
  const run = (...x) => spawnSync(process.execPath, ["manifest.mjs", "--diff", a, b, ...x], { encoding: "utf8" });
  assert.equal(run("--max-drop", "5").status, 0);
  const r = run("--max-drop", "5", "--fail-on-removed");
  assert.equal(r.status, 1);
  assert.match(r.stderr, /titles removed/);
});

test("regressions: mass reclassification and snapshot loss are flagged", async () => {
  const { regressions } = await import("./manifest.mjs");
  const counts = { titles: 1, episodes: 100 };
  const d = { counts: { before: counts, after: counts }, reclassified: 3, changed: [{ slug: "a", snapshot: ["complete", "none"] }] };
  const out = regressions(d);
  assert.match(out.join(";"), /3 episodes reclassified/);
  assert.match(out.join(";"), /dropped from the snapshot: a/);
});
