import assert from "node:assert/strict";
import { test } from "node:test";
import { inBoth, standsOut, weighs } from "../shared/both.js";
import { hisWordsIn } from "../shared/his-words.js";

const underlined = (pieces) => pieces.filter(({ both }) => both).map(({ text }) => text);
const whole = (pieces) => pieces.map(({ text }) => text).join("");

test("your own words that are in your message are underlined on both papers", () => {
  const typed = ["i owe femi 40k and i keep avoiding him", "sorry i disappeared", "i was ashamed"];
  const message = "Sorry I disappeared. I was ashamed about the 40k. Can I pay you 10k a month?";
  const both = inBoth(typed, message);
  assert.deepEqual(both.typed.map(underlined), [["40k"], ["sorry i disappeared"], ["i was ashamed"]]);
  assert.deepEqual(underlined(both.message), ["Sorry I disappeared. I was ashamed", "40k."]);
  assert.deepEqual([both.typed.map(whole), whole(both.message)], [typed, message]); // nothing gets lost
});

test("little words alone are not underlined, and strange texts are no problem", () => {
  assert.deepEqual(underlined(inBoth(["i am here and it is what it was"], "it is and i am").message), []);
  assert.deepEqual(underlined(inBoth(["dad its in may. i want you there"], "Dad, please come. I want you there.").message), ["Dad,", "I want you there."]); // three in a row are your words, however small they are
  for (const [typed, message] of [[[], "hello"], [[""], ""], [["🙂 — ..."], "🙂 —"], [["a\nb  c"], "b  c\n\na"], [["ẹ kú àárọ̀ ma"], "Ẹ kú àárọ̀, ma!"]]) {
    const both = inBoth(typed, message);
    assert.deepEqual([both.typed.map(whole), whole(both.message)], [typed, message]);
  }
  assert.deepEqual(underlined(inBoth(["ẹ kú àárọ̀ ma"], "Ẹ kú àárọ̀, ma!").message), ["Ẹ kú àárọ̀, ma!"]);
  const long = "word ".repeat(500);
  assert.ok(whole(inBoth([long, long], long).message) === long);
});

test("a line that stands out is exactly the one that you typed, and nothing gets lost", () => {
  const bold = (pieces) => pieces.filter(({ out }) => out).map(({ text }) => text);
  assert.deepEqual(bold(standsOut("i was ashamed", ["i was ashamed"])), ["i was ashamed"]);
  assert.deepEqual(bold(standsOut("i passed and  i was so\nproud that day. ok", ["i was so proud that day"])), ["i was so\nproud that day"]);
  for (const [text, lines] of [["(why?) i miss you*", ["i miss you*"]], ["a.b", ["a+b"]], ["one two", ["three"]], ["", ["x"]], ["one two three", ["one two", "two three"]], ["hello", []], ["hello", [" "]]]) {
    const pieces = standsOut(text, lines);
    assert.equal(whole(pieces), text);
    for (const line of bold(pieces)) assert.ok(lines.includes(line));
  }
});

test("the stamp says how many words of the message are really his", () => {
  const his = ["I have 31 words left. Femi would know they were mine."];
  assert.equal(hisWordsIn("sorry i disappeared", his), 0);
  assert.equal(hisWordsIn("sorry. femi would know they were mine, ok?", his), 6);
  assert.equal(hisWordsIn("femi would know", his), 0); // three in a row can be chance
});

test("only words that somebody would miss are shown as missing", () => {
  assert.equal(weighs("i was ashamed", "Femi"), true);
  assert.equal(weighs(" and i keep avoiding him", "Femi"), true);
  for (const nothing of ["i ", " and ", " femi ", "", "…"]) assert.equal(weighs(nothing, "Femi"), false, nothing);
  assert.equal(weighs("your brother", "your brother"), false);
});
