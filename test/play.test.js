import assert from "node:assert/strict";
import { test } from "node:test";
import { KEPT_FOR_THE_LETTER, Play, QUESTION } from "../server/play.js";

const playing = () => Object.assign(new Play(), { phase: "playing" });
const words = (n) => Array(n).fill("word").join(" ");

test("a new sheet has 60 words, and the first ask can cost 12", () => {
  const play = playing();
  assert.equal(play.left, 60);
  assert.equal(play.mostAnAskCanCost, 12);
});

test("every word he says leaves the sheet, the question too, but only once", () => {
  const play = playing();
  assert.deepEqual(play.hear("Look at the desk first. Type ls."), ["Look at the desk first. Type ls.", QUESTION]);
  assert.equal(play.left, 60 - 7 - 4);
  assert.equal(play.mostAnAskCanCost, 8);
  assert.deepEqual(play.hear("tar -xf photo.jpg"), ["tar -xf photo.jpg"]);
  assert.equal(play.left, 60 - 7 - 4 - 3);
});

test("an ask never costs more than the page said, and he keeps ten words", () => {
  const play = playing();
  while (play.longestHint) {
    const [before, most] = [play.left, play.mostAnAskCanCost];
    play.hear(words(play.longestHint));
    assert.ok(before - play.left <= most);
  }
  assert.ok(play.left >= KEPT_FOR_THE_LETTER && play.left < KEPT_FOR_THE_LETTER + 3, `${play.left} left`);
  assert.equal(play.mostAnAskCanCost, 0);
  assert.throws(() => play.hear("one"), /longer than he can afford/);
});

test("a hint that is too long is refused, not cut", () => {
  assert.throws(() => playing().hear(words(9)), /longer than he can afford/);
});

test("the question can be answered, skipped or left alone", () => {
  const [answered, skipped, ignored, never] = [playing(), playing(), playing(), playing()];
  for (const play of [answered, skipped, ignored]) play.hear("Type ls.");
  answered.reply("  My aunt.  ");
  skipped.reply("");
  for (const play of [answered, skipped, ignored, never]) assert.equal(play.ran(["tar", "-xf", "photo.jpg"]), true);
  assert.deepEqual([answered.question, answered.answer], ["answered", "My aunt."]);
  assert.deepEqual([skipped.question, skipped.answer], ["skipped", null]);
  assert.equal(ignored.question, "skipped");
  assert.equal(never.question, "not yet");
});

test("a letter must fill the sheet exactly", () => {
  const play = playing();
  play.hear("Type ls.");
  assert.throws(() => play.writes(words(53)), /53 words, the sheet has room for 54/);
  play.writes(words(54));
  assert.equal(play.letter, words(54));
});

test("the page never learns the answer or the next step", () => {
  const play = playing();
  play.hear("Type ls.");
  play.reply("a secret");
  assert.ok(!JSON.stringify(play.view).includes("secret"));
  assert.ok(!("step" in play.view));
});
