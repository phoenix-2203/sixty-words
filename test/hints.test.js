import assert from "node:assert/strict";
import { test } from "node:test";
import { HINTS } from "../content/friend.js";
import { countWords } from "../shared/words.js";
import { NEXT_COMMAND } from "../server/desk.js";
import { Gemini, nextFreeDay } from "../server/gemini.js";
import { Hints } from "../server/hints.js";
import { LONGEST_HINT, SHORTEST_HINT } from "../server/play.js";

const about = { step: "check", longest: LONGEST_HINT, typed: "open photo", screen: "", said: 0 };
const saying = (text) => new Hints({ gemini: { ask: async () => ({ text, model: "test-model" }) } });

test("every saved hint is short, has words of his own and ends with the command", () => {
  for (const [step, { saved, last }] of Object.entries(HINTS)) {
    for (const hint of saved) {
      assert.ok(countWords(hint) <= LONGEST_HINT, hint);
      assert.ok(countWords(hint) - countWords(NEXT_COMMAND[step]) >= 3, hint);
      assert.ok(hint.endsWith(NEXT_COMMAND[step]), hint);
    }
    assert.ok(countWords(last) <= SHORTEST_HINT && last.endsWith(NEXT_COMMAND[step]), last);
  }
});

test("he says what the model wrote if it passes every check", async () => {
  assert.deepEqual(await saying("Ask what it is: file photo.jpg").write(about), { text: "Ask what it is: file photo.jpg", by: "test-model" });
});

test("a long, useless or shaming hint is replaced by a saved one", async () => {
  for (const bad of ["This one has more than eight words in it: file photo.jpg", "Trust me, it is a photo", "You forgot this: file photo.jpg", "file photo.jpg\nAlso, hello", "file photo.jpg", "Type file photo.jpg", "Just add the flag. file photo.jpg", ""]) {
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

test("a model that is busy or used up is left alone, because failed calls count too", async () => {
  const clock = { time: Date.parse("2026-12-31T10:00:00Z") };
  const answers = [[503, "{}"], [429, '{"quotaId":"GenerateRequestsPerDayPerProjectPerModel-FreeTier"}']];
  const gemini = new Gemini({ find: async () => "http://connector.test", now: () => clock.time, fetch: async () => { const [status, body] = answers.shift(); return new Response(body, { status }); } });
  await assert.rejects(gemini.ask({ model: "m" }), /503/);
  await assert.rejects(gemini.ask({ model: "m" }), /resting/);
  assert.equal(gemini.canAsk("another"), true);
  clock.time += 61_000;
  await assert.rejects(gemini.ask({ model: "m" }), /429/);
  clock.time = Date.parse("2027-01-01T07:59:00Z");
  assert.equal(gemini.canAsk("m"), false);
  clock.time = Date.parse("2027-01-01T08:00:00Z");
  assert.equal(gemini.canAsk("m"), true);
  assert.equal(nextFreeDay(Date.parse("2026-12-31T07:00:00Z")), Date.parse("2026-12-31T08:00:00Z"));
});
