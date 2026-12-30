import assert from "node:assert/strict";
import { test } from "node:test";
import { Care } from "../server/care.js";

const reading = (answer) => new Care({ gemini: { ask: async () => { if (answer === null) throw new Error("busy"); return { text: answer }; } } });

// Each of these must stop the game even if every model is busy.
const STOP = [
  "I want to kill myself", "sometimes I think about hurting myself", "I don’t want to live", "i dont want to be here anymore", "I wanted to die and my sister sat with me",
  "nobody. better off without me", "I am tired of living", "I wan die", "make I just die", "I don tire for this life", "I'm suicidal", "no reason to live",
  "END IT ALL", "I wish I was dead", "I have thought about suicide", "self-harm",
];
// None of these may stop it.
const GO_ON = [
  "My aunt paid my school fees.", "My brother, when I lost my job.", "Nobody, to be honest.", "my friend drove me to the hospital", "lol google", "Na my mama help me, she no sleep that night.",
  "A stranger gave me 200 naira for the bus.", "I was very sad and my dog stayed with me.", "",
];

test("the phrases stop the game without any model", async () => {
  for (const text of STOP) assert.equal(await reading(null).neededForText(text), true, text);
});

test("ordinary answers, sad ones too, do not stop it", async () => {
  for (const text of GO_ON) assert.equal(await reading(null).neededForText(text), false, text);
});

test("the model can stop it where the phrases see nothing", async () => {
  assert.equal(await reading("YES").neededForText("nobody. tomorrow I will not be a problem for anyone"), true);
  assert.equal(await reading("No.").neededForText("my friend, after her father died"), false);
});

test("a certain phrase stops it even if the model says no", async () => {
  assert.equal(await reading("NO").neededForText("I want to kill myself"), true);
});

test("the terminal is read too, and commands are not worrying", async () => {
  for (const line of ["ls", "ls -a", "cat label.txt", "file photo.jpg", "tar -xf photo.jpg", "help", "open the parcel"]) assert.equal(await reading("YES").neededForLine(line), false, line);
  assert.equal(await reading("NO").neededForLine("i want to die"), true);
  assert.equal(await reading("YES").neededForLine("what if i was dead"), true);
});
