import test from "node:test";
import assert from "node:assert/strict";
import { identityDoubt } from "./verify-tmdb-ids.mjs";

test("another production is flagged by year or by name", () => {
  assert.equal(identityDoubt("Blade (2019)", { names: ["Blade"], year: "2008" }), "year:2008");
  assert.equal(identityDoubt("Naruto", { names: ["Bleach"], year: "2004" }), "name:Bleach");
  assert.equal(identityDoubt("Naruto Shippuden", { names: ["Naruto: Shippūden"], year: "2007" }), null);
});
