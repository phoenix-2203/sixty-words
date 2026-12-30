import assert from "node:assert/strict";
import { test } from "node:test";
import { HINTS } from "../content/friend.js";
import { countWords } from "../shared/words.js";
import { NEXT_COMMAND } from "../server/desk.js";
import { Gemini } from "../server/gemini.js";
import { Hints } from "../server/hints.js";
import { LONGEST_HINT, SHORTEST_HINT } from "../server/play.js";

const about = { step: "check", longest: LONGEST_HINT, typed: "open photo", screen: "", said: 0 };
const saying = (text) => new Hints({ gemini: { ask: async () => ({ text, model: "test-model" }) } });

test("every saved hint is short, ends with the command, and there is one for his last words", () => {
  for (const [step, { saved }] of Object.entries(HINTS)) {
    for (const hint of saved) {
      assert.ok(countWords(hint) <= LONGEST_HINT, hint);
      assert.ok(hint.endsWith(NEXT_COMMAND[step]), hint);
    }
    assert.ok(saved.some((hint) => countWords(hint) <= SHORTEST_HINT), step);
  }
});

test("he says what the model wrote if it passes every check", async () => {
  assert.deepEqual(await saying("Ask what it is: file photo.jpg").write(about), { text: "Ask what it is: file photo.jpg", by: "test-model" });
});

test("a long, useless or shaming hint is replaced by a saved one", async () => {
  for (const bad of ["This one has more than eight words in it: file photo.jpg", "Trust me, it is a photo", "You forgot this: file photo.jpg", "file photo.jpg\nAlso, hello", ""]) {
    assert.equal((await saying(bad).write(about)).by, "saved", bad);
  }
});

test("a busy model costs him nothing: he uses a saved hint, and not the same one twice", async () => {
  const busy = new Hints({ gemini: { ask: async () => { throw new Error("503"); } } });
  const [first, second] = [await busy.write(about), await busy.write({ ...about, said: 1 })];
  assert.notEqual(first.text, second.text);
});

test("with three words left to spend he still has something useful to say", async () => {
  for (const step of Object.keys(HINTS)) {
    const { text } = await saying("").write({ ...about, step, longest: 3 });
    assert.ok(countWords(text) <= 3 && text.endsWith(NEXT_COMMAND[step]), text);
  }
});

test("Gemini is asked through the connector, with no key anywhere", async () => {
  let sent;
  const fetch = async (url, options) => { sent = { url, ...options }; return Response.json({ modelVersion: "real-name", candidates: [{ content: { parts: [{ text: "thinking", thought: true }, { text: " hello " }] } }] }); };
  const gemini = new Gemini({ find: async () => "http://connector.test", fetch });
  assert.deepEqual(await gemini.ask({ model: "m", system: "s", text: "t" }), { text: "hello", model: "real-name" });
  assert.equal(sent.url, "http://connector.test/v1beta/models/m:generateContent");
  assert.deepEqual(Object.keys(sent.headers), ["Content-Type"]);
});
