import assert from "node:assert/strict";
import { test } from "node:test";
import { CHECK, GUARD, READ, WENT } from "../content/prompts.js";
import { Groq, duration, mask } from "../server/groq.js";

const reply = (form, headers = {}) => new Response(JSON.stringify({ choices: [{ message: { content: form === null ? "" : JSON.stringify(form) } }] }), { headers });
/** Groq with these answers, one after the other. */
function groq(...answers) {
  const sent = [];
  const fetch = async (url, { body }) => { sent.push({ url, body: JSON.parse(body) }); const next = answers.shift(); if (next instanceof Error) throw next; return next; };
  let now = Date.parse("2027-01-01T12:00:00Z");
  return { sent, pass: (ms) => { now += ms; }, ai: new Groq({ find: async () => "https://groq.example", fetch, now: () => now }) };
}
const question = { model: "openai/small", form: GUARD, text: "hello" };

test("numbers, mails and links never leave this server", async () => {
  const { ai, sent } = groq(reply({ danger: "fine" }));
  await ai.ask({ ...question, text: `call +234 803 123 4567 or 0803-123-4567, mail ada${"@"}work.example, see https://x.example/a?b=1 and www.y.example. acct 0123456789` });
  assert.equal(sent[0].body.messages[1].content, "call (number) or (number), mail (mail) see (link) and (link) acct (number)");
  assert.equal(mask(`call 555-0199, instagram.com/ada.b or bit.ly/3xYz or ${"@"}ada_b, born 12.03.1990`), "call (number), (link) or (link) or (name), born (number)");
  assert.equal(mask("0803 - 123 - 4567, or (0803) 123 4567, on example.com"), "(number), or ((number), on (link)");
  for (const text of ["i owe femi 40,000 since 2019", "since may 1990", "3 months, 2 kids, 10 am"]) assert.equal(mask(text), text);
});

test("what never changes comes first, and the form is strict", async () => {
  const { ai, sent } = groq(reply({ danger: "fine" }), reply({ danger: "fine" }), reply({ danger: "fine" }));
  await ai.ask({ ...question, form: READ, text: "one" });
  await ai.ask({ ...question, form: READ, text: "two" });
  assert.equal(sent[0].url, "https://groq.example/chat/completions");
  assert.equal(sent[0].body.messages[0].content, sent[1].body.messages[0].content);
  assert.equal(sent[0].body.response_format.json_schema.strict, true);
  await ai.ask({ ...question, model: "openai/gpt-oss-safeguard-20b" });
  assert.equal(sent[2].body.response_format.json_schema.strict, false); // this model can't do it
  for (const { schema } of [READ, GUARD, WENT]) assert.deepEqual([schema.required, schema.additionalProperties], [Object.keys(schema.properties), false]);
});

test("an empty form is an error, and an error never repeats what they typed", async () => {
  await assert.rejects(groq(reply(null)).ai.ask(question), /left the form empty/u);
  await assert.rejects(groq(new Response("my secret text", { status: 400 })).ai.ask(question), (error) => /answered 400$/u.test(error.message) && !/secret/u.test(error.message));
});

test("the small model sometimes sends only the list, and Groq calls that an error: its answer still counts", async () => {
  const list = [{ n: 1, says: "", there: "no", kind: "fine" }];
  const refused = (failed_generation) => new Response(JSON.stringify({ error: { code: "json_validate_failed", failed_generation } }), { status: 400 });
  assert.deepEqual(await groq(refused(JSON.stringify(list))).ai.ask({ ...question, form: CHECK }), { pieces: list, ask: 0 });
  for (const broken of ["[{", '{"ask": 1}', undefined]) await assert.rejects(groq(refused(broken)).ai.ask({ ...question, form: CHECK }), /answered 400$/u);
  await assert.rejects(groq(refused("[]")).ai.ask(question), /answered 400$/u); // no other form does that
});

test("a model rests as long as Groq says, and the others can still be asked", async () => {
  const { ai, pass } = groq(new Response("", { status: 429, headers: { "retry-after": "12.5" } }), new Response("", { status: 503 }));
  await assert.rejects(ai.ask(question), /429/u);
  pass(12_000);
  assert.deepEqual([ai.canAsk("openai/small"), ai.canAsk("openai/big")], [false, true]);
  pass(1_000);
  assert.equal(ai.canAsk("openai/small"), true);
  await assert.rejects(ai.ask(question), /503/u);
  assert.equal(ai.canAsk("openai/small"), false);
  pass(16_000);
  assert.equal(ai.canAsk("openai/small"), true);
});

test("the real free limits are read from Groq's answers", async () => {
  const { ai } = groq(reply({ danger: "fine" }, { "x-ratelimit-limit-requests": "100", "x-ratelimit-remaining-requests": "97" }));
  await ai.ask(question);
  assert.deepEqual(ai.limits, { "openai/small": { most: 100, left: 97 } });
  assert.deepEqual(["2m59.56s", "850ms", "12", "1h2m", ""].map(duration), [179_560, 850, 12_000, 3_720_000, 0]);
});
