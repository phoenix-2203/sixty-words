import assert from "node:assert/strict";
import { test } from "node:test";
import { countWords } from "../shared/words.js";
import { Letters } from "../server/letters.js";
import { KEPT_FOR_THE_LETTER } from "../server/play.js";
import { savedLetter } from "../server/saved-letter.js";

// The shortest first ask is "Start with ls" and the question, so an asked friend has at most 54 words left.
test("there is a saved letter for every sheet a play can end with", () => {
  for (let left = KEPT_FOR_THE_LETTER; left <= 54; left++) assert.equal(countWords(savedLetter({ left, asked: true })), left);
  assert.equal(countWords(savedLetter({ left: 60, asked: false })), 60);
});

test("he is only sorry that they never talked if they never talked", () => {
  assert.match(savedLetter({ left: 60, asked: false }), /We never got to talk/);
  for (let left = 10; left <= 54; left++) assert.doesNotMatch(savedLetter({ left, asked: true }), /never got to talk|every word I came with/);
});

const writer = (name, write) => ({ name, write: async (request, signal) => write(request, signal) });
const wordy = (n) => Array(n).fill("word").join(" ");

test("a writer's letter is used only if the count is exact", async () => {
  const letters = new Letters({ writers: [writer("short", () => wordy(29)), writer("broken", () => { throw new Error("busy"); }), writer("right", () => wordy(30))] });
  assert.deepEqual(await letters.write({ left: 30, asked: true }), { text: wordy(30), by: "right" });
});

test("a writer that never answers does not keep anyone waiting", async (t) => {
  const awake = setInterval(() => {}, 1000); // the server's open port does this job in real life
  t.after(() => clearInterval(awake));
  const stuck = writer("stuck", (_, signal) => new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason))));
  const letter = await new Letters({ writers: [stuck], deadlineMs: 50 }).write({ left: 30, asked: true });
  assert.equal(letter.by, "saved");
  assert.equal(countWords(letter.text), 30);
});
