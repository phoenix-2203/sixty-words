// The rules of one visit: what he says, what every word costs him, and what comes next.
// No network and no clock in here.
//
// A visit can be written down as JSON and read again, because the only place where it is kept is a file
// on the friend's own computer (main.js). Deleting that computer deletes the visit.
//
//   talk    he asks a few short questions: what would they say, and what stops them?
//   write   they write to the real person. He only refuses to do it for them
//   listen  they can't tell the person, so they tell him
//   done    he has written his letter

import * as LINES from "./lines.js";
import { LETTERS } from "./letters.js";
import { areMany, hello } from "../shared/hello.js";
import { couldHurt } from "../shared/harm.js";
import { hasHisWords } from "../shared/his-words.js";
import { SHEET, countWords, isToThem } from "../shared/words.js";
import { fit } from "./fit.js";
import { asksBack, isAboutOther, isEmpty, isFeeling, isShort, obstacle, saysNothing, saysWhy, saysYes, stopsAsking, wantsToKnow, wouldHurt } from "./stops.js";

export const KEPT = 10; // words that he keeps for his letter, whatever happens
export const MOST_QUESTIONS = 2; // that need an AI to pick them
const MOST_AT_ALL = 6; // with the ones about what stops them
export const LONGEST_TEXT = 1000; // characters. The page shows this end before anybody gets there
const LONGEST_LETTER = 600; // characters. Sixty words are far below that

const { ABOUT_THEM, ALL_THERE, ALONE, ASKED, CANT_THINK, EASY, ENDS, HOW_LONG, KEEPS_THEM, KNOW, MIRROR, MORE, NOTHING, OTHER, REFUSALS, SECOND, STAYS, STOPS, THEN, THEN_TELL_ME, TOLD_ME, TURNS, WENT, WHO, WHO_ELSE, WORST } = LINES;
const FOR_A_NAME = [WHO, NOTHING, ALONE, OTHER, WHO_ELSE];
const PRONOUNS = { he: "him", she: "her", they: "them" };
/** Of the questions that an AI can pick, these look for something that makes a warm message better. After them he asks what stops them. */
const DETAILS = ["remember", "after", "reminded", "noticed", "like", "miss"];
/** The answers to these are between them and him. They don't belong into the message. */
const BETWEEN_US = [WORST, THEN, MIRROR, HOW_LONG, KNOW];

const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);

/** "i never told her", "didnt say", "nevr thankd": then he doesn't ask if they have told her. */
const TOLD_ALREADY = /\b(?:ne?ve?r|did ?n'?t|have ?n'?t|not|no|without|ever|already)\b.{0,24}\b(?:t[eo]ld?|sa[iy]d?|than\w*|greet\w*|ask\w*|admit\w*|confess\w*)/u;
const SAID_WHY = /\b(?:asham\w*|embarrass\w*|scared|afraid|fear|shy|proud|lazy|busy|because|coz|cuz|cos|bcos|forgot|broke|no money|didn'?t know how|angry)\b/u;
const TALKED_ALREADY = /\b(?:talk\w*|spok\w*|speak\w*|seen|saw|met|call\w*|reply|replie[sd]|wrote|write|last (?:time|week|month|year|night)|yesterday|today)\b/u;

/** "that she saved me", "sorry for the noise": an answer to "What would you say if it was easy?" */
const WOULD_SAY = /^\W*(?:that|thank\w*|th?t|sorr?y|i|i'm|im|you|he|she|they|we|it|its|it's|how|please|pls|just)\b/u;

const NO = ["no", "nope", "nah", "none", "nothing", "not", "all", "done", "bye", "goodbye", "thanks", "thank", "i'm", "im"];
const AROUND_NO = [...NO, "now", "today", "really", "that's", "thats", "it", "good", "fine", "you", "else", "for", "ok", "okay"];
/** "no", "that's all", "nothing for now, thanks", "I'm good" */
const saysNo = (text) => {
  const words = text.toLowerCase().replace(/[’`]/gu, "'").match(/[\p{L}']+/gu) ?? [];
  return words.length < 6 && words.every((word) => AROUND_NO.includes(word)) && words.some((word) => NO.includes(word));
};

export class Visit {
  before = ""; // the letter from the last friend. It is why he begins with "How is Femi?"
  lines = []; // the talk in order: { he: "..." } or { you: "..." }
  from = 0; // the first line that is about the message of today. Before that, they told him how the last one went
  used = []; // which of his handwritten lines he has said
  who = null; // the person it is for: { label: "your brother", word: "he" }. Null as long as nobody knows
  gone = null; // somebody who has died: { label, word }
  kind = "say"; // say, nothing, alone, other
  serious = false; // death, danger or illness. Then he makes no jokes. It never goes back to false
  unsure = false; // no AI knows if it is serious. Then he makes no jokes either
  unread = false; // no AI has read it for danger. Then the link to real people stands right above the box
  afraid = false; // of that person, not of an answer. Then the link stands there too
  phase = "talk";
  questions = 0;
  refused = 0;
  plan = null; // { fear, answer }: what could come back, and what they would say then. Both in their own words
  looked = false; // he has read the message next to what they told him. He does that only once

  static from(json) {
    return Object.assign(new Visit(), json);
  }

  // ---- his words ----

  /** How many of his sixty words are left. */
  get left() {
    return SHEET - this.lines.reduce((sum, { he }) => sum + (he ? countWords(he) : 0), 0);
  }

  /** Puts the person and the numbers into a line. For the next friend, "your brother" becomes "their brother". */
  fill(line, { toTheNext = false } = {}) {
    const { label, word } = this.who ?? this.gone ?? { label: "that person", word: "they" };
    const who = toTheNext ? label.replace(/^your /u, "their ") : label;
    const words = { who, Who: capital(who), he: word, him: PRONOUNS[word], Does: word === "they" ? "Do" : "Does", does: word === "they" ? "do" : "does", Do: areMany(label) ? "Do" : "Does", is: areMany(label) ? "are" : "is", gone: this.gone?.label ?? "them", words: String(countWords(this.easyAnswer)) };
    const text = line.replace(/\{(\w+)\}/gu, (all, key) => words[key] ?? all);
    return text.replace("{n}", String(this.left - countWords(text)));
  }

  canSay(line) {
    return countWords(this.fill(line)) <= this.left - KEPT;
  }

  /** He says a line, and its words are gone. False if he has to save them. */
  say(line) {
    if (!line || !this.canSay(line)) return false;
    this.used.push(line);
    this.lines.push({ he: this.fill(line) });
    return true;
  }

  /** One of these lines that he hasn't said yet. */
  #oneOf(list, random) {
    const free = list.filter((line) => !this.used.includes(line) && this.canSay(line) && (this.who || !/\{who\}/iu.test(line)));
    return free[Math.floor(random() * free.length)];
  }

  // ---- what he learns ----

  /** toHim: they try to make him write it. That is not for the person, so he doesn't look for it in the message. */
  hears(text, { toHim = false } = {}) {
    const asked = this.lines.at(-1)?.he ? this.used.at(-1) : null;
    const aside = BETWEEN_US.includes(asked) || (asked === STOPS && (!isFeeling(text) || ["kind", "told"].includes(obstacle(text)))); // "i don't want to hurt him", "she will be embarrassed"
    this.lines.push({ you: text, ...(toHim && { toHim }), ...(aside && { aside }) });
    this.#learnsTheWord(text);
  }

  /** "My friend" can be a she or a he. Often their answers say it: "i wanna see him". Not if they mention somebody else. */
  #learnsTheWord(text) {
    if (this.who?.word !== "they" || areMany(this.who.label) || /\bmy \p{L}+/iu.test(text)) return;
    const [she, he] = [/\b(?:she|her|hers)\b/iu, /\b(?:he|him|his)\b/iu].map((words) => words.test(text));
    if (she !== he) this.who = { ...this.who, word: she ? "she" : "he" };
  }

  /** What they would say if it was easy, if that is something to say to the person. Some say it when he only asks for a name. */
  get easyAnswer() {
    const asked = this.lines.findLastIndex(({ he }) => he === EASY || (!this.who && FOR_A_NAME.includes(he)));
    const said = asked < 0 ? "" : this.lines[asked + 1]?.you ?? "";
    return countWords(said) > 2 && isToThem(said) ? said : "";
  }

  /** What somebody found out about the talk so far: an AI, or the plain rules in person.js. */
  learn({ who = null, gone = null, cannot = [], kind, serious, unsure = false, unread = false }) {
    const last = (this.lines.findLast(({ you }) => you)?.you ?? "").toLowerCase();
    const mustNot = ({ label }) => cannot.some((name) => sameName(name, label));
    this.gone = gone ?? this.gone;
    if (this.who && (mustNot(this.who) || (gone && sameName(gone.label, this.who.label)))) this.who = null;
    // Somebody new only counts if they were named just now. A sister who was also there doesn't take the brother's place.
    if (who && !mustNot(who) && !this.lines.findLast(({ you }) => you)?.aside && (!this.who || nameOf(who.label).some((part) => last.includes(part)))) this.who = who;
    if (this.questions === 0 && kind) this.kind = kind;
    this.serious ||= Boolean(serious);
    Object.assign(this, { unsure: unsure || (unread && this.unsure), unread }); // no AI has read the story yet
  }

  get mayJoke() {
    return !this.serious && !this.unsure;
  }

  /** They corrected the name on the paper. If it's still the same one, he also keeps if it is a he or a she. */
  rename(who) {
    if (who?.label !== this.who?.label) this.who = who ?? this.who;
  }

  /** The talk as the small models read it. The last friend's letter is not in it: one of them took it for a goodbye. */
  get talk() {
    return this.lines.slice(this.from).map(({ he, you }, i) => (he ? `THE FRIEND SAID:\n${he}` : `${i ? "THEIR ANSWER" : "THEIR FIRST TEXT"}:\n${you}`)).join("\n\n");
  }

  // ---- what he says ----

  /** The next friend has a letter from the last one, and nothing else. It says who to ask about, so he begins with that person. */
  arrivesWith(letter, who) {
    if (!who) return;
    this.who = who;
    this.before = clean(letter).slice(0, LONGEST_LETTER);
    this.say(hello(who));
  }

  /** They have answered. went: good, waiting, unsent, bad, or heard if nobody knows. */
  hearsHowItWent(went) {
    this.say(WENT[went]);
    if (went === "bad") return void Object.assign(this, { serious: true, phase: "listen" });
    if (went === "unsent" && this.mayJoke) { // it's still the same message, so he helps with that one
      this.from = this.lines.length;
      return void this.ask(STOPS);
    }
    if (went !== "waiting" && went !== "unsent") this.who = null; // that story is over
    this.say(MORE);
    this.from = this.lines.length;
  }

  /** The next thing that they type begins something new. */
  get offersMore() {
    return this.phase === "talk" && [MORE, KEEPS_THEM].includes(this.used.at(-1)) && !this.lines.at(-1).you;
  }

  /** Is this the question on the table: what would you say if it was easy? Its answer is nearly the message. */
  get asksTheEasyOne() {
    return this.phase === "talk" && this.used.at(-1) === EASY && !this.lines.at(-1).you;
  }

  /** The next question that needs no AI. Null if there is none, or if he has asked enough. */
  get plainQuestion() {
    if (this.questions >= MOST_QUESTIONS) return null;
    if (this.who) return this.used.includes(EASY) || this.used.includes(STOPS) ? null : EASY;
    if (this.gone) return this.used.includes(ABOUT_THEM) ? WHO_ELSE : ABOUT_THEM;
    if (this.askedForAName) return this.used.includes(EASY) || this.serious || countWords(this.lines.findLast(({ you }) => you)?.you ?? "") < 4 || this.easyAnswer ? null : EASY;
    return ({ nothing: NOTHING, alone: ALONE, other: OTHER }[this.kind] ?? WHO);
  }

  get askedForAName() {
    return FOR_A_NAME.some((line) => this.used.includes(line));
  }

  /** He has asked for a name just now. Only then a few words like "ada" are one. */
  get asksForAName() {
    return FOR_A_NAME.includes(this.used.at(-1)) && !this.who;
  }

  /** Is there room for a second question, one that an AI picks for exactly this talk? */
  get wantsAnother() {
    return Boolean(this.who) && !this.plainQuestion && this.questions < MOST_QUESTIONS;
  }

  /**
   * The second question: the one that an AI has picked, if it may be asked today. Otherwise one that nearly always fits.
   * Null if they have told him that already.
   */
  secondQuestion(picked) {
    const typed = this.lines.slice(this.from).filter(({ you }) => you).map(({ you }) => you.toLowerCase());
    const has = (words) => typed.some((text) => words.test(text));
    const known = { told: has(TOLD_ALREADY), stopped: has(SAID_WHY), talked: has(TALKED_ALREADY) };
    const [line, , gentle] = SECOND[picked] ?? [];
    if (line && !known[picked] && (gentle || !this.serious)) return line;
    const whatTheyWouldSay = this.used.at(-1) === EASY && countWords(typed.at(-1) ?? "") > 2 && WOULD_SAY.test(typed.at(-1));
    if (whatTheyWouldSay && !this.serious && !known.told) return SECOND.told[0];
    return known.talked ? null : SECOND.talked[0];
  }

  ask(question) {
    if (!this.say(question)) return false;
    this.questions++;
    return true;
  }

  /**
   * What he says after he has heard something.
   * wantsHimTo: they asked him to write it. question: the name of the one in SECOND that an AI has picked.
   * thinks: false if the AI is down or too slow
   */
  answer({ wantsHimTo = false, question = null, thinks = true } = {}, random = Math.random) {
    if (this.used.at(-1) === MORE && saysNo(this.lines.at(-1).you)) {
      this.say(KEEPS_THEM);
      this.from = this.lines.length;
      return;
    }
    if (wantsHimTo) {
      this.refuse(random);
      if (this.who && this.questions > 0) return void (this.phase = "write"); // he has said no, and the paper is theirs
    }
    if (this.plainQuestion && this.ask(this.plainQuestion)) return;
    if (this.digs) return void this.#dig(question, random);
    if (this.wantsAnother && !thinks) return void this.cantThink();
    if (this.wantsAnother && this.ask(this.secondQuestion(question))) return;
    this.turn(random);
  }

  /**
   * May he go on and ask what stops them? Only if he knows who it is for, or what they want to say, and not on a serious day.
   * That is also every day on which only our own small AI can read, and isn't sure.
   */
  get digs() {
    return Boolean(this.who || (!this.gone && this.easyAnswer)) && !this.serious && this.questions < MOST_AT_ALL;
  }

  /** Is what comes next only an answer? Then an AI has read their story before, or he is past the questions that need one. */
  get follows() {
    return Boolean(this.who) && !this.serious && !this.offersMore && (!this.unread || this.questions >= MOST_QUESTIONS);
  }

  /** What stops them? He goes where their answer leads, and every way ends at the person. */
  #dig(picked, random) {
    const last = this.lines.at(-1).you;
    const asked = this.used.at(-1);
    if (couldHurt(last)) return this.#follow("them", random);
    if (obstacle(last) === "enough" && !([EASY, THEN].includes(asked) && stopsAsking(last))) return this.turn(random, 1); // "i can write that myself"
    const ends = (line) => this.#end(line, random);
    const asks = (line) => this.ask(line) || this.turn(random);
    if (asksBack(last) && BETWEEN_US.concat(STOPS).includes(asked) && !this.used.includes(ASKED) && this.say(ASKED)) return asked === STOPS ? asks(WORST) : this.turn(random);
    if (asked === STOPS) return this.#follow(isAboutOther(last, this.who?.label) && ["told", "kind"].includes(obstacle(last)) ? "fear" : obstacle(last), random);
    if (asked === WORST) return isEmpty(last) ? ends(ENDS.nothing) : asks(obstacle(last) === "kind" && !this.used.includes(KNOW) ? KNOW : THEN);
    if (asked === THEN) {
      if (wouldHurt(last)) return ends(ENDS.hurt);
      if (saysNothing(last)) return ends(ENDS.knows);
      this.plan = { fear: this.lines.at(-3)?.you ?? "", answer: last };
      return ends(ENDS.answer);
    }
    if (asked === MIRROR) return saysYes(last) === false ? ends(ENDS.mirror) : saysYes(last) ? asks(HOW_LONG) : this.turn(random);
    if (asked === KNOW) return wantsToKnow(last) === false ? ends(ENDS.silence) : wantsToKnow(last) ? ends(ENDS.wouldKnow) : this.turn(random);
    if (asked === HOW_LONG) return ends(isShort(last) ? ENDS.shorter : ENDS.longer);
    if (asked === EASY && DETAILS.includes(picked) && this.ask(SECOND[picked][0])) return;
    const why = this.typed.find(saysWhy);
    return why ? this.#follow(obstacle(why), random) : asks(STOPS);
  }

  #follow(what, random) {
    if (what === "blocked") return this.listen();
    if (what === "them") Object.assign(this, { serious: true, afraid: true });
    const turn = { them: TURNS.afraid, contact: TURNS.contact }[what]?.[0];
    if (turn) return void (this.phase = "write", this.say(turn));
    const next = { kind: KNOW, told: THEN, late: this.easyAnswer ? MIRROR : WORST, fear: WORST }[what];
    if (next) return this.ask(next) || this.turn(random);
    if (what === "enough") return this.turn(random, 1);
    const end = what === "nothing" ? ENDS.nothing : this.easyAnswer ? ENDS[what] : null; // "start" and "time" need something that they have said
    return end ? this.#end(end, random) : this.turn(random);
  }

  /** One line that belongs to their answer, and then the person. */
  #end(line, random) {
    if (!this.say(line)) return this.turn(random);
    this.phase = "write";
    return this.say(TURNS.short[0]);
  }

  /**
   * He turns them round to the real person. From here on they write, and he doesn't.
   * careful: which line, if he makes no jokes. "Tell her that" doesn't fit after something that was only between them and him
   */
  turn(random = Math.random, careful = this.lines.findLast(({ you }) => you)?.aside ? 2 : 0) {
    if (!this.who && this.gone) return this.listen();
    this.phase = "write";
    const list = !this.who ? TURNS.nobody : this.mayJoke ? TURNS.light : TURNS.serious;
    return this.say(list[list === TURNS.serious ? careful : 0]) || this.say(this.#oneOf(list, random));
  }

  cantThink() {
    this.phase = "write";
    return this.say(CANT_THINK[0]);
  }

  /** They ask him to write it. He says no. If he has to save his words, he only shakes his head. */
  refuse(random = Math.random) {
    this.refused++;
    const { first, firstForNobody, again, serious, short, shortAndSerious } = REFUSALS;
    const saving = this.mayJoke ? short : shortAndSerious;
    const list = this.refused > 2 ? saving : !this.mayJoke ? serious : this.refused > 1 ? again : this.who ? first : firstForNobody;
    return this.say(this.#oneOf(list, random)) || this.say(this.#oneOf(saving, random));
  }

  /** Everything that they typed about the message of today. */
  get typed() {
    return this.lines.slice(this.from).filter(({ you, toHim, aside }) => you && !toHim && !aside).map(({ you }) => you);
  }

  /** He says nothing about their message: on a serious day, and if no AI has understood the story. */
  get isSilent() {
    return !this.mayJoke || this.unread;
  }

  /** He has read the message next to everything that they typed. complete: he is sure that nothing is missing */
  looksAtIt({ complete = false }) {
    this.looked = true;
    if (complete) this.say(ALL_THERE);
  }

  /** The person has died, is dangerous, or it just can't be said. Nobody asks why. */
  listen() {
    this.phase = "listen";
    return this.say(this.questions >= MOST_QUESTIONS && this.gone ? TOLD_ME[0] : THEN_TELL_ME);
  }

  thanks(random = Math.random) {
    return this.say(this.#oneOf(TOLD_ME, random));
  }

  keepsItHere() {
    return this.used.includes(STAYS) ? false : this.say(STAYS);
  }

  // ---- his letter ----

  /** All the words he has left: for the next friend, or for the visitor if they couldn't tell the person. */
  letter(random = Math.random) {
    const list = this.phase === "listen" ? LETTERS.forYou : !this.who ? LETTERS.nobody : this.mayJoke ? LETTERS.light : LETTERS.serious;
    const from = Math.floor(random() * list.length);
    for (let i = 0; i < list.length; i++) {
      const letter = fit(this.fill(list[(from + i) % list.length], { toTheNext: this.phase !== "listen" }), this.left);
      if (letter) return letter;
    }
    throw new Error(`no letter has ${this.left} words`);
  }

  /** True if the message holds some of his own words. Then the page must not say that he wrote none of it. */
  hasHisWords(message) {
    return hasHisWords(message, this.lines.filter(({ he }) => he).map(({ he }) => he));
  }
}

const nameOf = (label) => label.toLowerCase().replace(/^(your|the) /u, "").split(" ").filter((part) => part.length > 2 || label.length < 4);
const sameName = (a, b) => {
  const [one, two] = [a, b].map((name) => name.toLowerCase().replace(/^(my|your|the) /u, "").trim());
  return Boolean(one && two) && (one === two || ` ${one} `.includes(` ${two} `) || ` ${two} `.includes(` ${one} `));
};

/** Something that a visitor typed, ready to be used: nothing invisible in it, and never longer than the page allows. */
export const clean = (text) => (typeof text === "string" ? text : "").replace(/\t/gu, " ").replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/gu, "").trim().slice(0, LONGEST_TEXT);
