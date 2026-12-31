import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { lines } from "../bin/record.js";
import { Voice, recordings } from "../server/voice.js";
import { sentences } from "../shared/sentences.js";

const recorded = recordings(fileURLToPath(new URL("../voice", import.meta.url)));

/** Deepgram, pretended. It remembers what it was asked. */
function deepgram(t, { status = 200, ...more } = {}) {
  t.mock.method(console, "error", () => {});
  const asked = [];
  const fetch = async (address, { body }) => (asked.push({ address, ...JSON.parse(body) }), new Response(`sound of ${JSON.parse(body).text}`, { status }));
  return { asked, voice: new Voice({ recorded, find: async () => "https://gateway", fetch, ...more }) };
}

test("everything that he says without a name in it was recorded once, so nobody has to pay or wait for it", async (t) => {
  assert.deepEqual([...recorded.keys()].sort(), [...lines].sort()); // a changed line? node bin/record.js voice
  const { voice, asked } = deepgram(t);
  for (const line of lines) assert.ok((await voice.say(line, voice.ticket(line))).length > 2000, line);
  assert.equal(asked.length, 0);
});

test("a line with a name comes in sentences: he begins at once, and only the one with the name is made by Deepgram", async (t) => {
  const { voice, asked } = deepgram(t);
  const line = "I have 31 words left. Femi would know they were mine.";
  const ticket = voice.ticket(line);
  assert.equal(Number.parseInt(ticket, 10), 2);
  assert.equal(await voice.say(line, ticket, 0), recorded.get("I have 31 words left."));
  assert.equal(String(await voice.say(line, ticket, 1)), "sound of Femi would know they were mine.");
  await voice.say(line, ticket, 1);
  assert.equal(await voice.say(line, ticket, 2), null);
  assert.equal(asked.length, 1); // made once, although it was asked twice
  assert.match(asked[0].address, /^https:\/\/gateway\/v1\/speak\?.*mip_opt_out=true/u); // and Deepgram may not keep it or learn from it
});

test("sentences end where people would stop", () => {
  assert.deepEqual(sentences("No. Mine would start with “you don't know me”. Yours won't."), ["No.", "Mine would start with “you don't know me”.", "Yours won't."]);
  assert.deepEqual(sentences("Tell Mr. Bello that. I'll wait."), ["Tell Mr. Bello that.", "I'll wait."]);
  assert.deepEqual(sentences(""), []);
});

test("he says only what he has really said: without the right ticket there is no sound", async (t) => {
  const { voice, asked } = deepgram(t);
  const other = new Voice({ recorded });
  for (const ticket of ["", "x", voice.ticket("Still you."), other.ticket("buy my things"), undefined]) assert.equal(await voice.say("buy my things", ticket), null);
  assert.equal(await voice.say("a".repeat(601), voice.ticket("a".repeat(601))), null);
  assert.equal(asked.length, 0);
});

test("after the last line of a day, or if Deepgram fails, there is only silence, and the line is in no log", async (t) => {
  const few = deepgram(t, { perDay: 1 });
  assert.ok(await few.voice.say("Tell Ada.", few.voice.ticket("Tell Ada.")));
  assert.equal(await few.voice.say("Tell Femi.", few.voice.ticket("Tell Femi.")), null);
  const broken = deepgram(t, { status: 402 });
  assert.equal(await broken.voice.say("Tell Femi.", broken.voice.ticket("Tell Femi.")), null);
  assert.doesNotMatch(JSON.stringify(console.error.mock.calls.map((call) => call.arguments)), /Femi/u);
});

test("a phone number in a name is never sent to be spoken", async (t) => {
  const { voice, asked } = deepgram(t);
  await voice.say("Tell Femi 0803 123 4567.", voice.ticket("Tell Femi 0803 123 4567."));
  assert.equal(asked[0].text, "Tell Femi (number).");
});
