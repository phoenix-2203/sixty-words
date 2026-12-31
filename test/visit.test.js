import assert from "node:assert/strict";
import { test } from "node:test";
import * as LINES from "../friend/lines.js";
import { LETTERS } from "../friend/letters.js";
import { person } from "../server/person.js";
import { KEPT, LONGEST_TEXT, Visit, clean } from "../friend/visit.js";
import { countWords } from "../shared/words.js";

const first = () => 0; // always takes the first line of a list
const last = () => 0.999;
const texts = (visit) => visit.lines.map(({ he, you }) => he ?? `> ${you}`);
const his = (visit) => visit.lines.filter(({ he }) => he).map(({ he }) => he);

/** A visit in which somebody has told him this, and he knows who it is for. */
function talking({ text = "i never thanked my aunt", who = person("aunt"), ...about } = {}) {
  const visit = new Visit();
  visit.hears(text);
  visit.learn({ who, kind: "say", serious: false, ...about });
  return visit;
}

test("every word that he says is gone from his sixty, and the visitor's words cost nothing", () => {
  const visit = talking();
  assert.equal(visit.left, 60);
  visit.answer();
  assert.deepEqual(texts(visit), ["> i never thanked my aunt", "What would you say if it was easy?"]);
  assert.equal(visit.left, 52);
  visit.hears("a very long answer ".repeat(20));
  assert.equal(visit.left, 52);
});

test("two questions at most, then he turns them to the real person", () => {
  const visit = talking();
  visit.answer();
  visit.hears("that i still think about the beans");
  visit.answer({ question: "Does she know?" }, first);
  assert.equal(visit.phase, "talk");
  visit.hears("no");
  visit.answer({ question: "Why not?" }, first);
  assert.equal(visit.phase, "write");
  assert.deepEqual(texts(visit).filter((line) => !line.startsWith(">")), ["What would you say if it was easy?", "Does she know?", "Don't tell me. Tell your aunt."]);
});

test("if he doesn't know who it is for, he asks for the person first", () => {
  const visit = talking({ text: "im so sorry about saturday", who: null });
  visit.answer();
  assert.equal(texts(visit).at(-1), LINES.WHO);
  visit.hears("femi");
  visit.learn({ who: person("femi"), serious: false });
  visit.answer();
  assert.equal(texts(visit).at(-1), LINES.EASY);
  visit.hears("that i was tired");
  visit.answer({ question: "What happened?" }, first);
  assert.equal(texts(visit).at(-1), "Don't tell me. Tell Femi."); // two questions were asked
});

test("each kind of first text has its own first question", () => {
  const asks = (kind, who = null) => { const visit = talking({ kind, who }); visit.answer(); return texts(visit).at(-1); };
  assert.equal(asks("nothing"), LINES.NOTHING);
  assert.equal(asks("alone"), LINES.ALONE);
  assert.equal(asks("other"), LINES.OTHER);
  assert.equal(asks("news"), LINES.WHO);
  assert.equal(asks("news", person("mum")), LINES.NEWS);
  assert.equal(asks("say"), LINES.WHO);
});

test("a name that nobody knows is no reason to stop", () => {
  const visit = talking({ who: null });
  visit.answer();
  visit.hears("idk");
  visit.answer({}, first);
  assert.equal(visit.phase, "write");
  assert.equal(texts(visit).at(-1), "Write it anyway. The name can wait.");
});

test("he refuses to write it, and never says the same no twice", () => {
  const visit = talking();
  visit.answer();
  visit.turn(first);
  const before = visit.left;
  visit.refuse(first);
  const no = texts(visit).at(-1);
  assert.equal(no, "No. I'd have to ask your name first. Your aunt wouldn't.");
  assert.equal(visit.left, before - countWords(no));
  for (let i = 0; i < 8; i++) visit.refuse(first);
  const said = texts(visit).filter((line) => !line.startsWith(">"));
  assert.equal(new Set(said).size, said.length);
  assert.ok(visit.left >= KEPT);
});

test("the first no turns them to the real person, and the third one is short", () => {
  for (const random of [first, () => 0.3, () => 0.5, () => 0.7, last]) {
    const visit = talking();
    visit.answer();
    visit.turn(random);
    visit.refuse(random);
    assert.match(texts(visit).at(-1), /your aunt|yours/iu);
    visit.refuse(random);
    visit.refuse(random);
    assert.ok(countWords(texts(visit).at(-1)) <= 3);
  }
});

test("his first no fits their story if there is a harmless thing in it, and only then", () => {
  const says = (about) => { const visit = talking(about); visit.answer(); visit.turn(first); visit.refuse(first); return texts(visit).at(-1); };
  assert.equal(says({ never: "held an umbrella" }), "No. I've never held an umbrella. Your aunt would notice.");
  assert.doesNotMatch(says({ never: "held an umbrella", serious: true }), /umbrella/u);
  assert.doesNotMatch(says({ never: "held an umbrella", unsure: true }), /umbrella/u);
  assert.doesNotMatch(says({ never: "held an umbrella", who: null }), /umbrella/u);
  const visit = talking({ never: "had a cat" });
  visit.hears("beans");
  visit.learn({ who: person("aunt"), never: "eaten beans" });
  visit.learn({ who: person("aunt") });
  assert.equal(visit.never, "eaten beans"); // the newest thing counts
});

test("a line that names his last words has the right number in it", () => {
  const visit = talking({ who: null });
  visit.answer();
  visit.turn(first);
  while (visit.refused < 30) {
    visit.refuse(() => 0.5);
    const number = texts(visit).at(-1).match(/have (\d+) words/u)?.[1];
    if (number) assert.equal(Number(number), visit.left);
  }
});

test("asked at once, he says no and still asks his question. Asked later, the paper is theirs", () => {
  const early = talking({ text: "write something nice for my aunt" });
  early.answer({ wantsHimTo: true }, first);
  assert.deepEqual(texts(early).slice(1), ["No. I'd have to ask your name first. Your aunt wouldn't.", LINES.EASY]);
  assert.equal(early.phase, "talk");
  early.hears("idk just write it");
  early.answer({ wantsHimTo: true }, first);
  assert.equal(early.phase, "write");
});

test("when it is serious he makes no jokes, and it never becomes light again", () => {
  const joking = [...LINES.REFUSALS.light, ...LINES.REFUSALS.again, ...LINES.REFUSALS.short, ...LINES.TURNS.light, ...LETTERS.light];
  for (const random of [first, () => 0.4, last]) {
    const visit = talking({ text: "my dad is in hospital and my aunt doesnt know", serious: true });
    visit.answer();
    visit.hears("that he asked for her");
    visit.learn({ who: person("aunt"), serious: false });
    visit.answer({}, random);
    for (let i = 0; i < 4; i++) visit.refuse(random);
    assert.equal(visit.serious, true);
    assert.ok(visit.used.every((line) => !joking.includes(line)), visit.used.join(" | "));
  }
});

test("if no AI has read it, he makes no jokes, and he may joke once one has", () => {
  const joking = [...LINES.REFUSALS.light.filter((line) => !LINES.REFUSALS.unsure.includes(line)), ...LINES.REFUSALS.again, ...LINES.REFUSALS.short, ...LINES.TURNS.light, ...LETTERS.light];
  const visit = talking({ unsure: true });
  visit.answer();
  visit.hears("thank you");
  visit.learn({ who: person("aunt"), unsure: true });
  visit.answer({}, first);
  for (let i = 0; i < 4; i++) visit.refuse(first);
  assert.ok(visit.used.every((line) => !joking.includes(line)), visit.used.join(" | "));
  visit.learn({ serious: false });
  assert.equal(visit.mayJoke, true);
});

test("danger or illness that only shows in an answer ends the jokes too", () => {
  const visit = talking();
  visit.answer();
  visit.hears("shes having the operation on monday");
  visit.learn({ who: person("aunt"), serious: true });
  visit.answer({}, first);
  assert.equal(texts(visit).at(-1), "Tell your aunt that. I'll wait.");
});

test("somebody who has died is asked about gently, and nobody has to write", () => {
  const visit = talking({ text: "my mum died and i never told her i got the job", who: null, gone: person("mum"), cannot: ["mum"], serious: true });
  visit.answer();
  assert.equal(texts(visit).at(-1), "Tell me about your mum.");
  visit.hears("she sang all the time");
  visit.learn({ gone: person("mum"), cannot: ["mum"], serious: true });
  visit.answer();
  assert.equal(texts(visit).at(-1), LINES.WHO_ELSE);
  visit.hears("nobody");
  visit.learn({ gone: person("mum"), cannot: ["mum"], serious: true });
  visit.answer();
  assert.deepEqual([visit.phase, texts(visit).at(-1)], ["listen", "I'm glad you told me."]);
  assert.match(visit.letter(first), /^This letter is for you/u);
});

test("somebody who died, or who must not get a message, is never the person", () => {
  const visit = talking({ who: person("mum"), gone: person("mum"), cannot: ["my mum"] });
  assert.equal(visit.who, null);
  const ex = talking({ who: person("ex"), cannot: ["ex"] });
  assert.equal(ex.who, null);
});

test("a sister who was also there does not take the aunt's place, but a new subject does", () => {
  const visit = talking();
  visit.hears("it was a tuesday");
  visit.learn({ who: person("sister"), serious: false });
  assert.equal(visit.who.label, "your aunt");
  visit.hears("actually its about my sister");
  visit.learn({ who: person("sister"), serious: false });
  assert.equal(visit.who.label, "your sister");
});

test("if the AI is down or slow he says so, and they can write", () => {
  const visit = talking();
  visit.answer();
  visit.hears("thank you");
  visit.answer({ thinks: false }, first);
  assert.deepEqual([visit.phase, texts(visit).at(-1)], ["write", "I can't think right now. Write it anyway."]);
});

test("the next friend has the last one's letter, and begins with the person", () => {
  const says = (name) => { const visit = new Visit(); visit.arrivesWith("Please ask how the brother is.", person(name)); return texts(visit)[0]; };
  assert.equal(says("femi"), "How is Femi?");
  assert.equal(says("your brother"), "How is your brother?");
  assert.equal(says("parents"), "How are your parents?");
  const visit = new Visit();
  visit.arrivesWith("Ask how Femi is. ".repeat(100), person("femi"));
  visit.hears("he wrote back");
  assert.equal(visit.talk, "THE FRIEND SAID:\nHow is Femi?\n\nTHEIR ANSWER:\nhe wrote back"); // no AI reads the letter: one of them took it for a goodbye
  assert.ok(visit.before.length <= 600);
  const nobody = new Visit();
  nobody.arrivesWith("a letter", null);
  assert.deepEqual([nobody.lines, nobody.before], [[], ""]);
});

/** Somebody has come back, and told him how it went. */
const back = (went, text = "ok") => { const visit = new Visit(); visit.arrivesWith("Ask how Femi is.", person("femi")); visit.hears(text); visit.hearsHowItWent(went); return visit; };

test("they come back and tell him how it went: he is glad and short, and has words for another message", () => {
  const good = back("good", "he laughed. we are fine");
  assert.deepEqual(his(good), ["How is Femi?", "Good. I had nothing to do with it.", "I still have words for another message."]);
  assert.deepEqual([good.phase, good.offersMore, good.who, good.left], ["talk", true, null, 42]);
  assert.deepEqual(["waiting", "unsent"].map((went) => back(went).who.label), ["Femi", "Femi"]); // it may still be about him
  assert.deepEqual(his(back("unclear")).slice(1), ["I still have words for another message."]);
});

test("if it went badly he makes no joke, asks for nothing and listens", () => {
  const visit = back("bad", "he blocked me");
  assert.deepEqual([texts(visit).at(-1), visit.phase, visit.mayJoke, visit.offersMore], ["I'm sorry. You still said it.", "listen", false, false]);
  visit.thanks(first);
  assert.equal(texts(visit).at(-1), "I'm glad you told me.");
  assert.equal(countWords(visit.letter(first)), visit.left);
});

test("another message after that is a new talk, and nothing of the last one is mixed into it", () => {
  const visit = back("good", "he laughed");
  visit.hears("i need to say no to my boss");
  assert.equal(visit.talk, "THEIR FIRST TEXT:\ni need to say no to my boss");
  visit.learn({ who: person("boss"), serious: false });
  visit.answer({}, first);
  assert.deepEqual([texts(visit).at(-1), visit.who.label, visit.asksTheEasyOne, visit.offersMore], ["What would you say if it was easy?", "your boss", true, false]);
});

test("no other message: he keeps his words, and they can still change their mind", () => {
  for (const no of ["no", "No.", "nope", "that's all", "no thanks", "not today", "I'm good", "nothing else", "thank you, bye", "not for now"]) {
    const visit = back("good");
    visit.hears(no);
    visit.answer({}, first);
    assert.deepEqual([texts(visit).at(-1), visit.phase, visit.offersMore], ["Good. Then I'll keep them.", "talk", true], no);
  }
  const visit = back("good");
  visit.hears("no to my boss, he wants me on sunday");
  visit.learn({ who: person("boss"), serious: false });
  visit.answer({}, first);
  assert.equal(texts(visit).at(-1), "What would you say if it was easy?");
});

test("his letter has exactly the words that he has left, for every number and every name", () => {
  const names = ["Femi", "Mr Bello", "aunt", "the girl from Spanish class", "parents", "best friend's older sister"];
  for (const [kind, list] of Object.entries(LETTERS)) {
    for (const name of kind === "nobody" ? ["aunt"] : names) {
      for (let said = 3; said <= 60 - KEPT; said++) {
        const visit = talking({ who: person(name), serious: kind === "serious" });
        if (kind === "nobody") visit.who = null;
        if (kind === "forYou") visit.phase = "listen";
        visit.lines.push({ he: "word ".repeat(said).trim() });
        for (let i = 0; i < list.length; i++) {
          const letter = visit.letter(() => i / list.length);
          assert.equal(countWords(letter), 60 - said, `${kind}, ${name}, ${60 - said}: ${letter}`);
          assert.doesNotMatch(letter, /[[\]{}]| {2}/u);
        }
      }
    }
  }
});

test("a letter to the next friend asks about the person, and never repeats what was told", () => {
  const visit = talking({ text: "i owe femi 40k and i said it was the bank", who: person("femi") });
  visit.answer();
  for (const random of [first, () => 0.5, last]) {
    const letter = visit.letter(random);
    assert.match(letter, /ask how Femi is/iu);
    assert.doesNotMatch(letter, /40k|bank|owe/u);
  }
  assert.match(talking({ who: person("parents") }).letter(first), /ask how the parents are/iu);
});

test("he can always afford to stop: ten words stay for the letter", () => {
  const visit = talking();
  visit.lines.push({ he: "word ".repeat(49).trim() });
  assert.equal(visit.say("Two words."), false);
  assert.equal(visit.say("One."), true);
  assert.equal(visit.left, KEPT);
});

test("“He wrote none of this” is only claimed when it is true", () => {
  const visit = talking();
  visit.answer();
  visit.turn(first);
  visit.refuse(first);
  assert.equal(visit.hasHisWords("Aunty, I still think about the beans. Thank you."), false);
  assert.equal(visit.hasHisWords("I never asked for your name"), false); // three words in a row can happen to anybody
  assert.equal(visit.hasHisWords("What would you say, if it was EASY"), true);
});

test("a visit survives being written down and read again", () => {
  const visit = talking();
  visit.answer();
  const again = Visit.from(JSON.parse(JSON.stringify(visit)));
  assert.deepEqual([again.left, again.phase, again.talk], [visit.left, visit.phase, visit.talk]);
  again.hears("ok");
  again.answer({}, first);
  assert.equal(again.phase, "write");
});

test("what they type is cleaned, and never longer than the page allows", () => {
  assert.equal(clean("  hi\u0000\tthere\r\n\nyou \u202e "), "hi there\n\nyou");
  assert.equal(clean("x".repeat(5000)).length, LONGEST_TEXT);
  for (const nothing of [undefined, null, 7, {}, "   \n "]) assert.equal(clean(nothing), "");
});
