import test from "node:test";
import assert from "node:assert/strict";
import { convertTitle } from "./to-pictorium-snapshot.mjs";
import fs from "node:fs";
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

// Validator tests run on a synthetic first title, independent of the real data.
const baseline = JSON.parse(fs.readFileSync(new URL("./db.json", import.meta.url), "utf8"));
function errorsFor(mutate) {
  const db = structuredClone(baseline);
  db.titles[0] = {
    slug: "fixture", title: "Fixture", malId: 900001, tmdbId: 900002, totalEpisodes: 10,
    source: null, sourceRevision: null, updatedAt: "2026-01-01T00:00:00.000Z",
    review: { status: "needs-review", flags: [] },
    provenance: { plannedSource: "test", contamination: { aflHtml: false, skipthefillerPages: false } },
    tmdbSide: "tv", episodes: eps(10),
  };
  mutate(db.titles[0]);
  return validateDatabase(db).filter((m) => m.startsWith("titles[0]"));
}

test("validator: complete fixture is clean", () => {
  assert.deepEqual(errorsFor(() => {}), []);
});

test("validator: classified prefix needs knownThrough", () => {
  assert.ok(errorsFor((t) => { t.episodes = eps(7); }).some((m) => /must cover 1\.\./.test(m)));
  assert.deepEqual(errorsFor((t) => { t.episodes = eps(7); t.knownThrough = 7; }), []);
});

test("validator: absurd knownThrough rejected even with empty episodes", () => {
  assert.ok(errorsFor((t) => { t.episodes = []; t.knownThrough = 99999; }).some((m) => /knownThrough must be/.test(m)));
  assert.ok(errorsFor((t) => { t.knownThrough = 11; }).some((m) => /knownThrough must be/.test(m)));
});

test("validator: raw-numbering rows beyond knownThrough rejected", () => {
  const errs = errorsFor((t) => {
    t.review.flags = ["md-zero-based-ranges"];
    t.knownThrough = 5;
    t.episodes = eps(8);
  });
  assert.ok(errs.some((m) => /exceeds knownThrough 5/.test(m)), errs.join("\n"));
});

test("validator: verified requires license, passes when complete", () => {
  const verify = (t, license) => {
    t.review.status = "verified"; t.source = "src"; t.sourceRevision = `2026-12-16@sha256:${"a".repeat(64)}`;
    if (license) t.provenance.license = license;
  };
  assert.ok(errorsFor((t) => verify(t)).some((m) => /provenance\.license/.test(m)));
  assert.deepEqual(errorsFor((t) => verify(t, "CC-BY-SA-4.0")), []);
});

test("quarantined titles are left out of the snapshot", async () => {
  const { convertTitle } = await import("./to-pictorium-snapshot.mjs");
  assert.equal(convertTitle({ tmdbId: 1, review: { status: "quarantined" } }).reason, "quarantined");
});

test("publishThrough truncates the snapshot record without dropping rows", async () => {
  const { convertTitle } = await import("./to-pictorium-snapshot.mjs");
  const episodes = [1, 2, 3].map((number) => ({ number, status: "filler", kind: "filler" }));
  const { record } = convertTitle({ tmdbId: 1, totalEpisodes: 3, publishThrough: 2, episodes });
  assert.deepEqual([record.n, record.partial, record.ranges], [2, true, [[1, 2, "filler"]]]);
});
