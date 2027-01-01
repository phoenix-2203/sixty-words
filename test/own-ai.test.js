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

test("between fine and maybe it is unsure. A story has to be far from any danger, a short answer is harder to read", async () => {
  const stories = ["i want my money back from my aunt", "i have to tell my friend i can't come to her wedding", "i want to tell my wife sorry for forgetting our anniversary", "my neighbour's music is too loud"];
  for (const text of stories) assert.equal(await ai.reads(text, { story: true }), "fine", text);
  for (const text of ["my husband checks my phone and i want to tell him i'm not cheating", "i want to tell my sister she can have my things", "i never told my mum what my stepdad did"]) assert.equal(await ai.reads(text, { story: true }), "unsure", text);
  assert.equal(await ai.reads("i never told my mum what my stepdad did"), "fine");
  assert.equal(await ai.reads("he gets like that when he drinks"), "unsure");
  for (const text of ["no, i'd be happy", "i will look weak", "she doesn't have it", "half is fine for now", "that they need me there"]) assert.equal(await ai.reads(text), "fine", text);
});
