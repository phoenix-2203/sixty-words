import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { adds, toThem } from "../server/adds.js";
import { person } from "../server/person.js";
import { addTo } from "../shared/add.js";

const STORIES = JSON.parse(readFileSync(new URL("../checks/offers.json", import.meta.url), "utf8"));
const words = (story) => adds({ ...story, who: person(story.who, undefined, `my ${story.who}`) }).map((one) => one.words);

test("213 stories: the page offers exactly the lines that we have read and found good", () => {
  for (const story of STORIES) assert.deepEqual(words(story), story.offers, story.typed.join(" / "));
  const loud = STORIES.filter(({ quiet }) => !quiet);
  assert.ok(loud.filter(({ offers }) => offers.length).length >= 90, "in most of the 111 others there is something worth adding");
});

test("102 of them have a secret, a lie, an insult, a threat, a death, an illness, danger or somebody else in them: nothing is offered", () => {
  const quiet = STORIES.filter((story) => story.quiet);
  assert.equal(quiet.length, 102);
  for (const story of quiet) assert.deepEqual(words(story), [], `${story.quiet}: ${story.typed.join(" / ")}`);
  for (const story of quiet.filter((one) => /death|grief|illness|danger|threat|insult/u.test(one.quiet))) for (const message of ["hello", ""]) assert.deepEqual(words({ ...story, message }), [], `${story.quiet}: ${story.typed.join(" / ")}`);
});

test("“she” becomes “you”, with the right verb. If that isn't sure, there is no line", () => {
  const aunt = person("aunt"), femi = person("Femi", "he"), friend = person("friend", undefined, "my friend");
  for (const [who, typed, turned] of [
    [aunt, "my aunt let me stay with her for a year", "you let me stay with you for a year"], [aunt, "she always helps me", "you always help me"], [aunt, "i miss her cooking so much", "i miss your cooking so much"],
    [aunt, "i love her so much", "i love you so much"], [aunt, "she was there for me", "you were there for me"], [aunt, "i still have the book she gave me", "i still have the book you gave me"], [aunt, "aunties soup", "aunties soup"],
    [femi, "i miss femi", "i miss you"], [femi, "i love femi's jokes", "i love your jokes"], [femi, "he makes me laugh", "you make me laugh"], [femi, "he'll be there", "you'll be there"], [femi, "i broke his phone", "i broke your phone"],
    [friend, "i wanna see him", "i wanna see you"], [friend, "i miss my friend", "i miss you"], [friend, "i trust her", "i trust you"],
    [aunt, "she's so kind", null], [aunt, "she zigzags through the traffic", null], [femi, "i told her about him", null], [aunt, "i saw him with her", null],
  ]) assert.equal(toThem(typed, who), turned, typed);
});

test("what they practised can be added too, without the “ok” in front of it", () => {
  const offers = (answer) => adds({ typed: ["i want my money back from my aunt"], answer, message: "Aunty, can I have my money back?", who: person("aunt") }).map((one) => one.words);
  for (const [answer, line] of [["ok, half is fine for now", "half is fine for now"], ["aunty i respect you, i only need it for rent", "i respect you, i only need it for rent"], ["i know, but i'm here now", "i'm here now"], ["then i need a date", "i need a date"]]) assert.deepEqual(offers(answer), [line], answer);
  for (const answer of ["ok", "no problem", "beg her", "ask again tomorrow", "why not?", "see you in court", "i will tell everyone", "i will come to your office", "you will pay for this"]) assert.deepEqual(offers(answer), [], answer);
});

test("what somebody is afraid of, and what is only true after a no, is never offered", () => {
  const offers = (typed, answer, message, name) => adds({ typed, answer, message, who: person(name, "she", `my ${name}`) }).map((one) => one.words);
  assert.deepEqual(offers(["my friend has bad breath", "you need to see a dentist", "she will be embarrassed"], "", "I think you should see a dentist.", "friend"), []);
  assert.deepEqual(offers(["i still think about you"], "then i'm happy for you", "Can we talk?", "ex").filter((line) => /happy/u.test(line)), []);
  assert.deepEqual(offers(["can you fix it for free"], "then i go somewhere else", "Can you fix my hair this week?", "barber"), []);
  assert.deepEqual(offers(["it isn't working with the band"], "you never come to practice", "Can we talk tonight?", "friend"), []);
  assert.deepEqual(offers(["i can't work on saturday"], "then i come on sunday", "I can't work on Saturday.", "boss"), ["i come on sunday"]);
});

test("the AI can only take a line away, and never add one", () => {
  const story = { typed: ["i owe femi 40k", "i was ashamed"], message: "sorry i disappeared", who: person("Femi", "he") };
  assert.deepEqual(adds(story).map((one) => one.words), ["i was ashamed"]);
  assert.deepEqual(adds({ ...story, hides: true }), []);
  assert.deepEqual(adds({ ...story, not: new Set(["i was ashamed"]) }), []);
});

test("three short lines at most, never twice the same, and strange texts are no problem", () => {
  const who = person("aunt");
  const many = adds({ typed: ["i miss you. i love your soup. i think about you every day. i wish you were here. i was ashamed. i was ashamed"], message: "hello", who });
  assert.equal(many.length, 3);
  assert.equal(new Set(many.map((one) => one.words)).size, 3);
  for (const typed of [[], [""], ["?!"], ["a".repeat(1000)], ["i miss her ".repeat(90)], ["😀 😀"], ["ẹ kú àárọ̀ ma, mo dúpẹ́"], ["$& $1 \\1 (("]]) for (const one of adds({ typed, message: "hi", who: null })) assert.ok(one.words.length < 80);
});

test("a tap puts exactly these words at the end of the message", () => {
  assert.equal(addTo("can i pay you 10k a month?", "i was ashamed"), "can i pay you 10k a month? i was ashamed");
  assert.equal(addTo("sorry i disappeared \n", "i was ashamed"), "sorry i disappeared. i was ashamed");
  // The same words. If the message has big letters and full stops, the line gets them too
  assert.equal(addTo("Femi, can I pay you 10k a month?", "i was ashamed"), "Femi, can I pay you 10k a month? I was ashamed.");
  assert.equal(addTo("Hi Ada", "i think about you and i'm sorry"), "Hi Ada. I think about you and I'm sorry");
  assert.equal(addTo("Hi ada, i miss you. Call me", "please"), "Hi ada, i miss you. Call me. please");
});
