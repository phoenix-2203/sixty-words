// What stops somebody from sending a message that they could write? He asks, and goes where the answer leads.
// Plain rules, no AI. They only choose between his handwritten lines, so a wrong guess is never worse than another question.

import { couldHurt } from "../shared/harm.js";

const plain = (text) => String(text).toLowerCase().replace(/[’`]/gu, "'");

const NOTHING = /^\W*(?:nothing(?: really| much)?|not much|no reason|none|no|nope)\W*$/u;
const DONT_KNOW = /^\W*(?:idk|dunno|i dunno|no idea|not sure|i (?:really |honestly )?(?:don'?t|do not) know)\W*$/u;
/** That person doesn't want to hear from them. Then he doesn't help them to write. */
const BLOCKED = /\bblocked\b|\b(?:told|asked|warned) me (?:not to|never to|to stop)\b/u;
/** Somebody who is afraid of a person, not of an answer. Then he doesn't go on asking. An AI reads every text for danger anyway. */
const OF_THEM = /\b(?:afraid|scared|frightened|terrified) of (?:him|her|them|my \p{L}+)\b(?!'s| (?:answer|reaction|respon\w+|repl\w+|say\w*|tell\w*|think\w*|judg\w*|opinion|laugh\w*|feeling\w*|refus\w*|reject\w*|being|getting|not|no)\b)/u;
/** No number, no address. */
const CONTACT = /\b(?:lost|deleted|changed|don'?t (?:have|know)|do not (?:have|know)|no) (?:her|his|their|the|my|a|any)? ?(?:new )?(?:number|contact|phone|address|e-?mail)s?\b|\bdon'?t know where (?:he|she|they)\b/u;
/** They say already what could come back: "she will be angry", "what if he says no", "she has no money" */
const TOLD = /\bwhat if (?:he|she|they|it|people|my \p{L}+)\b|\b(?:he|she|they|people|my \p{L}+) (?:will|would|might|may|could|won'?t|wouldn'?t|go|is going to|are going to|is gonna|has no|have no|has nothing|(?:doesn'?t|don'?t|does not|do not) have (?:it|money|the money|any|anything))\b|\b(?:he|she|they)'(?:ll|d)\b|\b(?:says?|saying|hearing) no\b|\b(?:reject|refus)\w*\b|\b(?:laugh|shout|yell)\w* at me\b|\bjudge\w* me\b/u;
const START = /\b(?:how|what|where) (?:to|do i|should i) (?:start|begin|say|put|write|word|phrase)\b|\b(?:right|good|no|the|find(?:ing)?(?: the)?) words?\b|\bwrong (?:thing|words?)\b/u;
/** It has been too long, they are ashamed, or the other one should begin. */
const LATE = /\b(?:late|so long|too long|long time|it'?s been|years?|months?|weeks?|ages|asham\w*|shame|guilt\w*|embarrass\w*|disappear\w*|ghost\w*|ignor\w*|awkward|weird|strange|pride|proud|ego|stubborn|started it|fault|(?:his|her|their) turn|should (?:apologi[sz]e|say sorry|call|come|write|text|be)|(?:he|she|they|me|i) first)\b/u;
const TIME = /\b(?:busy|time|lazy|laziness|later|tomorrow|forg[eo]t\w*|work(?:ing)?|procrastinat\w*|tired|asleep|sleeping|night|airtime|data|network|battery)\b/u;

/** @returns {"nothing" | "blocked" | "them" | "contact" | "start" | "told" | "late" | "time" | "fear"} */
export function obstacle(text) {
  const words = plain(text);
  if (couldHurt(words)) return "them";
  const kinds = { nothing: NOTHING, blocked: BLOCKED, them: OF_THEM, contact: CONTACT, start: START, told: TOLD, late: LATE, time: TIME };
  return Object.keys(kinds).find((kind) => kinds[kind].test(words)) ?? "fear";
}

/** "what should i do?", "do you think she will pay?": they ask him. */
export const asksBack = (text) => /\?\W*$/u.test(text) && /\b(?:do|would|can|could|should|are|have) you\b|\b(?:should|shall|must|can|do) i\b/u.test(plain(text)) && !/\bwhat if\b/u.test(plain(text));

/** Have they said already what stops them? Then he doesn't ask for it again. */
export const saysWhy = (text) => /\b(?:asham\w*|embarrass\w*|scared|afraid|nervous|shy|courage|awkward|too late|too long|(?:do|did) ?n[o']?t know how|don'?t know how)\b/u.test(plain(text));

/** "nothing", "idk": no real answer. */
export const isEmpty = (text) => NOTHING.test(plain(text)) || DONT_KNOW.test(plain(text));

/** "i'd cry", "i will keep quiet": what they would do, and nothing that they would say. */
export const saysNothing = (text) => isEmpty(text) || /^\W*(?:then )?(?:i(?:'?ll| will|'?d| would)? )?(?:just )?(?:cry|die|faint|run|hide|leave|disappear|(?:keep |stay |be )?(?:quiet|silent|silence)|say nothing|not say|hang up)\b/u.test(plain(text));

/** "no, i'd be happy" and "maybe a bit". Null if it is neither. */
export function saysYes(text) {
  const words = plain(text);
  if (/^\W*(?:no|nope|nah|never|of course not)\b|\bnot\b|\b(?:don'?t|wouldn'?t) (?:think|be|mind)\b|\b(?:happy|glad|relieved|touched|smile|laugh|cry|hug|forgive|understand|love it|surprised|shocked|fine|good|ok|okay|curious)\b/u.test(words)) return false;
  return /^\W*(?:yes|yeah|yep|yh|yea|maybe|probably|sure|definitely|of course|a (?:bit|little)|very|at first|i would|i'd)\W*$|^\W*(?:yes|yeah|yep|yh|yea|maybe|probably|sure|definitely|of course|a (?:bit|little)|at first)\b|\b(?:angry|mad|upset|annoyed|hurt|furious|vex\w*)\b/u.test(words) ? true : null;
}

/** "a day", "an hour or so". Not "forever". */
export const isShort = (text) => /\b(?:second|minute|hour|moment|day|night|weekend|bit|little|not long)s?\b/u.test(plain(text)) && !/\b(?:week|month|year|forever|always|ever|life|many)s?\b/u.test(plain(text));

/** A feeling belongs to their story, and perhaps into their message. "no time" is only between them and him. */
export const isFeeling = (text) => /\b(?:asham|embarrass|scared|afraid|fear|nervous|shy|proud|pride|miss|lov(?:e|ed)|guilt|sorry|sad|hurt|lonely|worried)\w*/u.test(plain(text));
