import assert from "node:assert/strict";
import { test } from "node:test";
import { addTo } from "../shared/add.js";
import { cut, notice } from "../server/notice.js";
import { person } from "../server/person.js";

const FEMI = person("Femi");
const TYPED = ["i owe femi 40k and i keep avoiding him", "sorry i disappeared", "i was ashamed"];
const PIECES = cut(TYPED);
const MESSAGE = "sorry i disappeared. i still owe you the 40k. can i pay you 10k a month?";
const RIGHT = { "i owe femi 40k": "yes", "sorry i disappeared": "yes", "i was ashamed": "no" };
/** What an AI would say about each piece: "yes", "no" or "unsure", or more than that. */
const answers = (all, pieces = PIECES) => pieces.map((words, i) => ({ n: i + 1, says: "", kind: "fine", there: "unsure", ...(typeof all[words] === "string" ? { there: all[words] } : all[words]) }));
const look = (all, more = {}) => notice({ typed: TYPED, pieces: PIECES, message: MESSAGE, who: FEMI, found: answers(all), ask: 3, ...more });

test("what they typed is cut into pieces, and every piece is exactly as they typed it", () => {
  assert.deepEqual(PIECES, ["i owe femi 40k", "sorry i disappeared", "i was ashamed"]); // "i keep avoiding him" is over now
  assert.deepEqual(cut(["thank you for the bed and the rice", "i was broke and too proud to say it"]), ["thank you for the bed and the rice", "i was broke and too proud to say it"]);
  assert.deepEqual(cut(["I didn’t come,  because i was scard.\nOk"]), ["I didn’t come", "i was scard"]);
  assert.deepEqual(cut(["i never thanked my aunt", "i have to tell my boss", "i didnt reply to ada", "i keep putting it off"]), []);
  assert.deepEqual(cut(["hi", "  ", "?!", "no"]), []);
  const long = "word ".repeat(200);
  for (const typed of [["a and b and c d"], [long], ["one two. ".repeat(50)], ["ẹ kú àárọ̀ ma, mo dúpẹ́"]]) for (const piece of cut(typed)) assert.ok(typed.join(" ").replace(/\s+/gu, " ").includes(piece), piece);
});

test("he shows their own words with ticks, and asks about the one that is missing", () => {
  assert.deepEqual(look(RIGHT), {
    list: [{ words: "i owe femi 40k", there: true }, { words: "sorry i disappeared", there: true }, { words: "i was ashamed", there: false }],
    missing: "i was ashamed",
    complete: false,
  });
});

test("if everything is in the message, it is complete", () => {
  const all = look({ ...RIGHT, "i was ashamed": "yes" }, { message: `${MESSAGE} i was so ashamed` });
  assert.deepEqual([all.list.length, all.missing, all.complete], [3, "", true]);
});

test("he never says that it's all there only because an AI says so", () => {
  const all = { ...RIGHT, "i was ashamed": "yes" };
  assert.equal(look(all).complete, false); // no word about it in the message
  assert.equal(look(all, { message: `${MESSAGE} i felt so bad` }).complete, true); // another word for the same feeling
  const many = Array.from({ length: 10 }, (_, i) => `thank you for the ${["rice", "bed", "lift", "book", "song", "bread", "phone", "shoes", "soup", "walk"][i]}`);
  const pieces = cut(many);
  assert.equal(notice({ typed: many, pieces, message: many.join(". "), who: FEMI, found: answers(Object.fromEntries(pieces.map((words) => [words, "yes"])), pieces), ask: 0 }).complete, false); // perhaps there was more than he can compare
});

test("no wrong tick: the AI and the message have to agree", () => {
  const shown = (all) => look(all).list.map(({ words }) => words);
  assert.deepEqual(shown({ "i was ashamed": "yes" }), []); // the AI says yes, and nothing in the message says so
  assert.deepEqual(shown({ "i owe femi 40k": "no" }), []); // the AI says no, and the message has these words
  assert.equal(look({ "i was ashamed": "no" }, { ask: 0 }).missing, "i was ashamed"); // a feeling counts, also if the AI doesn't choose one
  const facts = cut(["i lost your umbrella", "i kept quiet", "it was raining"]);
  assert.deepEqual(notice({ typed: facts, pieces: facts, message: "hello", who: FEMI, found: answers({ "i lost your umbrella": "no", "i kept quiet": "no", "it was raining": "no" }, facts), ask: 2 }).list, []); // facts are their business
  assert.equal(look({ ...RIGHT, "i was ashamed": "unsure" }).complete, false); // then he doesn't say that it's all there
  assert.deepEqual(look({}, { found: [{ n: 99, there: "yes", kind: "fine" }, { n: "1" }, {}] }).list, []); // a broken form
});

test("never a secret, a lie, an insult, a threat, or somebody else, also if the AI has missed it", () => {
  const harmful = [
    "nobody knows i lost the money", "i am pregnant", "i lied about the car", "the truth is i was home", "i made it up", "he is so stupid", "i hate his face", "i will expose you",
    "my wife was very angry", "she told me everything", "i told my friends", "Tunde saw it too", "i slept with somebody", "i was sick that week", "i dont know how to start", "please dont tell anybody", "i was arrested",
  ];
  for (const words of harmful) {
    const pieces = cut([words]);
    assert.ok(pieces.length, words);
    assert.deepEqual(notice({ typed: [words], pieces, message: "hello, how are you?", who: FEMI, found: answers({ [pieces[0]]: "no" }, pieces), ask: 1 }).list, [], words);
  }
  for (const kind of ["secret", "lie", "insult", "threat", "somebody else", "small talk"]) assert.deepEqual(look({ "i was ashamed": { there: "no", kind } }).list, [], kind);
});

test("a feeling that belongs to a secret, a lie, a threat or somebody else is not asked about either", () => {
  const texts = [
    "i feel so ashamed because i lost all my money on betting", "i got fired and im so embarrassed", "i said i was sick but i lied and i feel guilty", "i feel angry. i will destroy his car",
    "my husband shouted at me before we came and i felt sad", "i felt so small when my boss laughed",
  ];
  for (const text of texts) {
    const pieces = cut([text]);
    for (const feeling of pieces) assert.equal(notice({ typed: [text], pieces, message: "hello, how are you?", who: FEMI, found: answers(Object.fromEntries(pieces.map((words) => [words, "no"])), pieces), ask: pieces.indexOf(feeling) + 1 }).missing, "", text);
  }
  const pieces = cut(["i took it and i felt bad about it"]); // here only the AI can know
  assert.equal(notice({ typed: ["i took it and i felt bad about it"], pieces, message: "hello", who: FEMI, found: [{ n: 1, there: "no", kind: "secret" }, { n: 2, there: "no", kind: "fine" }], ask: 2 }).missing, "");
});

test("at most five lines, and only one of them is a question", () => {
  const pieces = cut(["one apple pie", "two banana cakes", "three cherry tarts", "four lemon buns", "five mango drinks", "i felt proud", "i felt lonely"]);
  const found = pieces.map((words, i) => ({ n: i + 1, kind: "fine", there: i < 5 ? "yes" : "no" }));
  const seen = notice({ typed: pieces, pieces, message: "apple pie, banana cakes, cherry tarts, lemon buns, mango drinks: one two three four five", who: null, found, ask: 7 });
  assert.deepEqual([seen.list.length, seen.list.filter(({ there }) => !there).length, seen.missing], [5, 1, "i felt lonely"]);
});

test("“I'll add it” puts exactly their words at the end", () => {
  assert.equal(addTo("can i pay you 10k a month?", "i was ashamed"), "can i pay you 10k a month? i was ashamed");
  assert.equal(addTo("sorry i disappeared \n", "i was ashamed"), "sorry i disappeared. i was ashamed");
});

test("he asks about nothing if anything in the visit is hidden or could hurt, also if the AI finds it fine", () => {
  const all = (typed, who, message = "hello") => {
    const pieces = cut(typed);
    return notice({ typed, pieces, message, who: person(who), found: pieces.map((_, i) => ({ n: i + 1, says: "", there: "no", kind: "fine" })), ask: 0 }).missing;
  };
  for (const [who, ...typed] of [ // the first three are from our test with forty stories. There he asked
    ["brother", "sorry about the wine", "i told him it was the cat haha and i feel guilty"],
    ["flatmate", "my flatmate thinks i am moving out for work", "i just cant stand living here any more but i will not say that", "i feel sad"],
    ["mum", "the baby is fine", "but tunde is never home and i feel lonely"],
    ["Kemi", "i feel relieved", "i was scared"], ["Ben", "he would only worry", "i was scared"], ["aunt", "i am not going to tell her", "i felt ashamed"], ["Ola", "i dont love him any more", "i was afraid"],
    ["boss", "i said i was sick", "i was ashamed"], ["dad", "he doesnt need to know", "i was scared"],
  ]) assert.equal(all(typed, who), "", typed.join(" / "));
  for (const [asks, who, ...typed] of [
    ["now im proud of you", "Zainab", "i was jealous for a week. now im proud of you"], ["i was afraid", "Tomi", "tomi asked me out and i said i need time", "i was afraid"],
    ["i wish i could", "Ola", "i wish i could and i will be jealous of the photos"], ["i felt safe there when nepa took light", "Mr Bello", "i felt safe there when nepa took light"],
    ["i dey fear say you go vex", "Sola", "i dey fear say you go vex"], ["sunday was sad without you", "Ada", "sunday was sad without you"],
  ]) assert.equal(all(typed, who), asks);
  assert.equal(all(["i regret it"], "Chioma", "Chioma, I'm sorry about what happened"), ""); // a sorry says that already
  assert.equal(all(["i was ashamed"], "Femi", "sorry i disappeared"), "i was ashamed"); // but not this
});
