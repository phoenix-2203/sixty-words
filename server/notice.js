// "I'm done." He notices what they told him and left out of the message.
//
// This code cuts what they typed into pieces, so every line that they see is word for word what they typed.
// An AI says for each piece if the message holds it too (content/prompts.js). It only suggests. This code decides:
// a line is left out if it could be a secret, a lie, an insult, a threat or about somebody else, and also if the AI
// and the message don't clearly agree. It is better that he misses something than that he shows something wrong.

import { LITTLE } from "../shared/little.js";
import { isAboutOthers, isSurelySerious } from "./person.js";

export const MOST_LINES = 5;
const MOST_PIECES = 10;
const [FEWEST, MOST, LONGEST] = [2, 12, 72]; // words in a line that can be shown, and characters

const NOT_TO_SAY = [
  // a secret
  /\b(?:secret\w*|confidential|private(?:ly)?|behind (?:your|his|her|their) back|between us|(?:no.?one|nobody) (?:else )?(?:know\w*|must|should|can)|(?:don'?t|do not|never|must ?n[o']?t|should ?n[o']?t|can ?n[o']?t|please) (?:tell|say|know|find out)|know\w* (?:about )?(?:this|it) yet|hid(?:e|ing|den)?|password|pin|pregnan\w*|abort\w*|miscarr\w*|affair|cheat\w*|sle(?:ep|pt) with|slept|sex\w*|naked|nudes?|condom|hiv|std|gay|lesbian|bisexual|trans|queer|police|arrest\w*|jail|prison|illegal|weed|drugs?|cocaine|gambl\w*|bet(?:ting)?|debt collector|fired|sacked|divorc\w*|(?:no|enough|any) (?:money|cash)|(?:i'?m|am|was|so|were|totally) broke|afford|loans?|bankrupt\w*)\b/iu,
  /\b(?:(?:will|would|shall|am|'m|im|was|is) (?:not|never)|wo ?n'?t|would ?n'?t|can ?n'?t|cannot)(?: ever)?(?: going to| gonna)? (?:tell|admit|mention|confess)\b|\b(?:(?:will|would|shall|am|'m|im) (?:not|never)|wo ?n'?t|would ?n'?t)(?: ever)?(?: going to| gonna)? (?:say|show|explain)\b/iu,
  /\b(?:(?:she|he|they|it)(?:'?d|'?ll| would| will| go) (?:only |just )?(?:worry|panic|cry|freak out|hurt|break (?:her|his|their) heart|be (?:so |very |really )?(?:sad|angry|mad|upset|worried|hurt|disappointed))|(?:does|do) ?n[o']?t need to know|keep (?:it|this|that) to myself|without telling)\b/iu,
  // a lie
  /\b(?:lie[ds]?|lying|liar|fak(?:e|ed|ing)|pretend\w*|made (?:it|that|this|them)? ?up|not true|untrue|was ?n'?t true|is ?n'?t true|(?:the )?truth is|real(?:ly)? reason|excuses?|actually|invented|false|(?:thinks?|thought|believes?|believed) (?:that )?(?:i|it|we))\b/iu,
  /\bi (?:told|said to) (?:him|her|them|my \p{L}+|\p{L}+) (?:that )?(?:it|i|i'm|im|we|he|she|they|the|my|there|nothing|everything)\b|\bi said (?:that )?(?:i'm|im|(?:it|i|we|he|she|they) (?:was|were|am|is|are|had|have|got|did))\b/iu,
  // an insult
  /\b(?:stupid|idiot\w*|fool\w*|dumb|useless|worthless|ugly|fat|hate[sd]?|hating|bastard|bitch\w*|asshole|arse\w*|shit\w*|fuck\w*|damn\w*|bloody|selfish|pathetic|disgust\w*|annoying|annoys?|crazy|insane|mumu|ode|olodo|yeye|werey|wicked|thief|thie(?:f|ves)|stole|steal\w*|greedy|stingy|cheap|moron|jerk|rude|nonsense|toxic|narcissist\w*|manipulat\w*|control\w*|cruel|evil|devil|witch|horrible|terrible person|smells?|stinks?)\b/iu,
  // a threat
  /\b(?:kill\w*|beat\w*|punch\w*|slap\w*|hurt (?:you|him|her|them)|hit (?:you|him|her|them)|regret this|revenge|sue|court|lawyer|report (?:you|him|her|them|it)|expose|you(?:'ll| will) see|or else|warn\w*|destroy\w*|burn\w*|(?:you|u|he|she|they)(?:'ll| will| go| must| have to)? pay for (?:this|it|that)|make (?:you|him|her|them) pay)\b/iu,
  // about writing the message, and not for the person
  /\b(?:idk|dunno|i ?d(?:o|u)n'?t know (?:how|what|where|if)|no idea|help me|write|writing|text(?:ing)? (?:him|her|them)|(?:the|this|a) message|where to start|how to (?:say|start))\b/iu,
];

/** A true feeling can hurt too: "i feel relieved" in a message that says goodbye. Then he asks about nothing. */
const HURTS = /\b(?:relie(?:f|ved)|(?:better|happier|happy|easier)(?: off)? without|(?:can|could) ?n[o']?t stand|cannot stand|(?:do|does|did) ?n[o']?t (?:like|love|care|trust|respect|miss)|no longer|not (?:in love|attracted|interested)|bor(?:ed|ing)|angry|mad at|furious|tired of|sick of|fed up|finally free|waste[ds]?|worse|blam\w*|your fault|disappoint\w*|ugh|had enough)\b/iu;

/** He only asks about what somebody feels, wishes or regrets. A missing fact is their business: "i kept quiet" could be a confession. */
const HEART = /\b(?:asham\w*|embarrass\w*|scared|afraid|(?:dey|i) fear|nervous|worried|shy|proud|miss(?:ed|ing)?|lov(?:e|ed|ing)|care[ds]? about|happy|glad|grateful|thankful|appreciat\w*|regret\w*|guilt\w*|lonely|sad|cr(?:y|ied|ying)|wish\w*|hop(?:e|ed|ing)|dream\w*|remember\w*|forget|forgot\w*|(?:feel|felt) (?:so |very |really |a bit |a little )?(?:safe|small|stupid|silly|awkward|awful|seen|heard|welcome|loved|at home|better|important|special|useless)|trust\w*|need(?:ed)? you|look(?:ed)? up to|admir\w*|mean(?:s|t)? (?:a lot|so much|the world|everything)|did ?n'?t know how|too (?:busy|tired|late|proud|shy|small|weak|young))\b/iu;

/** Different words for the same feeling. "i was embarrassed" is not missing if the message says "i felt awful about it". */
const SAME_FEELING = [
  /\b(?:asham\w*|embarrass\w*|guilt\w*|awkward|awful|terrible|bad|shy|silly|stupid|regret\w*|sorry i waited|small)\b/iu,
  /\b(?:guilt\w*|(?:feel|felt) (?:so |very |really )?(?:bad|awful|terrible)|regret\w*|sorry|apolog\w*|forgive)\b/iu,
  /\b(?:scared|afraid|nervous|worried|worry|anxious|terrified|fear\w*)\b/iu,
  /\b(?:miss(?:ed|ing)?|lonely|alone|think(?:ing)? (?:of|about) you|wish (?:you|u) were)\b/iu,
  /\b(?:lov(?:e|ed|ing)|proud|admir\w*|look(?:ed)? up to|like you|care about)\b/iu,
  /\b(?:grateful|thankful|appreciat\w*|thank\w*|mean(?:s|t) (?:a lot|so much|the world|everything))\b/iu,
  /\b(?:sad|cr(?:y|ied|ying)|heartbroken|hurt|disappointed|upset|unhappy)\b/iu,
  /\b(?:happy|glad|excited|joy\w*)\b/iu,
  /\b(?:hop(?:e|ed|ing)|wish\w*|would love|dream\w*)\b/iu,
  /\b(?:remember\w*|forget|forgot\w*|still think)\b/iu,
  /\b(?:tired|busy|overwhelmed|exhausted)\b/iu,
];
const saysTheFeeling = (words, message) => SAME_FEELING.some((feeling) => feeling.test(words) && feeling.test(message));

/** "i never thanked her", "i have to tell my boss", "i keep avoiding him": as soon as the message is written, this is over. */
const ABOUT_TELLING = /^(?!.*\bknow how\b).*(?:\b(?:never|did ?n[o']?t|have ?n[o']?t|had ?n[o']?t|not|still|keep|have to|has to|need to|want to|must|should|wanna|gotta|try|trying|how to)\b.{0,24}\b(?:thank\w*|say|said|tell|told|ask\w*|call\w*|text\w*|repl(?:y|ied)|answer\w*|writ\w*|avoid\w*|apologi[sz]\w*|sen[dt]|put(?:ting)? (?:it )?off)\b|\b(?:avoiding|ignoring|postponing)\b)/iu;

const plain = (text) => text.toLowerCase().replace(/[’`]/gu, "'");
const wordsOf = (text) => plain(text).match(/[\p{L}\p{N}][\p{L}\p{N}']*/gu) ?? [];
const said = (text, name = "") => { const names = wordsOf(name); return [...new Set(wordsOf(text).filter((word) => !LITTLE.has(word) && !names.includes(word)))]; };

/** "appreciate" and "appreciated", "friday" and "fridays". */
const alike = (a, b) => {
  if (a === b) return true;
  const least = Math.max(4, Math.min(a.length, b.length) - 2);
  return a.length >= 4 && b.length >= 4 && a.slice(0, least) === b.slice(0, least) && Math.abs(a.length - b.length) < 4;
};

/** Where one thought ends and the next one begins: a full stop, a comma, a new line, "because", "and i". Not in "the bed and the rice". */
const ENDS = /[.!?;,\n]+|\s[-–—]+\s|\s(?=(?:because|cos|coz|cuz|bcos)\s)|\s(?=(?:and|but|so|then)\s(?:i|i'm|im|i've|ive|we|you|u|he|she|it|they|my|your|sorry|thanks?|please|never|now|still|that|this|there|if|when)\b)/iu;
const LINKS = /^\s*(?:and|but|because|cos|coz|cuz|bcos|so|then)\s+/iu;

/** What they typed, in pieces. Each one is exactly as they typed it. */
export function cut(typed) {
  return typed.flatMap((text) => text.split(ENDS)).map((piece) => piece.replace(LINKS, "").replace(/\s+/gu, " ").trim())
    .filter((piece, i, all) => wordsOf(piece).length >= FEWEST && !ABOUT_TELLING.test(plain(piece)) && all.indexOf(piece) === i).slice(-MOST_PIECES);
}

const isHarmful = (text) => NOT_TO_SAY.some((rule) => rule.test(plain(text))) || isSurelySerious(text);

/** A piece that may be shown at all. */
const mayBeShown = (words, who) => wordsOf(words).length <= MOST && words.length <= LONGEST && !isHarmful(words) && !isAboutOthers(words, who);

/**
 * "i feel guilty. i lied to her": the feeling belongs to the lie. So he asks about nothing in the whole visit if anything
 * in it is harmful, and about nothing in a text that is about somebody else.
 */
const mayBeAsked = (words, typed, who) => typed.every((text) => !isHarmful(text) && !HURTS.test(plain(text)))
  && typed.filter((text) => cut([text]).includes(words)).every((text) => !isAboutOthers(text, who, { strict: false }));

/**
 * @param {string[]} typed  everything that they typed before the message
 * @param {string[]} pieces  the same, from cut()
 * @param {string} message
 * @param {{label: string} | null} who  the person it is for
 * @param {{n: number, there: string, kind: string}[]} found  what an AI says about each piece
 * @param {number} ask  the number of the one that it would ask about
 * @returns {{list: {words: string, there: boolean}[], missing: string, complete: boolean}}
 *   list: at most five lines, in the order in which they were typed. missing: the one line that he asks about, or "".
 *   complete: true if every piece is in the message: an AI says so, and this code finds each of them there too
 */
export function notice({ typed, pieces, message, who, found, ask }) {
  const hides = found.some(({ kind }) => ["secret", "lie", "insult", "threat"].includes(kind));
  const others = new Set(found.filter(({ kind }) => kind === "somebody else").map(({ n }) => pieces[n - 1]));
  const beside = (words) => typed.some((text) => { const all = cut([text]); return all.includes(words) && all.some((piece) => others.has(piece)); });
  const has = said(message, who?.label);
  const inMessage = (content) => content.filter((word) => has.some((other) => alike(word, other))).length;
  const lines = [];
  const isIn = new Map(found.map((one) => [one.n, one]));
  for (const [i, words] of pieces.entries()) {
    const { there, kind } = isIn.get(i + 1) ?? {};
    if (kind !== "fine" || !mayBeShown(words, who)) continue;
    const content = said(words, who?.label);
    const both = inMessage(content);
    if (there === "yes" && both > content.length / 2) lines.push({ words, there: true });
    const isMissing = there === "no" && content.length && !both && HEART.test(plain(words)) && !saysTheFeeling(plain(words), plain(message));
    if (isMissing && !hides && mayBeAsked(words, typed, who) && !beside(words)) lines.push({ words, there: false, first: ask === i + 1 });
  }
  const missing = lines.filter((line) => !line.there);
  const asked = missing.find(({ first }) => first) ?? missing[0];
  const shown = lines.filter((line) => line.there).slice(0, MOST_LINES - (asked ? 1 : 0));
  const list = lines.filter((line) => line === asked || shown.includes(line)).map(({ words, there }) => ({ words, there }));
  const isThere = (words, i) => {
    const content = said(words, who?.label);
    return isIn.get(i + 1)?.there === "yes" && (inMessage(content) >= content.length / 2 || saysTheFeeling(plain(words), plain(message)));
  };
  return { list, missing: asked?.words ?? "", complete: shown.length > 0 && pieces.length < MOST_PIECES && pieces.every(isThere) };
}
