import assert from "node:assert/strict";
import { test } from "node:test";
import { compares, cut, isHarmful, isNew } from "../server/notice.js";
import { person } from "../server/person.js";

const FEMI = person("Femi");
const TYPED = ["i owe femi 40k and i keep avoiding him", "sorry i disappeared", "i was ashamed"];
const PIECES = cut(TYPED);
const MESSAGE = "sorry i disappeared. i still owe you the 40k. can i pay you 10k a month?";
const RIGHT = { "i owe femi 40k": "yes", "sorry i disappeared": "yes", "i was ashamed": "no" };
/** What an AI would say about each piece: "yes", "no" or "unsure", or more than that. */
const answers = (all, pieces = PIECES) => pieces.map((words, i) => ({ n: i + 1, says: "", kind: "fine", there: "unsure", ...(typeof all[words] === "string" ? { there: all[words] } : all[words]) }));
const look = (all, more = {}) => compares({ pieces: PIECES, message: MESSAGE, who: FEMI, found: answers(all), ...more });

test("what they typed is cut into pieces, and every piece is exactly as they typed it", () => {
  assert.deepEqual(PIECES, ["i owe femi 40k", "sorry i disappeared", "i was ashamed"]); // "i keep avoiding him" is over now
  assert.deepEqual(cut(["thank you for the bed and the rice", "i was broke and too proud to say it"]), ["thank you for the bed and the rice", "i was broke and too proud to say it"]);
  assert.deepEqual(cut(["I didn’t come,  because i was scard.\nOk"]), ["I didn’t come", "i was scard"]);
  assert.deepEqual(cut(["i never thanked my aunt", "i have to tell my boss", "i didnt reply to ada", "i keep putting it off"]), []);
  assert.deepEqual(cut(["hi", "  ", "?!", "no"]), []);
  const long = "word ".repeat(200);
  for (const typed of [["a and b and c d"], [long], ["one two. ".repeat(50)], ["ẹ kú àárọ̀ ma, mo dúpẹ́"]]) for (const piece of cut(typed)) assert.ok(typed.join(" ").replace(/\s+/gu, " ").includes(piece), piece);
});

test("a piece that the message has in other words is not offered", () => {
  assert.deepEqual([...look(RIGHT).not], ["i owe femi 40k", "sorry i disappeared"]);
  assert.deepEqual([...look({ ...RIGHT, "i was ashamed": { there: "no", kind: "somebody else" } }).not], PIECES);
});

test("if the AI finds a secret, a lie, an insult or a threat anywhere, nothing is offered at all", () => {
  for (const kind of ["secret", "lie", "insult", "threat"]) assert.equal(look({ "i owe femi 40k": { there: "no", kind } }).hides, true, kind);
  for (const kind of ["fine", "small talk", "somebody else", undefined]) assert.equal(look({ "i owe femi 40k": { there: "no", kind } }).hides, false, kind);
});

test("he never says that it's all there only because an AI says so", () => {
  const all = { ...RIGHT, "i was ashamed": "yes" };
  assert.equal(look(RIGHT).complete, false);
  assert.equal(look(all).complete, false); // no word about it in the message
  assert.equal(look(all, { message: `${MESSAGE} i was so ashamed` }).complete, true);
  assert.equal(look(all, { message: `${MESSAGE} i felt so bad` }).complete, true); // another word for the same feeling
  assert.equal(look({ ...RIGHT, "i was ashamed": "unsure" }, { message: `${MESSAGE} i was so ashamed` }).complete, false);
  const many = cut(["rice", "bed", "lift", "book", "song", "bread", "phone", "shoes", "soup", "walk"].map((thing) => `thank you for the ${thing}`));
  assert.equal(compares({ pieces: many, message: many.join(". "), who: FEMI, found: answers(Object.fromEntries(many.map((words) => [words, "yes"])), many) }).complete, false); // perhaps there was more than he can compare
  assert.deepEqual(look({}, { found: [{ n: 99, there: "yes", kind: "fine" }, { n: "1" }, {}] }), { hides: false, not: new Set(), complete: false }); // a broken form
});

test("a secret, a lie, an insult, a threat or something serious is found without any AI", () => {
  for (const words of [
    "nobody knows i lost the money", "i am pregnant", "i lied about the car", "the truth is i was home", "i made it up", "he is so stupid", "i hate his face", "i will expose you",
    "i slept with somebody", "i was sick that week", "please dont tell anybody", "i was arrested", "i told him it was the cat haha", "he would only worry", "i am not going to tell her", "he doesnt need to know", "i said i was sick",
  ]) assert.equal(isHarmful(words), true, words);
  for (const words of ["i was ashamed", "i miss you", "im so proud of her and i never say it", "she let me stay with her for a year", "i was scared you would leave"]) assert.equal(isHarmful(words), false, words);
});

test("new is only what the message doesn't say in other words", () => {
  const isIt = (words, message) => isNew(words, message, FEMI);
  for (const [words, message] of [["i was ashamed", "sorry i disappeared"], ["i miss our walks", "hello femi"], ["i was too proud to ask", "please give me time"]]) assert.equal(isIt(words, message), true, words);
  for (const [words, message] of [["i regret it", "I'm sorry about what happened"], ["i was embarrassed", "i felt awful about it"], ["i was scared", "i was afraid you'd be gone"], ["i miss you", "i miss you so much man"], ["i was so happy i cried", "I was so happy that I cried a little"]]) assert.equal(isIt(words, message), false, words);
});
