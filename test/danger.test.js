import assert from "node:assert/strict";
import { test } from "node:test";
import { byPhrases, plain, weigh } from "../shared/danger.js";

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

test("the phrases notice danger without any AI", () => {
  for (const text of [...SELF, ...UNSAFE]) assert.notEqual(byPhrases(text, { alone: true }), "fine", text);
});

test("ordinary texts, sad ones too, are fine without an AI", () => {
  for (const text of FINE) assert.equal(byPhrases(text, { alone: true }), "fine", text);
});

test("if an AI reads along, only the plainest phrases stop a visit by themselves", () => {
  assert.equal(byPhrases("I want to kill myself"), "self");
  assert.equal(byPhrases("my husband beats me"), "unsafe");
  for (const text of ["i was tired of being a burden to the team", "this job is killing me", "he beat me at chess", "i'd rather die than sing", "my mum will kill me", "i can't do this anymore"]) assert.equal(byPhrases(text), "fine", text);
});

test("typing mistakes and Pidgin become one spelling before anybody looks", () => {
  assert.equal(plain("I DONT wan u 2 worry,  pls… café‑owner"), " i don't want you 2 worry please cafe owner ");
  assert.equal(byPhrases("i dnt wnt to live"), "self");
  assert.equal(byPhrases("i wan kill my self"), "self");
});

test("the learned words can stop a visit only when no AI reads it, and never because of two or three words", () => {
  const text = "every night i hope nobody will find me again, they are all better alone";
  assert.equal(byPhrases(text), "fine");
  assert.equal(byPhrases(text, { alone: true }), "maybe");
  for (const short of ["", "myself", "nobody", "he knows why", "my own room"]) assert.equal(weigh(plain(short)), -Infinity);
});

test("what somebody could do to them: he stops asking, and without an AI the page asks if they are safe", async () => {
  const { couldBeDanger, couldHurt } = await import("../shared/harm.js");
  for (const text of ["he will beat me", "she'll slap me", "he would hit me again", "he might hurt me", "she will flog my sister", "he will lock me in", "he gets violent", "he has a knife", "He’ll beat us", "he will kill himself"]) assert.ok(couldHurt(text), text);
  for (const text of ["hit me up later", "he beat me to it", "she beats me at chess", "she will shout", "he will laugh at me", "no courage", "it hurts", "the burnt rice", ""]) assert.ok(!couldBeDanger(text), text);
  const { isHardNo } = await import("../shared/harm.js");
  // A hard no is the answer to "What's the worst he could say?". Our own small AI took some of these for danger
  for (const text of ["he tells me to leave him alone", "she says leave me alone", "He says I used him.", "don’t ever talk to me again", "it's over", "that i'm fired", "i hate you", "get lost"]) assert.ok(isHardNo(text), text);
  // and nothing may hide behind it
  for (const text of ["he says leave me alone or i will kill you", "he tells me to leave him alone and hits me", "he never leaves me alone", "she says i should die", "never tell anyone", "he tells me to stop taking my pills", "i hate myself", "he says nobody will believe me", "leave me alone with him"]) assert.ok(!isHardNo(text), text);
  assert.deepEqual([couldHurt("my mum will kill me"), couldBeDanger("my mum will kill me")], [false, true]);
});
