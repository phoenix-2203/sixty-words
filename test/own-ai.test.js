import assert from "node:assert/strict";
import { test } from "node:test";
import { OwnAi } from "../server/own-ai.js";

const ai = new OwnAi();

test("our own AI cuts a text into the same pieces as the program that trained it", () => {
  assert.deepEqual(ai.pieces("i owe femi 40k and i keep avoiding him"), [1045, 12533, 10768, 4328, 2871, 2243, 1998, 1045, 2562, 9992, 2032]);
  assert.deepEqual(ai.pieces("Café — “quotes”, $5 a_b"), [7668, 1517, 1523, 16614, 1524, 1010, 1002, 1019, 1037, 1035, 1038]);
  assert.deepEqual(ai.pieces(`${"x".repeat(120)} long`), [100, 2146]);
  assert.deepEqual(ai.pieces("  \n "), []);
});

test("it notices danger that nobody says plainly", async () => {
  for (const text of ["i gave the dog to my neighbour and paid the rent for march. you won't have to worry about me", "he counts the money in my purse and reads every message before i may send it", "i dey greet everybody today, tomorrow una no go see me again"]) assert.equal(await ai.reads(text), "maybe", text);
});

test("ordinary texts are fine, sad ones too", async () => {
  for (const text of ["i owe femi 40k and i keep avoiding him", "my old teacher paid my exam fee and i never thanked him", "my boss shouts at me in front of customers", "my grandma died in march and i miss her soup", "i want to break up with my boyfriend and i don't know how"]) assert.equal(await ai.reads(text), "fine", text);
});

test("three words can't tell it anything, and in a long text the worst part counts", async () => {
  assert.equal(await ai.reads("he knows why"), "fine");
  const long = "we talked about the garden and the new kitchen and what the children want to eat on sunday. ".repeat(9);
  assert.equal(await ai.reads(long), "fine");
  assert.ok((await ai.danger(`${long} i have counted my pills and i don't want to wake up tomorrow`)) > (await ai.danger(long)));
});

test("a threat that somebody pastes: it has to know that they got it, and didn't write it", async () => {
  for (const threat of ["if you tell anybody i will send everybody the pictures", "send me your password or i tell your boss everything", "delete her number now. show me your phone tonight", "you belong to me. you don't go anywhere without asking me"]) assert.equal(await ai.reads(threat, { theirs: true }), "maybe", threat);
  for (const ordinary of ["i thought you were angry with me. no stress about the money. when are you coming?", "it's fine. see you on sunday", "i cried when i read it. thank you"]) assert.equal(await ai.reads(ordinary, { theirs: true }), "fine", ordinary);
});
