import assert from "node:assert/strict";
import { test } from "node:test";
import { countWords } from "../shared/words.js";
import { fit, whole } from "../friend/fit.js";

const LETTER = "I'm [so] glad you came. [He had a dog. [It never barked.]] Goodbye[, friend].";

test("pieces in brackets are left out until the words add up exactly", () => {
  assert.equal(fit(LETTER, 5), "I'm glad you came. Goodbye.");
  assert.equal(fit(LETTER, 7), "I'm so glad you came. Goodbye, friend.");
  assert.equal(fit(LETTER, 14), "I'm so glad you came. He had a dog. It never barked. Goodbye, friend.");
  for (let words = 5; words <= 14; words++) if (fit(LETTER, words)) assert.equal(countWords(fit(LETTER, words)), words);
});

test("a piece inside another piece never stays alone", () => {
  for (let words = 5; words <= 14; words++) {
    const text = fit(LETTER, words) ?? "";
    assert.ok(!text.includes("barked") || text.includes("dog"), text);
  }
});

test("pieces near the end are left out first", () => {
  assert.equal(fit("[One.] [Two three.] [Four.] Go.", 3), "One. Four. Go.");
  assert.equal(fit("[One two.] [Three four.] Go.", 3), "One two. Go.");
});

test("a letter that can't add up is refused, not bent", () => {
  assert.equal(fit(LETTER, 4), null);
  assert.equal(fit(LETTER, 15), null);
  assert.equal(fit("No pieces here.", 3), "No pieces here.");
});

test("brackets without a partner, or far too many of them, are refused", () => {
  for (const bad of ["a [b", "a b]", "]a[", "[x] ".repeat(15)]) assert.deepEqual([fit(bad, 1), whole(bad)], [null, null], bad);
});

test("what a missing piece leaves behind is repaired", () => {
  assert.equal(fit("[Well,] we never talked [, sadly] . [And] goodbye.", 4), "We never talked. Goodbye.");
  assert.equal(whole("We talked[, friend]. [It was  good.]"), "We talked, friend. It was good.");
});
