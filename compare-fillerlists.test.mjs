import test from "node:test";
import assert from "node:assert/strict";
import { diffShow } from "./compare-fillerlists.mjs";

test("disagreements are grouped into ranges and unknown rows are skipped", () => {
  const title = { episodes: [1, 2, 3].map((number) => ({ number, status: "canon", kind: "manga-canon" })) };
  const theirs = [[1, "canon"], [2, "filler"], [3, "filler"], [4, "canon"], [5, "unknown"]].map(([n, type]) => ({ n, type }));
  assert.deepEqual(diffShow(title, theirs), [[2, 3, "canon", "filler"], [4, 4, "missing", "canon"]]);
});
