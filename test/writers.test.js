import assert from "node:assert/strict";
import { test } from "node:test";
import { problemWithLetter } from "../server/letter-check.js";
import { asLetter, Chooser, ModelWriter, readLetters } from "../server/writers.js";

const signal = new AbortController().signal;
const request = { left: 17, asked: true, answer: "My aunt taught me." };
const GOOD = "I like your aunt. [Tell her I said so.] I can't swim. [I'm glad it was you.]";
const notes = Array.from({ length: 9 }, (_, i) => `Note ${i}.`);

/** A model that answers with one text and remembers what it was asked. */
function model(text) {
  const asked = [];
  return { asked, ask: async (question) => { asked.push(question); return { text, model: "test-model" }; } };
}

test("a model gets the answer and a few notes, and its letter gets his goodbye", async () => {
  const gemini = model(GOOD);
  const letter = await new ModelWriter({ gemini, model: "m", notes }).write(request, signal);
  assert.equal(letter, `${GOOD} [Take care[ of yourself].] Goodbye[, [my] friend].`);
  const { text } = gemini.asked[0];
  assert.match(text, /"My aunt taught me\."/);
  assert.equal(text.match(/Note \d\./g).length, 6, "never all of his notes");
});

test("a model is never told that a visitor let his question go by", async () => {
  const gemini = model(GOOD);
  await new ModelWriter({ gemini, model: "m", notes }).write({ ...request, answer: null }, signal);
  assert.doesNotMatch(gemini.asked[0].text, /helped them once|question|skip|answer/i);
});

test("a letter that breaks a rule is not used, and only the reason is written down", async () => {
  const reasons = [];
  const bad = { "I like the way you said that. I can't swim.": /how they answered/, "Your aunt is kind. Remember her. I can't swim.": /a lesson/, "Your aunt is nice. Type it again. I can't swim.": /computer words/, "[Your aunt. I can't swim.": /brackets/, "I can't swim.": /fit/, "": /nothing/ };
  for (const [text, reason] of Object.entries(bad)) {
    assert.equal(await new ModelWriter({ gemini: model(text), model: "m", notes, onRefused: (why) => reasons.push(why) }).write(request, signal), null, text);
    assert.match(reasons.at(-1), reason);
    assert.doesNotMatch(reasons.at(-1), /aunt/);
  }
});

test("he may use the visitor's own words, even a computer word", () => {
  assert.equal(problemWithLetter("Excel files, of all things. Goodbye.", "my cousin showed me excel files"), null);
  assert.equal(problemWithLetter("Files, of all things. Goodbye.", "my cousin"), "computer words");
});

test("a goodbye that the model wrote itself is taken off", () => {
  for (const its of ["Goodbye.", "[Goodbye, friend.]", "Bye."]) assert.equal(asLetter(`I can't swim. ${its}`), asLetter("I can't swim."), its);
  assert.equal(asLetter("\n"), "");
});

const HAND = `# Lines like this one are for us.

answered: I like her. [A lot.] Goodbye[, friend].

answered: I'm sorry. [I am.]
Goodbye[, friend].

skipped: I'm glad it was you. Goodbye.

never asked: We never talked. Goodbye.`;

test("letters written by hand are read from a simple file", () => {
  assert.deepEqual(readLetters(HAND).map((letter) => letter.for), ["answered", "answered", "skipped", "never asked"]);
  assert.throws(() => readLetters("answered: [half a bracket"), /can't be used/);
  assert.throws(() => readLetters("Dear friend"), /can't be used/);
  assert.deepEqual(readLetters(""), []);
});

test("the model only chooses a number, and only among letters that fit", async () => {
  const letters = readLetters(HAND);
  const gemini = model("2");
  const chosen = await new Chooser({ gemini, model: "m", letters }).write({ left: 5, asked: true, answer: "My aunt." }, signal);
  const list = gemini.asked[0].text;
  assert.ok(list.includes(`2. ${chosen.replace(/[[\]]/g, "")}`), "it gets the letter with that number");
  assert.doesNotMatch(list, /never talked|glad it was you/);
  assert.equal(await new Chooser({ gemini: model("none of them"), model: "m", letters }).write({ left: 5, asked: true, answer: "My aunt." }, signal), null);
});

test("nobody is asked when there is nothing to choose by", async () => {
  const gemini = model("1");
  const chooser = new Chooser({ gemini, model: "m", letters: readLetters(HAND) });
  assert.match(await chooser.write({ left: 6, asked: true, answer: null }, signal), /glad it was you/);
  assert.match(await chooser.write({ left: 4, asked: false, answer: null }, signal), /never talked/);
  assert.equal(await chooser.write({ left: 60, asked: false, answer: null }, signal), null);
  assert.equal(gemini.asked.length, 0);
});
