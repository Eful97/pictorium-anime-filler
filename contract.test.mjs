// Contract test: the snapshot must satisfy the rules the Pictorium consumer enforces.
// `validateSnapshotContract` mirrors `validateOwnSnapshot` in Pictorium's
// scripts/update-anime-filler-own-map.mjs (schemaVersion 3, checked 2026-12-15).
// If Pictorium's validator changes, update this mirror and the fixture together.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const STATUS = ["manga", "anime", "filler", "mixed", "recap", "lightnovel", "manhwa"];
const posInt = (v) => Number.isInteger(v) && v > 0;

export function validateSnapshotContract(snap) {
  const errors = [];
  const { meta, records } = snap ?? {};
  if (!meta || typeof meta !== "object") return ["missing meta"];
  if (meta.schemaVersion !== 3) errors.push("meta.schemaVersion must be 3");
  if (meta.statusCodes?.join(",") !== STATUS.join(",")) errors.push("meta.statusCodes mismatch");
  if (meta.sourceLicense !== "CC BY-SA 4.0") errors.push("meta.sourceLicense mismatch");
  if (typeof meta.sourceUrl !== "string" || !meta.sourceUrl.startsWith("https://github.com/")) errors.push("meta.sourceUrl invalid");
  if (!Array.isArray(records) || records.length === 0) return [...errors, "records must be a non-empty array"];
  const seen = new Set();
  let episodes = 0, ranges = 0, partial = 0;
  records.forEach((r, i) => {
    const l = `records[${i}]`;
    if (!posInt(r.t)) return errors.push(`${l}.t must be a positive integer`);
    if (r.m !== null && !posInt(r.m)) errors.push(`${l}.m must be null or a positive integer`);
    if (typeof r.partial !== "boolean") errors.push(`${l}.partial must be boolean`);
    if (seen.has(r.t)) errors.push(`${l}.t duplicated`);
    seen.add(r.t);
    if (r.partial === true) partial++;
    if (!posInt(r.n)) return errors.push(`${l}.n must be a positive integer`);
    if (!Array.isArray(r.ranges) || r.ranges.length === 0) return errors.push(`${l}.ranges must be non-empty`);
    let expected = 1;
    for (const x of r.ranges) {
      if (!Array.isArray(x) || x.length !== 3 || !posInt(x[0]) || !posInt(x[1]) || x[1] < x[0] || !STATUS.includes(x[2])) {
        errors.push(`${l}.ranges entry invalid: ${JSON.stringify(x)}`);
        continue;
      }
      if (x[0] !== expected) errors.push(`${l}.ranges gap at ${expected}`);
      expected = x[1] + 1;
      ranges++;
    }
    if (expected !== r.n + 1) errors.push(`${l}.ranges do not cover 1..${r.n}`);
    episodes += r.n;
  });
  const c = meta.counts ?? {};
  if (c.records !== records.length) errors.push("meta.counts.records mismatch");
  if (c.episodes !== episodes) errors.push("meta.counts.episodes mismatch");
  if (c.ranges !== ranges) errors.push("meta.counts.ranges mismatch");
  if (c.partial !== partial) errors.push("meta.counts.partial mismatch");
  return errors;
}

const load = (p) => JSON.parse(fs.readFileSync(new URL(p, import.meta.url), "utf8"));

test("fixture (incl. a partial record) satisfies the contract", () => {
  assert.deepEqual(validateSnapshotContract(load("./fixtures/pictorium-snapshot-v3.json")), []);
});

test("the generated snapshot satisfies the contract", () => {
  assert.deepEqual(validateSnapshotContract(load("./anime-filler-own-map.json")), []);
});

test("contract rejects gaps, bad status and a wrong n", () => {
  const bad = structuredClone(load("./fixtures/pictorium-snapshot-v3.json"));
  bad.records[3].ranges = [[1, 2, "manga"], [4, 4, "nope"]];
  const errs = validateSnapshotContract(bad);
  assert.ok(errs.some((e) => /invalid/.test(e)) && errs.some((e) => /do not cover/.test(e)));
});
