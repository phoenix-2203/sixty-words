// What stops somebody from sending a message that they could write? He asks, and goes where the answer leads.
// Plain rules, no AI. They only choose between his handwritten lines, so a wrong guess is never worse than another question.

import { couldHurt } from "../shared/harm.js";

const plain = (text) => String(text).toLowerCase().replace(/[’`]/gu, "'");

const NOTHING = /^\W*(?:nothing(?: really| much| at all)?|not much|not really|no reason|none)\W*$/u;
const NO = /^\W*(?:no+|nope|nah)\W*$/u;
/** They have had enough of his questions, or they are ready. */
const ENOUGH = /^\W*enough\W*$|\b(?:stop asking|that'?s enough|enough questions|too many questions|none of your business|not your business|skip (?:this|it)|let'?s go)\b|\b(?:i'?m|i am) ready\b|\b(?:let me|i'?ll|i will) (?:just )?(?:write|send|do|tell|say) (?:it|her|him|them)\b|\b(?:write|do|say|send|text|tell) (?:it |that |this |him |her |them )?(?:by )?myself\b|\bi don'?t need (?:you|this|help|your help)\b/u;
const DONT_KNOW = /^\W*(?:idk|dunno|i dunno|no idea|not sure|i (?:really |honestly )?(?:don'?t|do not) know)\W*$/u;
/** That person doesn't want to hear from them. Then he doesn't help them to write. */
const BLOCKED = /\bblocked\b|\b(?:told|asked|warned) me (?:not to|never to|to stop)\b/u;
/** Somebody who is afraid of a person, not of an answer. Then he doesn't go on asking. An AI reads every text for danger anyway. */
const OF_THEM = /\b(?:afraid|scared|frightened|terrified) of (?:him|her|them|my \p{L}+)\b(?!'s| (?:answer|reaction|respon\w+|repl\w+|say\w*|tell\w*|think\w*|judg\w*|opinion|laugh\w*|feeling\w*|refus\w*|reject\w*|being|getting|not|no)\b)/u;
/** No number, no address. */
const CONTACT = /\b(?:lost|deleted|changed|don'?t (?:have|know)|do not (?:have|know)|no) (?:her|his|their|the|my|a|any)? ?(?:new )?(?:number|contact|phone|address|e-?mail)s?\b|\bdon'?t know where (?:he|she|they)\b/u;
/** "i don't know how she will react": that isn't an answer yet. */
const UNKNOWN = /\b(?:don'?t|do not|no idea|not sure|never) .{0,12}?(?:how|what|if|whether) (?:he|she|they)\b/u;
/** They are kind, and that is what stops them: "i don't want to hurt him", "he will be sad", "she's so nice" */
const KIND = /\bhurt\w* (?:him|her|them|his|their|my \p{L}+|feelings?|somebody|someone|anybody|anyone|people)\b|\b(?:his|her|their) (?:feelings?|heart)\b|\b(?:heart ?broken|broken ?hearted|crushed|devastated)\b|\b(?:he|she|they|my \p{L}+)(?:'ll| will| would| might| could|'d)? (?:be|feel|get) (?:\p{L}+ )?(?:sad|hurt|disappointed|embarrassed|worried|uncomfortable)\b|\b(?:make|making) (?:him|her|them) (?:sad|cry)\b|\blet(?:ting)? (?:him|her|them) down\b|\b(?:he|she|they)(?:'?s| is|'?re| are| has been| was)? (?:\p{L}+ ){0,2}(?:nice|kind|sweet|good) (?:guy|man|girl|woman|person|friend|people|to me)\b|\b(?:he|she)(?:'?s| is) (?:so|too|very|really) (?:nice|kind|sweet|good)\b|\bfeel (?:\p{L}+ )?(?:bad|sorry) for (?:him|her|them)\b/u;
/** They say already what could come back: "she will be angry", "what if he says no", "she has no money" */
const TOLD = /\bwhat if (?:he|she|they|it|people|my \p{L}+)\b|\b(?:he|she|they|people|my \p{L}+) (?:will|would|might|may|could|won'?t|wouldn'?t|go|is going to|are going to|is gonna|has no|have no|has nothing|(?:doesn'?t|don'?t|does not|do not) have (?:it|money|the money|any|anything))\b|\b(?:he|she|they)'(?:ll|d)\b|\b(?:says?|saying|hearing) no\b|\b(?:reject|refus)\w*\b|\b(?:laugh|shout|yell)\w* at me\b|\bjudge\w* me\b/u;
const START = /\b(?:how|what|where) (?:to|do i|should i) (?:start|begin|say|put|write|word|phrase)\b|\b(?:right|good|no|the|find(?:ing)?(?: the)?) words?\b|\bwrong (?:thing|words?)\b/u;
/** It has been too long, they are ashamed, or the other one should begin. */
const LATE = /\b(?:late|so long|too long|long time|it'?s been|years?|months?|weeks?|ages|asham\w*|shame|guilt\w*|embarrass\w*|disappear\w*|ghost\w*|ignor\w*|awkward|weird|strange|pride|proud|ego|stubborn|started it|fault|(?:his|her|their) turn|should (?:apologi[sz]e|say sorry|call|come|write|text|be)|(?:he|she|they|me|i|be|go|writes?|calls?|texts?|asks?) first|first (?:step|move))\b/u;
const TIME = /^\W*(?:time|work|forg[eo]t\w*)\W*$|\b(?:busy|lazy|laziness|later|tomorrow|procrastinat\w*|tired(?! of)|asleep|sleeping|midnight|airtime|data|network|battery)\b|\b(?:no|have|had|find|found|get|got|enough|much|more|the|my) time\b|\bi (?:\p{L}+ )?forg[eo]t\w*\b|\b(?:at|from|after|much|my|of) work\b|\b(?:i'?m|am|always|still) working\b/u;

/** @returns {"nothing" | "enough" | "blocked" | "them" | "contact" | "start" | "kind" | "told" | "late" | "time" | "fear"} */
export function obstacle(text) {
  const words = plain(text);
  if (couldHurt(words)) return "them";
  if (NO.test(words)) return "nothing";
  if (UNKNOWN.test(words)) return "fear";
  const kinds = { nothing: NOTHING, enough: ENOUGH, blocked: BLOCKED, them: OF_THEM, contact: CONTACT, start: START, kind: KIND, told: TOLD, late: LATE, time: TIME };
  return Object.keys(kinds).find((kind) => kinds[kind].test(words)) ?? "fear";
}

/** "my brother will be angry", if the message is for his wife: that says nothing about her answer. */
export const isAboutOther = (text, label = "") => [...plain(text).matchAll(/\bmy (\p{L}+) (?:will|would|might|may|could|won'?t|go|is|has|gets?|thinks?|hates?)\b/gu)].some(([, who]) => !label.toLowerCase().includes(who));

/** "please stop asking me": said to him, or is that what they would say to somebody? */
export const stopsAsking = (text) => /\bstop asking\b/u.test(plain(text));

/** "what should i do?", "do you think she will pay?": they ask him. */
export const asksBack = (text) => /\?\W*$/u.test(text) && /\b(?:do|would|can|could|should|are|have) you\b|\b(?:should|shall|must|can|do) i\b/u.test(plain(text)) && !/\bwhat if\b/u.test(plain(text));

/** Have they said already what stops them? Then he doesn't ask for it again. */
export const saysWhy = (text) => /\b(?:asham\w*|embarrass\w*|scared|afraid|nervous|shy|courage|awkward|too late|too long|did ?n[o']?t know how)\b/u.test(plain(text));

/** "nothing", "idk": no real answer. "no" is one: it's what everybody is afraid to hear. */
export const isEmpty = (text) => NOTHING.test(plain(text)) || DONT_KNOW.test(plain(text));

/** "i'd cry", "i will keep quiet", "she will shout": what somebody would do, and nothing that they would say. */
export const saysNothing = (text) => isEmpty(text) || /^\W*(?:that )?(?:he|she|they)(?:'ll|'d| will| would| might| is| are)\b/u.test(plain(text)) || /^\W*(?:then )?(?:i(?:'?ll| will|'?d| would)? )?(?:just )?(?:cry|die|faint|run|hide|leave|disappear|(?:keep |stay |be )?(?:quiet|silent|silence|calm)|say nothing|not say|hang up)\b/u.test(plain(text));

/** "then i cry in the car": that answer would hurt. He doesn't say "See?" to that. */
export const wouldHurt = (text) => /\b(?:cry|cried|crying|tears|sob\w*|heart ?broken|broken|break down|devastated|hurt|hurts|sad|die|hate myself)\b/u.test(plain(text));

/** "yes, i would", "i'd rather know". False: "no, i'd hate it". Null if it is neither. */
export function wantsToKnow(text) {
  const words = plain(text);
  if (/\b(?:i'?d|i would) (?:\p{L}+ )?(?:want|like|love|prefer|rather (?:know|hear|have))\b(?! not\b)/u.test(words)) return true; // "no, i'd want the truth"
  if (/^\W*(?:no|nope|nah|never)\b|\b(?:wouldn'?t|don'?t|not) want\b|\brather not\b/u.test(words)) return false;
  return /\b(?:yes|yeah|yep|yh|yea|sure|definitely|of course|obviously|probably|maybe|i would|i'd|want to|rather know|true|honest\w*)\b/u.test(words) || null;
}

/** "no, i'd be happy" and "maybe a bit". Null if it is neither. */
export function saysYes(text) {
  const words = plain(text);
  if (/^\W*(?:no|nope|nah|never|of course not)\b|\bnot\b|\b(?:don'?t|wouldn'?t) (?:think|be|mind)\b|\b(?:happy|glad|relieved|touched|smile|laugh|cry|hug|forgive|understand|love it|surprised|shocked|fine|good|ok|okay|curious)\b/u.test(words)) return false;
  return /^\W*(?:yes|yeah|yep|yh|yea|maybe|probably|sure|definitely|of course|a (?:bit|little)|very|at first|i would|i'd)\W*$|^\W*(?:yes|yeah|yep|yh|yea|maybe|probably|sure|definitely|of course|a (?:bit|little)|at first)\b|\b(?:angry|mad|upset|annoyed|hurt|furious|vex\w*)\b/u.test(words) ? true : null;
}

/** "a day", "an hour or so". Not "forever". */
export const isShort = (text) => /\b(?:second|minute|min|hour|moment|day|night|tonight|today|tomorrow|weekend|bit|little|while|soon|not long|not so long|(?:mon|tues|wednes|thurs|fri|satur|sun)day)s?\b/u.test(plain(text)) && !/\b(?:week|month|year|forever|always|ever|life|many)s?\b/u.test(plain(text));

/** A feeling belongs to their story, and perhaps into their message. "no time" is only between them and him. */
export const isFeeling = (text) => /\b(?:asham|embarrass|scared|afraid|fear|nervous|shy|proud|pride|miss|lov(?:e|ed)|guilt|sorry|sad|hurt|lonely|worried)\w*/u.test(plain(text));
