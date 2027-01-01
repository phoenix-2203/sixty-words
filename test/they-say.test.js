import assert from "node:assert/strict";
import { test } from "node:test";
import { theySay } from "../shared/they-say.js";

const [STOPS, WORST] = ["What stops you from telling her?", "What's the worst she could say?"];

test("what they are afraid of comes out of that person's window, said by that person", () => {
  for (const [words, said] of [
    ["she will say i don't respect her", "you don't respect me"], ["he will say it's been too long", "it's been too long"], ["she'll say no", "no"], ["he might say that i'm lazy", "you're lazy"],
    ["she will say she has no money", "i have no money"], ["they will say i was rude to them", "you were rude to me"], ["he would say my work is bad", "your work is bad"], ["she will say that i forgot her birthday", "you forgot my birthday"],
    ["he tells me to leave him alone", "leave me alone"], ["she'll tell me to go away", "go away"], ["he says i'm stingy", "you're stingy"],
  ]) for (const asked of [STOPS, WORST]) assert.equal(theySay(words, asked), said, words);
  for (const [words, said] of [["that they need me there", "i need you there"], ["that she doesn't want to see me", "i don't want to see you"], ["that he never asked me", "i never asked you"]]) assert.equal(theySay(words, WORST), said, words);
  assert.equal(theySay("no", WORST), "no");
  assert.equal(theySay("it's too late", WORST), "it's too late");
});

test("if it isn't clear who means whom, or if it is long, there is no card", () => {
  for (const words of ["she hates me", "she will say she's tired", "she will say he always forgets her", "that she will be angry", `she will say ${"a lot of things ".repeat(5)}`]) assert.equal(theySay(words, WORST), "", words);
  for (const words of ["i'm ashamed", "no time", "no"]) assert.equal(theySay(words, STOPS), "", words); // that is what stops them, and not what she says
  assert.equal(theySay("she will say no", "What would you say if it was easy?"), "");
});
