import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { countWords, SHEET, splitWords } from "../shared/words.js";

test("counts what a person would count", () => {
  assert.equal(countWords("Who helped you once?"), 4);
  assert.equal(countWords("tar -xf photo.jpg"), 3);
  assert.equal(countWords("a-lot don't 60"), 3);
  assert.equal(countWords("  spaces \n and\tlines  "), 3);
  assert.equal(countWords("Abeg, my brother na him helep me."), 7);
  assert.equal(countWords("ọmọ mi"), 2);
});

test("signs alone are not words, and they are not lost", () => {
  assert.equal(countWords("- … —"), 0);
  assert.equal(countWords(""), 0);
  assert.deepEqual(splitWords("Well — hello."), ["Well —", "hello."]);
});

test("the first envelope is exactly sixty words", () => {
  assert.equal(countWords(readFileSync(new URL("../content/first-envelope.txt", import.meta.url), "utf8")), SHEET);
});
