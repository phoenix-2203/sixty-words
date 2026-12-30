import assert from "node:assert/strict";
import { test } from "node:test";
import { countWords } from "../shared/words.js";
import { Letters } from "../server/letters.js";
import { KEPT_FOR_THE_LETTER } from "../server/play.js";
import { savedLetter } from "../server/saved-letter.js";

// The shortest first ask is "Start with ls" and the question, so an asked friend has at most 53 words left.
test("there is a saved letter for every sheet a play can end with", () => {
  for (let left = KEPT_FOR_THE_LETTER; left <= 54; left++) assert.equal(countWords(savedLetter({ left, asked: true })), left);
  assert.equal(countWords(savedLetter({ left: 60, asked: false })), 60);
});

test("he is only sorry that they never talked if they never talked", () => {
  assert.match(savedLetter({ left: 60, asked: false }), /We never got to talk/);
  for (let left = 10; left <= 54; left++) assert.doesNotMatch(savedLetter({ left, asked: true }), /never got to talk|every word I came with/);
});

const wordy = (n) => Array(n).fill("word").join(" ");
const request = { left: 30, asked: true, answer: "My aunt." };

/** A writer that takes some time, and remembers when it was asked and if it was stopped. */
function writer(name, { ms = 0, text = wordy(30) } = {}) {
  const made = { name, asked: 0, stopped: 0 };
  made.write = (what, signal) => new Promise((resolve, reject) => {
    made.asked++;
    const timer = setTimeout(() => (text instanceof Error ? reject(text) : resolve(typeof text === "function" ? text(what) : text)), ms);
    signal.addEventListener("abort", () => { made.stopped++; clearTimeout(timer); reject(signal.reason); });
  });
  return made;
}

test("a letter with the wrong number of words is never used, the next writer starts at once", async () => {
  const [short, broken, right] = [writer("short", { text: wordy(29) }), writer("broken", { text: new Error("busy") }), writer("right")];
  const start = Date.now();
  assert.deepEqual(await new Letters({ writers: [short, broken, right] }).draft().finish(request), { text: wordy(30), by: "right" });
  assert.ok(Date.now() - start < 1000);
});

test("a slow writer gets company, and the first good letter wins", async () => {
  const [slow, quick] = [writer("slow", { ms: 5000 }), writer("quick", { ms: 10 })];
  const letter = await new Letters({ writers: [slow, quick], slowMs: 40 }).draft().finish(request);
  assert.equal(letter.by, "quick");
  assert.equal(slow.stopped, 1);
});

test("nobody waits longer than the limit: then it is a saved letter", async () => {
  const start = Date.now();
  const letter = await new Letters({ writers: [writer("stuck", { ms: 60_000 })], slowMs: 20, longestWaitMs: 80 }).draft().finish(request);
  assert.equal(letter.by, "saved");
  assert.equal(countWords(letter.text), 30);
  assert.ok(Date.now() - start < 1000);
});

test("writing starts early, goes on if nothing changed, and starts again if he spent more words", async () => {
  const early = writer("early", { ms: 30, text: ({ left }) => wordy(left) });
  const draft = new Letters({ writers: [early] }).draft();
  draft.begin(request);
  draft.begin({ ...request });
  assert.equal(early.asked, 1);
  draft.begin({ ...request, left: 25 });
  assert.deepEqual([early.asked, early.stopped], [2, 1]);
  assert.equal(countWords((await draft.finish({ ...request, left: 25 })).text), 25);
  assert.equal(early.asked, 2);
});

test("without any writer he uses the saved letter at once", async () => {
  assert.equal((await new Letters().draft().finish(request)).by, "saved");
});
