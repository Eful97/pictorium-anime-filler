import test from "node:test";
import assert from "node:assert/strict";
import { buildReport, classify, isIgnored, tmdbCounts } from "./check-stale.mjs";

const show = (last) => ({ seasons: [{ season_number: 0, episode_count: 9 }, { season_number: 1, episode_count: 12 }, { season_number: 2, episode_count: 12 }], last_episode_to_air: last });

test("aired count excludes unaired episodes and specials", () => {
  assert.deepEqual(tmdbCounts(show({ season_number: 2, episode_number: 3 })), { sum: 24, aired: 15 });
  assert.deepEqual(tmdbCounts(show({ season_number: 1, episode_number: 12 })), { sum: 24, aired: 12 });
});
test("differences are classified in both directions", () => {
  assert.equal(classify(24, { sum: 24, aired: 24 }), null);
  assert.equal(classify(30, { sum: 24, aired: 24 }), "ahead");
  assert.equal(classify(12, { sum: 24, aired: 12 }), "upcoming");
  assert.equal(classify(12, { sum: 24, aired: 15 }), "new");
  assert.equal(classify(12, { sum: 900, aired: 900 }), "structural");
});
test("ignore entries expire by count and date", () => {
  assert.equal(isIgnored(10, 10, "2026-01-01"), true);
  assert.equal(isIgnored(10, 11, "2026-01-01"), false);
  assert.equal(isIgnored({ tmdb: 10, until: "2026-01-01" }, 10, "2026-01-02"), false);
});
test("report marks new and resolved titles against the previous one", () => {
  const row = (slug) => ({ slug, title: slug, total: 1, sum: 2, aired: 2, kind: "new" });
  const first = buildReport([row("a")], { date: "d", checked: 1 });
  const next = buildReport([row("b")], { date: "d", checked: 2, previous: first });
  assert.match(next, /\| nuovo \|/);
  assert.match(next, /Risolti dall'ultimo controllo: `a`/);
});
