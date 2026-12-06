import test from "node:test";
import assert from "node:assert/strict";
import { findMissing } from "./check-missing.mjs";

const m = (idMal, episodes, edges = []) => ({
  idMal,
  episodes,
  relations: { edges: edges.map(([relationType, id]) => ({ relationType, node: { idMal: id, type: "ANIME" } })) },
});

test("reports uncovered long root", () => {
  assert.deepEqual(findMissing([m(1, 100)], new Set()).map((x) => x.idMal), [1]);
});
test("skips covered, sequels, short standalone, ignored", () => {
  const media = [m(1, 100), m(2, 50, [["PREQUEL", 9]]), m(3, 12), m(4, 100)];
  assert.deepEqual(findMissing(media, new Set([1]), { 4: "no filler" }), []);
});
test("covered via related sequel is skipped", () => {
  assert.equal(findMissing([m(5, 50, [["SEQUEL", 6]])], new Set()).length, 1);
  assert.equal(findMissing([m(5, 50, [["SEQUEL", 6]])], new Set([6])).length, 0);
});
