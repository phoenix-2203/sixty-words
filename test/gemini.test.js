import assert from "node:assert/strict";
import { test } from "node:test";
import { Gemini, mask, nextFreeDay } from "../server/gemini.js";

const reply = (text) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "thinking", thought: true }, { text }] } }] }));
/** Google with these answers, one after the other. */
function google(...answers) {
  const sent = [];
  const fetch = async (address, options) => { sent.push({ address, body: JSON.parse(options.body) }); return answers.shift(); };
  let now = Date.parse("2027-01-01T12:00:00Z");
  return { sent, pass: (ms) => { now += ms; }, gemini: new Gemini({ find: async () => "https://gateway", fetch, now: () => now }) };
}
const question = { model: "small", system: "rules", text: "hello" };

test("numbers, mails and links never leave this server", async () => {
  const { gemini, sent } = google(reply("ok"));
  await gemini.ask({ ...question, text: `call +234 803 123 4567 or 0803-123-4567, mail ada${"@"}work.example, see https://x.example/a?b=1 and www.y.example. acct 0123456789` });
  assert.equal(sent[0].body.contents[0].parts[0].text, "call (number) or (number), mail (mail) see (link) and (link) acct (number)");
  assert.equal(mask(`call 555-0199, instagram.com/ada.b or bit.ly/3xYz or ${"@"}ada_b, born 12.03.1990`), "call (number), (link) or (link) or (name), born (number)");
  assert.equal(mask("0803 - 123 - 4567, or (0803) 123 4567, on example.com"), "(number), or ((number), on (link)");
  for (const text of ["i owe femi 40,000 since 2019", "since may 1990", "3 months, 2 kids, 10 am"]) assert.equal(mask(text), text);
});

test("only the answer comes back, not the thoughts", async () => {
  assert.equal((await google(reply(" Does she know? ")).gemini.ask(question)).text, "Does she know?");
});

test("when only the minute is used up, a model rests as long as Google says", async () => {
  const { gemini, pass } = google(new Response('{"error":{"details":[{"violations":[{"quotaId":"GenerateRequestsPerMinute-FreeTier"}]},{"retryDelay":"12.5s"}]}}', { status: 429 }));
  await assert.rejects(gemini.ask(question), /PerMinute/u);
  pass(12_000);
  assert.equal(gemini.canAsk("small"), false);
  pass(1_000);
  assert.equal(gemini.canAsk("small"), true);
});

test("a model whose free day is used up rests until Google's next day, a busy one for a minute", async () => {
  const usedUp = google(new Response('{"error":{"details":[{"violations":[{"quotaId":"GenerateRequestsPerDay-FreeTier"}]}]}}', { status: 429 }));
  await assert.rejects(usedUp.gemini.ask(question), /429, GenerateRequestsPerDay-FreeTier/u);
  assert.equal(usedUp.gemini.canAsk("small"), false);
  usedUp.pass(19 * 3600_000);
  assert.equal(usedUp.gemini.canAsk("small"), false);
  usedUp.pass(2 * 3600_000);
  assert.equal(usedUp.gemini.canAsk("small"), true);
  const busy = google(new Response("", { status: 503 }));
  await assert.rejects(busy.gemini.ask(question));
  assert.equal(busy.gemini.canAsk("small"), false);
  busy.pass(61_000);
  assert.equal(busy.gemini.canAsk("small"), true);
  assert.equal(new Date(nextFreeDay(Date.parse("2027-01-01T07:59:00Z"))).toISOString(), "2027-01-01T08:00:00.000Z");
});
