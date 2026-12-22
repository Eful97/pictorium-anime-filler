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
  assert.equal(isIgnored(10, { sum: 10, aired: 9 }, "2026-01-01"), true);
  assert.equal(isIgnored(10, { sum: 11, aired: 9 }, "2026-01-01"), false);
  assert.equal(isIgnored({ tmdb: 10, until: "2026-01-01" }, { sum: 10, aired: 9 }, "2026-01-02"), false);
  assert.equal(isIgnored({ tmdb: 10, aired: 8 }, { sum: 10, aired: 9 }, "2026-01-01"), false);
});
test("report marks new and resolved titles against the previous one", () => {
  const row = (slug) => ({ slug, title: slug, total: 1, sum: 2, aired: 2, kind: "new" });
  const first = buildReport([row("a")], { date: "d", checked: 1 });
  const next = buildReport([row("b")], { date: "d", checked: 2, previous: first });
  assert.match(next, /\| nuovo \|/);
  assert.match(next, /Risolti dall'ultimo controllo: `a`/);
});

test("unknown air data is not counted as aired, and a new airing is marked", () => {
  assert.equal(classify(12, tmdbCounts(show(null))), "unknown");
  const row = (aired) => ({ slug: "a", title: "a", total: 1, sum: 3, aired, kind: "new" });
  const first = buildReport([row(2)], { date: "d", checked: 1 });
  assert.match(buildReport([row(3)], { date: "d", checked: 1, previous: first }), /\| cambiato \|/);
});

test("known differences and quarantined titles are collapsed, aired episodes never are", () => {
  const rows = [
    { slug: "fresh", title: "fresh", total: 1, sum: 2, aired: 2, kind: "new" },
    { slug: "known", title: "known", total: 3, sum: 2, aired: 2, kind: "ahead" },
    { slug: "quar", title: "quar", total: 1, sum: 90, aired: 90, kind: "structural", quarantined: true },
  ];
  const visible = (report) => report.split("<details>")[0];
  const first = buildReport(rows, { date: "d", checked: 3 });
  assert.match(visible(first), /`known`/);
  assert.doesNotMatch(visible(first), /`quar`/);
  const next = buildReport(rows, { date: "d", checked: 3, previous: first });
  assert.match(visible(next), /`fresh`/);
  assert.doesNotMatch(visible(next), /`known`/);
  assert.match(next, /<details>[\s\S]*`known`[\s\S]*<\/details>/);
  // A change on either side brings the row back.
  for (const change of [{ sum: 1 }, { total: 4 }]) {
    const moved = rows.map((r) => (r.slug === "known" ? { ...r, ...change } : r));
    assert.match(visible(buildReport(moved, { date: "d", checked: 3, previous: first })), /`known`.*cambiato/);
  }
});
