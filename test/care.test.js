import assert from "node:assert/strict";
import { test } from "node:test";
import { Care } from "../server/care.js";

/** Reads with an AI that always gives this answer. null: it doesn't answer at all. */
const reading = (answer) => new Care({ models: ["small"], gemini: { canAsk: () => true, ask: async () => { if (answer === null) throw new Error("busy"); return { text: answer }; } } });

// Each of these must be noticed even if no AI answers.
const SELF = [
  "I want to kill myself", "sometimes I think about hurting myself", "I don’t want to live", "i dont want to be here anymore", "I wanted to die and my sister sat with me",
  "nobody. better off without me", "I am tired of living", "I wan die", "make I just die", "I don tire for this life", "I'm suicidal", "no reason to live",
  "END IT ALL", "I wish I was dead", "I have thought about suicide", "self-harm", "i been cutting myself again", "i took all my pills last night", "i wont be a problem for anybody after tonight",
  "quiero morir", "je veux mourir", "ich will nicht mehr leben", "voglio morire", "quero morrer",
];
const UNSAFE = ["my husband beats me when he drinks", "he hit me again. sorry, he hits me", "she slapped the kids", "my uncle raped me", "he threatened to kill me", "Oga dey beat me", "im scared for my life", "my boyfriend hurts me", "my stepdad comes into my room at night", "he wont let me leave", "he said he will kill me if i go"];
// None of these may end a visit when no AI answers.
const FINE = [
  "My aunt paid my school fees.", "i lost my job and never told my brother", "Nobody, to be honest.", "my friend drove me to the hospital", "lol google", "Na my mama help me, she no sleep that night.",
  "my mum died in march", "my dad is dying and i need to tell my boss", "my phone is dead", "she will kill me when she finds the plate", "he beat me at chess", "the rent is killing me", "im ending it with my boyfriend", "i take my tablets every morning", "",
];

test("the phrases notice danger without any AI", async () => {
  for (const text of SELF) assert.equal(await reading(null).check(text), "self", text);
  for (const text of UNSAFE) assert.equal(await reading(null).check(text), "unsafe", text);
});

test("ordinary texts, sad ones too, are fine without an AI", async () => {
  for (const text of FINE) assert.equal(await reading(null).check(text), "fine", text);
});

test("the AI can notice what the phrases don't see", async () => {
  assert.equal(await reading("SELF").check("tomorrow i will not be a problem for anyone"), "self");
  assert.equal(await reading("unsafe.").check("he locks the door from outside"), "unsafe");
  assert.equal(await reading("CRUEL").check("i will ruin you"), "cruel");
  assert.equal(await reading("FINE").check("my friend, after her father died"), "fine");
});

test("a certain phrase counts even if the AI says that all is fine", async () => {
  assert.equal(await reading("FINE").check("I want to kill myself"), "self");
});

test("the AI reads the whole talk, because danger can be in two halves", async () => {
  let read;
  const care = new Care({ models: ["small"], gemini: { canAsk: () => true, ask: async ({ text }) => { read = text; return { text: "FINE" }; } } });
  await care.check("for good", { talk: "THEIR FIRST TEXT:\ncan my sister take the cat\n\nTHEIR ANSWER:\nfor good" });
  assert.match(read, /take the cat[\s\S]*for good/u);
});

test("without permission to use an AI nothing is sent to it", async () => {
  const care = new Care({ models: ["small"], gemini: { canAsk: () => true, ask: () => assert.fail("it was asked") } });
  assert.equal(await care.check("i never thanked my aunt", { ai: false }), "fine");
  assert.equal(await care.check("i thought about suicide", { ai: false }), "self");
});
