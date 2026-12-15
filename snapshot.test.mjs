import test from "node:test";
import assert from "node:assert/strict";
import { convertTitle } from "./to-pictorium-snapshot.mjs";
import { validateDatabase } from "./validate-db.mjs";

const eps = (n, kind = "manga-canon") =>
  Array.from({ length: n }, (_, i) => ({ number: i + 1, status: "canon", kind }));
const title = (o = {}) => ({ slug: "x", title: "X", malId: 1, tmdbId: 2, totalEpisodes: 10, tmdbSide: "tv", episodes: eps(10), ...o });

test("complete title: partial false, n = total", () => {
  const { record } = convertTitle(title());
  assert.equal(record.n, 10);
  assert.equal(record.partial, false);
});

test("knownThrough: partial record with n = knownThrough", () => {
  const { record, reason } = convertTitle(title({ knownThrough: 7, episodes: eps(7) }));
  assert.equal(reason, undefined);
  assert.equal(record.n, 7);
  assert.equal(record.partial, true);
  assert.deepEqual(record.ranges, [[1, 7, "manga"]]);
});

test("knownThrough == total behaves as complete", () => {
  assert.equal(convertTitle(title({ knownThrough: 10 })).record.partial, false);
});

test("missing episodes without knownThrough still skip the title (fail-closed)", () => {
  assert.equal(convertTitle(title({ episodes: eps(7) })).reason, "coverage-gap");
});

test("gap inside the known prefix is skipped", () => {
  const e = eps(7).filter((x) => x.number !== 3);
  assert.equal(convertTitle(title({ knownThrough: 7, episodes: e })).reason, "coverage-gap");
});

test("episode beyond knownThrough is rejected", () => {
  assert.equal(convertTitle(title({ knownThrough: 7, episodes: eps(8) })).reason, "out-of-range-episodes");
});

test("invalid knownThrough is rejected", () => {
  assert.equal(convertTitle(title({ knownThrough: 11 })).reason, "invalid-known-through");
  assert.equal(convertTitle(title({ knownThrough: 0 })).reason, "invalid-known-through");
});

test("validator accepts a classified prefix with knownThrough and rejects without", () => {
  const db = JSON.parse(JSON.stringify(JSON.parse(readDb())));
  const t = db.titles[0];
  t.totalEpisodes = t.episodes.length + 5;
  assert.ok(validateDatabase(db).some((m) => /must cover 1\.\./.test(m)));
  t.knownThrough = t.episodes.length;
  assert.deepEqual(validateDatabase(db), []);
  t.knownThrough = t.totalEpisodes + 1;
  assert.ok(validateDatabase(db).some((m) => /knownThrough must be/.test(m)));
});

import fs from "node:fs";
function readDb() { return fs.readFileSync(new URL("./db.json", import.meta.url), "utf8"); }
