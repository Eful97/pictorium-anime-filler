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
