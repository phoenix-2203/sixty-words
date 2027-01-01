import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

const kept = new Map();
globalThis.localStorage = { getItem: (name) => kept.get(name) ?? null, setItem: (name, value) => void kept.set(name, value), removeItem: (name) => void kept.delete(name) };
const { letters } = await import("../public/keep.js");
const about = (label, at, more = {}) => ({ text: `Ask how ${label} is.`, who: { label, word: "they" }, at, ...more });
const names = () => letters.all().map(({ who }) => who.label);
beforeEach(() => kept.clear());

test("every message leaves its own letter, the newest first, and each one can be deleted", () => {
  for (const [i, name] of ["Femi", "Ada", "your boss", "your sister"].entries()) letters.add(about(name, i + 1));
  assert.deepEqual(names(), ["your sister", "your boss", "Ada", "Femi"]);
  letters.change(2, { sent: true });
  assert.deepEqual(letters.all().map(({ sent }) => Boolean(sent)), [false, false, true, false]);
  letters.drop(3);
  assert.deepEqual(names(), ["your sister", "Ada", "Femi"]);
  letters.write([]);
  assert.equal(kept.size, 0); // nothing stays behind
});

test("two friends with the same name on the letter are two letters", () => {
  letters.add(about("your friend", 1));
  letters.add(about("your friend", 2));
  assert.equal(letters.all().length, 2);
});

test("the same message again takes the place of its old letter", () => {
  letters.add(about("Femi", 1));
  letters.add(about("Ada", 2));
  letters.add(about("Femi", 3), 1);
  assert.deepEqual(letters.all().map(({ at }) => at), [3, 2]);
});

test("a ready story only leaves the last letter, and a real message takes it away", () => {
  letters.add(about("Femi", 1, { example: true }));
  letters.add(about("your aunt", 2, { example: true }));
  assert.deepEqual(names(), ["your aunt"]);
  letters.add(about("your boss", 3));
  assert.deepEqual(names(), ["your boss"]);
});

test("eight letters at most, and the one letter from before 1 January is still there", () => {
  kept.set("sixty-letter", JSON.stringify({ text: "Ask how Femi is.", who: { label: "Femi", word: "he" } }));
  assert.deepEqual(names(), ["Femi"]);
  for (let i = 1; i < 12; i++) letters.add(about(`number ${i}`, i));
  assert.deepEqual([letters.all().length, names()[0]], [8, "number 11"]);
});
