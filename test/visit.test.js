import assert from "node:assert/strict";
import { test } from "node:test";
import * as LINES from "../friend/lines.js";
import { obstacle } from "../friend/stops.js";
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

/** What he says from the first answer on, if somebody answers like this. picked: what an AI would ask next */
function goes(easy, answers, { picked = null, text = "i want my money back from my aunt", who = person("aunt"), ...about } = {}) {
  const visit = talking({ text, who, ...about });
  visit.answer();
  const from = his(visit).length;
  for (const words of [easy, ...answers]) {
    assert.equal(visit.phase, "talk", `he has stopped asking before "${words}"`);
    visit.hears(words);
    visit.answer({ question: picked }, first);
  }
  return Object.assign(visit, { went: his(visit).slice(from) });
}

test("he asks what stops them, and goes where their answer leads", () => {
  const MONEY = "can i have my money back";
  for (const [answers, said] of [
    [["no courage", "she doesn't have it", "half is fine for now"], ["What stops you from telling her?", "What's the worst she could say?", "And then you say?", "See? You have an answer.", "Tell your aunt."]],
    [["she will be angry", "sorry, i need it for rent"], ["What stops you from telling her?", "And then you say?", "See? You have an answer.", "Tell your aunt."]], // they have said the worst already
    [["it's been so long", "no"], ["What stops you from telling her?", "If she sent you this, would you be angry?", "Then why would she be?", "Tell your aunt."]],
    [["it's been so long", "yes", "maybe a day"], ["What stops you from telling her?", "If she sent you this, would you be angry?", "For how long?", "That's shorter than the waiting.", "Tell your aunt."]],
    [["it's been so long", "yes", "for years"], ["What stops you from telling her?", "If she sent you this, would you be angry?", "For how long?", "Then begin with sorry.", "Tell your aunt."]],
    [["she should apologise first", "i'd be surprised"], ["What stops you from telling her?", "If she sent you this, would you be angry?", "Then why would she be?", "Tell your aunt."]],
    [["my pride", "hm"], ["What stops you from telling her?", "If she sent you this, would you be angry?", "Don't tell me. Tell your aunt."]],
    [["what if i say the wrong thing"], ["What stops you from telling her?", "You've started already. It's on the paper.", "Tell your aunt."]],
    [["i lost her number"], ["What stops you from telling her?", "Write it first. Then find her."]],
    [["she will shout", "i'll keep quiet"], ["What stops you from telling her?", "And then you say?", "You know her. You'll think of something.", "Tell your aunt."]],
    [["she'll just go quiet", "id say ok and then cry in the car"], ["What stops you from telling her?", "And then you say?", "Then at least she'll know.", "Tell your aunt."]], // and that is no plan
    [["i can write that myself"], ["What stops you from telling her?", "Don't tell me. Tell your aunt."]],
    [["i'm scared of her answer", "idk"], ["What stops you from telling her?", "What's the worst she could say?", "Then nothing is in the way.", "Tell your aunt."]],
    [["it's been so long", "yes", "until tomorrow"], ["What stops you from telling her?", "If she sent you this, would you be angry?", "For how long?", "That's shorter than the waiting.", "Tell your aunt."]],
    [["i'm always busy"], ["What stops you from telling her?", "You've said it already, in 6 words.", "Tell your aunt."]],
    [["i don't know how to start"], ["What stops you from telling her?", "You've started already. It's on the paper.", "Tell your aunt."]],
    [["nothing"], ["What stops you from telling her?", "Then nothing is in the way.", "Tell your aunt."]],
    [["idk", "nothing really"], ["What stops you from telling her?", "What's the worst she could say?", "Then nothing is in the way.", "Tell your aunt."]],
    [["do you think she will pay?", "no", "ok"], ["What stops you from telling her?", "I don't know her. You do.", "What's the worst she could say?", "And then you say?", "See? You have an answer.", "Tell your aunt."]], // "no" is the worst that most people can think of
    [["nothing, i just dont know how she will react", "she will shout", "she will shout more"], ["What stops you from telling her?", "What's the worst she could say?", "And then you say?", "You know her. You'll think of something.", "Tell your aunt."]],
    [["i don't want to hurt her", "yes, i would"], ["What stops you from telling her?", "If it was you, would you want to know?", "Then she does too.", "Tell your aunt."]], // it's kind, and a no still needs to be said
    [["she's so nice", "no, i'd hate it"], ["What stops you from telling her?", "If it was you, would you want to know?", "Waiting hurts longer.", "Tell your aunt."]],
    [["i feel bad for her", "hm"], ["What stops you from telling her?", "If it was you, would you want to know?", "Don't tell me. Tell your aunt."]],
    [["no courage", "she will be hurt", "sure"], ["What stops you from telling her?", "What's the worst she could say?", "If it was you, would you want to know?", "Then she does too.", "Tell your aunt."]],
    [["stop asking me"], ["What stops you from telling her?", "Don't tell me. Tell your aunt."]],
    [["nothing, i'm ready"], ["What stops you from telling her?", "Don't tell me. Tell your aunt."]],
  ]) {
    const visit = goes(MONEY, answers);
    assert.deepEqual([visit.went, visit.phase], [said, "write"], answers.join(" / "));
  }
  assert.deepEqual(goes(MONEY, ["fear", "that she says no", "idk"]).went.slice(-2), ["You know her. You'll think of something.", "Tell your aunt."]);
});

test("a warm message gets a better detail first. Then he asks what stops them", () => {
  const visit = goes("thank you for the bed and the rice", ["the rice on sunday nights", "no time"], { picked: "remember", text: "my aunt let me stay with her" });
  assert.deepEqual(visit.went, ["What do you remember most?", "What stops you from telling her?", "You've said it already, in 8 words.", "Tell your aunt."]);
});

test("if they have said already what stops them, he doesn't ask for it", () => {
  assert.deepEqual(goes("sorry i disappeared", ["no"], { text: "i owe femi 40k and i'm ashamed", who: person("Femi", "he") }).went, ["If he sent you this, would you be angry?", "Then why would he be?", "Tell Femi."]);
});

test("if they don't know how to say it, that isn't what stops them: he still asks", () => {
  const visit = goes("i'm not interested", ["he's really nice", "yeah i guess"], { text: "this guy at work asked me out and i dont know how to say no", who: person("guy", "he", "this guy") });
  assert.deepEqual(visit.went, ["What stops you from telling him?", "If it was you, would you want to know?", "Then he does too.", "Tell the guy."]);
});

test("no name, but something to say: he goes on all the same, and what comes later names nobody", () => {
  const visit = new Visit();
  for (const words of ["i want to quit the choir", "i should have told them long ago"]) { visit.hears(words); visit.answer({}, first); }
  assert.equal(his(visit).at(-1), "What would you say if it was easy?");
  for (const words of ["i'm leaving the choir", "no courage", "we need you", "i need the sundays for my kids"]) { visit.hears(words); visit.learn({ who: /my kids/u.test(words) ? person("kids") : null }); visit.answer({}, first); }
  assert.deepEqual([his(visit).slice(-2), visit.who], [["See? You have an answer.", "Tell that person."], null]);
});

test("“please stop asking me” is for the grandma, and “my brother will be angry” is no answer of hers", () => {
  const grandma = { text: "my grandma keeps asking when i will marry", who: person("grandma") };
  const talk = talking(grandma);
  talk.answer({}, first);
  for (const words of ["please stop asking me", "my brother will be angry"]) { talk.hears(words); talk.answer({}, first); }
  assert.deepEqual(his(talk).slice(-2), ["What stops you from telling her?", "What's the worst she could say?"]);
  talk.hears("stop asking"); // now it is for him
  talk.answer({}, first);
  assert.equal(talk.phase, "write");
});

test("“no, i'd want the truth” is a yes", () => {
  const visit = talking({ text: "how do i tell my friend she has bad breath", who: person("friend", "she") });
  visit.answer({}, first);
  for (const words of ["you need to see a dentist", "she will be embarrassed", "no i'd want the truth"]) { visit.hears(words); visit.answer({}, first); }
  assert.deepEqual(his(visit).slice(-3), ["If it was you, would you want to know?", "Then she does too.", "Tell your friend."]);
});

test("a longer answer is never taken for a name: only the one right after he has asked for it", () => {
  const visit = new Visit();
  visit.hears("i want to tell somebody something");
  visit.answer();
  assert.ok(visit.asksForAName);
  visit.hears("i just want to say no thank you");
  visit.answer();
  assert.ok(!visit.asksForAName, his(visit).at(-1));
});

test("he learns from their answers if a friend is a she or a he, and a name on the paper doesn't change that", () => {
  const visit = goes("i love you as a friend", ["i will lose him"], { text: "my friend proposed to me", who: person("friend") });
  assert.equal(his(visit).at(-1), "What's the worst he could say?");
  visit.rename(person("your friend"));
  assert.equal(visit.who.word, "he");
  visit.rename(person("Tolu"));
  assert.deepEqual(visit.who, { label: "Tolu", word: "they" });
  const other = goes("i love you as a friend", ["my mum says she is wrong for me"], { text: "my friend proposed to me", who: person("friend") });
  assert.equal(other.who.word, "they"); // that "she" can be their mum
});

test("what is between them and him never belongs to the message, but a feeling does", () => {
  const visit = goes("can i have my money back", ["no courage", "she doesn't have it", "half is fine for now"]);
  assert.deepEqual(visit.typed, ["i want my money back from my aunt", "can i have my money back"]);
  assert.deepEqual(visit.plan, { fear: "she doesn't have it", answer: "half is fine for now" });
  assert.deepEqual(goes("sorry i disappeared", ["i was ashamed", "no"]).typed.at(-1), "i was ashamed");
  assert.equal(goes("can i have my money back", ["she'll say no", "then i cry"]).plan, null);
  assert.deepEqual(goes("i only see you as a friend", ["i don't want to hurt her", "yes, i would"]).typed.at(-1), "i only see you as a friend");
  assert.deepEqual(goes("can i not just write it myself", []).went, ["Don't tell me. Tell your aunt."]);
});

test("he doesn't dig on a serious day, or if somebody is afraid of a person", () => {
  const serious = goes("that i'm here for her", ["last week"], { serious: true });
  assert.deepEqual(serious.went, ["When did you last talk?", "Tell your aunt that. I'll wait."]);
  assert.deepEqual(goes("can i have my phone back", ["i'm scared of him"], { who: person("husband") }).went, ["What stops you from telling him?", "You don't have to tell him."]);
  // And from then on it is a serious day: no jokes, nothing in bold, and the page shows the way to real people.
  const scared = goes("can i have my phone back", ["i'm scared of him"], { who: person("husband") });
  assert.deepEqual([scared.phase, scared.afraid, scared.serious, scared.isSilent], ["write", true, true, true]);
  // The same if they say what he could do to them, as an answer to any question.
  for (const answers of [["he will beat me"], ["no courage", "he'll slap me"], ["no courage", "that it's over", "then he hits me"]]) assert.equal(goes("i want to leave", answers, { who: person("husband") }).went.at(-1), "You don't have to tell him.", answers.join(" / "));
  // Somebody who doesn't want to hear from them: he doesn't help to write to her.
  const blocked = goes("can i have my money back", ["she blocked me"]);
  assert.deepEqual([blocked.went, blocked.phase], [["What stops you from telling her?", "Then tell me."], "listen"]);
});

test("the plain rules know what is in the way, and words that only look like it don't fool them", () => {
  const ways = {
    nothing: ["nothing", "nothing really", "no", "none"],
    time: ["no time", "i'm always busy", "i keep forgetting", "i forgot", "too much work", "lazy", "i'm tired", "no airtime"],
    late: ["it's been so long", "my pride", "i'm ashamed", "she should call first", "she never writes first", "it's my fault", "it's awkward"],
    told: ["she will be angry", "what if he says no", "she'd laugh", "he has no money", "rejection", "she go vex"],
    start: ["i don't know how to start", "i can't find the words", "what if i say the wrong thing"],
    kind: ["i don't want to hurt her", "he will be sad", "she's a nice person", "i feel bad for him", "it will break his heart", "i don't want to let her down", "he has been good to me"],
    fear: ["no courage", "i'm shy", "i'm scared of her answer", "maybe she forgot me", "we work together", "last time she cried", "we fought last night", "i'm tired of asking", "i don't know how she will react", "she helped me before", "idk", "i don't want a fight", "i don't have enough money"],
    contact: ["i lost her number", "i don't have his contact"],
    blocked: ["she blocked me", "he told me not to write"],
    them: ["i'm scared of him", "he will slap me"],
    enough: ["stop asking", "enough", "i'm ready", "i'll just write it", "i can write that myself", "i dont need you for that"],
  };
  for (const [way, texts] of Object.entries(ways)) for (const text of texts) assert.equal(obstacle(text), way, text);
});

test("whatever they answer, every way ends at the person, and his letter still fits", () => {
  const ANSWERS = ["no courage", "she will say no", "it's too late", "no time", "idk", "nothing", "no", "yes", "a day", "forever", "i don't know how to start", "pride", "ok", "she has no money", "half now", "?"];
  let seed = 7;
  const random = () => { seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648; return seed / 2_147_483_648; };
  for (let i = 0; i < 3000; i++) {
    const visit = talking({ who: person(["aunt", "parents", "Femi"][i % 3]) });
    visit.answer();
    for (let n = 0; visit.phase === "talk"; n++) {
      assert.ok(n < 7, texts(visit).join(" / "));
      visit.hears(ANSWERS[Math.floor(random() * ANSWERS.length)]);
      visit.answer({ question: ["remember", "stopped", "miss", null][Math.floor(random() * 4)] }, random);
    }
    assert.equal(visit.phase, "write");
    assert.match(his(visit).at(-1), /ell (?:your aunt|your parents|Femi)\.$/u);
    assert.doesNotMatch(his(visit).join(" "), /\{|\}|undefined|, in 0 words/u);
    assert.ok(visit.left >= KEPT && countWords(visit.letter(random)) === visit.left);
  }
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
  assert.equal(texts(visit).at(-1), "What stops you from telling them?");
});

test("each kind of first text has its own first question", () => {
  const asks = (kind, who = null) => { const visit = talking({ kind, who }); visit.answer(); return texts(visit).at(-1); };
  assert.equal(asks("nothing"), LINES.NOTHING);
  assert.equal(asks("alone"), LINES.ALONE);
  assert.equal(asks("other"), LINES.OTHER);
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
  assert.equal(no, `I have ${visit.left} words left. Your aunt would know they were mine.`);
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
    assert.match(texts(visit).at(-1), /^I have \d\d words left\. Your aunt would know they were mine\.$/u); // the clearest one, always
    visit.refuse(random);
    assert.ok(LINES.REFUSALS.again.includes(visit.used.at(-1)));
    visit.refuse(random);
    assert.ok(countWords(texts(visit).at(-1)) <= 3);
  }
});

test("if he doesn't know who it is for, the first no is clear too", () => {
  const visit = talking({ who: null });
  visit.answer();
  visit.turn(first);
  visit.refuse(last);
  assert.match(texts(visit).at(-1), /^No\. I only have \d\d words, and they all sound like me\.$/u);
});

test("no line of his is ever made out of their story: a thank you can be a goodbye", () => {
  const all = JSON.stringify([LINES.REFUSALS, LINES.TURNS, LINES.WENT]);
  assert.deepEqual([...new Set([...all.matchAll(/\{(\w+)\}/gu)].map(([, name]) => name))].sort(), ["Who", "him", "n", "who"]); // only the person, and how many words he has
  assert.doesNotMatch(all, /gone in|goodbye|last (?:word|day)/iu);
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
  assert.deepEqual(texts(early).slice(1), ["I have 48 words left. Your aunt would know they were mine.", LINES.EASY]);
  assert.equal(early.phase, "talk");
  early.hears("idk just write it");
  early.answer({ wantsHimTo: true }, first);
  assert.equal(early.phase, "write");
});

test("when it is serious he makes no jokes, and it never becomes light again", () => {
  const joking = [...LINES.REFUSALS.first, ...LINES.REFUSALS.firstForNobody, ...LINES.REFUSALS.again, ...LINES.REFUSALS.short, ...LINES.TURNS.light, ...LETTERS.light];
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
  const joking = [...LINES.REFUSALS.first, ...LINES.REFUSALS.firstForNobody, ...LINES.REFUSALS.again, ...LINES.REFUSALS.short, ...LINES.TURNS.light, ...LETTERS.light];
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
  assert.equal(texts(visit).at(-1), "When did you last talk?");
  visit.hears("at christmas");
  visit.answer({}, first);
  assert.equal(texts(visit).at(-1), "Tell your aunt that. I'll wait.");
});

test("on a serious day, if no AI picks a question, he asks one that nearly always fits, and never what they have told him", () => {
  const second = (text, answer) => { const visit = talking({ text, serious: true }); visit.answer(); visit.hears(answer); visit.answer({}, first); return his(visit).at(-1); };
  assert.equal(second("my aunt is ill", "that im scared too"), "When did you last talk?");
  assert.equal(second("we havent talked since the house was sold. my aunt is ill now", "that i was wrong"), "Tell your aunt that. I'll wait.");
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

test("if no AI answers, he still asks what stops them, but makes no jokes. On a serious day he says that he can't think, and they can write", () => {
  const blind = (serious) => {
    const visit = talking();
    visit.answer();
    visit.hears("thank you for the bed");
    visit.learn({ serious, unsure: true, unread: true });
    visit.answer({ thinks: false }, first);
    return visit;
  };
  assert.deepEqual([blind(true).phase, his(blind(true)).at(-1)], ["write", "I can't think right now. Write it anyway."]);
  const visit = blind(false);
  assert.deepEqual([visit.phase, his(visit).at(-1), visit.follows], ["talk", "What stops you from telling her?", true]);
  visit.hears("my pride");
  visit.learn({ serious: false, unread: true }); // still nobody has read the story itself
  assert.deepEqual([visit.mayJoke, visit.isSilent], [false, true]);
  visit.answer({}, first);
  visit.hears("hm");
  visit.learn({ serious: false, unread: true });
  visit.answer({}, first);
  assert.equal(his(visit).at(-1), "Take your time. Then tell your aunt.");
  const later = blind(false);
  later.hears("my pride");
  later.learn({ serious: false }); // now an AI has read all of it
  assert.equal(later.mayJoke, true);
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
  assert.deepEqual(his(good), ["How is Femi?", "Good. That was all you.", "I still have words for another message."]);
  assert.deepEqual([good.phase, good.offersMore, good.who, good.left], ["talk", true, null, 45]);
  assert.equal(back("waiting").who.label, "Femi"); // it may still be about him
  assert.deepEqual(his(back("unclear")).slice(1), ["I still have words for another message."]);
});

test("they haven't sent it: he helps with exactly that message", () => {
  const visit = back("unsent", "still in my drafts");
  assert.deepEqual([his(visit), visit.who.label, visit.offersMore, visit.typed], [["How is Femi?", "That's fine. It's still yours.", "What stops you from telling them?"], "Femi", false, []]);
  visit.hears("no courage");
  visit.answer({}, first);
  assert.equal(his(visit).at(-1), "What's the worst they could say?");
  visit.hears("that he hates me");
  visit.answer({}, first);
  visit.hears("then i know it at least");
  visit.answer({}, first);
  assert.deepEqual([his(visit).slice(-2), visit.phase], [["See? You have an answer.", "Tell Femi."], "write"]);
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
  assert.match(talking({ who: person("parents") }).letter(first), /ask how their parents are/iu);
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
  assert.equal(again.questions, 2);
  const later = Visit.from(JSON.parse(JSON.stringify(again)));
  later.hears("it's too late");
  later.answer({}, first);
  assert.equal(his(later).at(-1), "What's the worst she could say?");
});

test("what they type is cleaned, and never longer than the page allows", () => {
  assert.equal(clean("  hi\u0000\tthere\r\n\nyou \u202e "), "hi there\n\nyou");
  assert.equal(clean("x".repeat(5000)).length, LONGEST_TEXT);
  for (const nothing of [undefined, null, 7, {}, "   \n "]) assert.equal(clean(nothing), "");
});

test("about a death or an illness he asks only the gentle ones, whatever an AI picks", () => {
  const visit = talking({ text: "my friend lost her baby", serious: true });
  visit.answer();
  visit.hears("that im here");
  visit.answer({ question: "remember" }, first);
  assert.equal(his(visit).at(-1), "When did you last talk?");
  const again = Visit.from({ ...JSON.parse(JSON.stringify(visit)), lines: visit.lines.slice(0, -1), used: visit.used.slice(0, -1), questions: 1 });
  again.answer({ question: "know" }, first);
  assert.equal(his(again).at(-1), "Does she know that?");
});

test("his questions fit one person and more than one", () => {
  const asks = (text, who, question) => { const visit = talking({ text, who, serious: true }); visit.answer(); visit.hears("hm"); visit.answer({ question }, first); return his(visit).at(-1); };
  assert.equal(asks("i never thanked my parents", person("parents"), "know"), "Do they know that?");
  assert.equal(asks("i owe femi 40k", person("Femi", "he"), "a question that nobody wrote"), "When did you last talk?");
  assert.equal(asks("i never told my mum that i left the job", person("mum"), "told"), "When did you last talk?"); // they have just said it
  const many = goes("thank you for everything", ["it's been years", "no"], { who: person("parents"), text: "i never thanked my parents" });
  assert.deepEqual(many.went, ["What stops you from telling them?", "If they sent you this, would you be angry?", "Then why would they be?", "Tell your parents."]);
  assert.equal(goes("sorry", ["i'm afraid"], { who: person("Femi", "he") }).went.at(-1), "What's the worst he could say?");
});
