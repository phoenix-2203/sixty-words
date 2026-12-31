import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { lines } from "../bin/record.js";
import { Voice, recordings } from "../server/voice.js";

const recorded = recordings(fileURLToPath(new URL("../voice", import.meta.url)));

/** Deepgram, pretended. It remembers what it was asked. */
function deepgram(t, { status = 200, ...more } = {}) {
  t.mock.method(console, "error", () => {});
  const asked = [];
  const fetch = async (address, { body }) => (asked.push({ address, ...JSON.parse(body) }), new Response(`sound of ${JSON.parse(body).text}`, { status }));
  return { asked, voice: new Voice({ recorded, find: async () => "https://gateway", fetch, ...more }) };
}

test("every line that never changes was recorded once, so nobody has to pay or wait for it", async (t) => {
  assert.deepEqual([...recorded.keys()].sort(), [...lines].sort()); // a changed line? node bin/record.js voice
  const { voice, asked } = deepgram(t);
  for (const line of lines) assert.ok((await voice.say(line, voice.ticket(line))).length > 3000, line);
  assert.equal(asked.length, 0);
});

test("a line with a name is made once by Deepgram, which may not keep it or learn from it", async (t) => {
  const { voice, asked } = deepgram(t);
  const line = "Don't tell me. Tell Femi.";
  assert.equal(String(await voice.say(line, voice.ticket(line))), `sound of ${line}`);
  await voice.say(line, voice.ticket(line));
  assert.equal(asked.length, 1);
  assert.match(asked[0].address, /^https:\/\/gateway\/v1\/speak\?.*mip_opt_out=true/u);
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
