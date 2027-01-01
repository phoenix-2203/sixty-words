// "You also told the AI friend this. Tap to add it."
//
// Before they send their message, the page shows at most three short lines that they typed before and that are not in it.
// No AI writes or picks them. This code cuts their own words into pieces, leaves out everything that could be a secret,
// a lie, an insult, a threat or about somebody else, and turns the rest to the person that it is for:
// "she let me stay with her" becomes "you let me stay with you". If it isn't sure how, there is no line.
// Nothing is added to the message by itself. They tap what they want.

import { HEART, HURTS, cut, isAboutWriting, isHarmful, isNew } from "./notice.js";
import { isAboutOthers } from "./person.js";
import { byPhrases } from "../shared/danger.js";
import { couldBeDanger } from "../shared/harm.js";
import { countWords } from "../shared/words.js";

const MOST = 3;
const [FEWEST_WORDS, MOST_WORDS, LONGEST] = [3, 14, 76];
const plain = (text) => text.replace(/[’`]/gu, "'").toLowerCase();

// ---- what is good to add ----

/** What that person did for them: "she let me stay with her for a year". It makes a thank you warmer. */
const KIND = /^you\b.*\b(?:let|helped|carried|paid|gave|taught|drove|picked|stayed|cooked|listened|believed|supported|waited|saved|bought|lent|took care|looked after|fed|came|visited|called|brought|made|showed|sent|raised|fixed|encouraged|trusted|treated|welcomed|invited|protected|defended|walked|held|covered|knitted|sang|answered|checked on)\b/u;
/** The same without a thank you in the story: only what is surely kind. "she trained me from zero", but not "she let me down" */
const SURELY_KIND = /^you (?:were|are|have been) (?:so |very |always |really |such )?(?:kind|patient|generous|nice|good to (?:me|us)|there for (?:me|us)|right about (?:me|it)|a (?:good|great|real) (?:friend|teacher|boss|neighbour))\b|^you (?:always |still )?(?:helped|taught|visited|drove|carried|raised|supported|encouraged|protected|believed in|looked after|took care of|welcomed|fed|cooked for|stayed with|listened to|gave|bought|lent|trained) (?:me|us|my)\b(?!.*\b(?:bad|wrong|broken|fake|nothing|late|down|away|angry|cry)\b)/u;
const THANKS = /\b(?:thank\w*|thx|grateful|appreciat\w*|helped|mean(?:s|t) (?:a lot|so much|the world|everything))\b/u;
/** More that is good to say, and that isn't in HEART: "i like you", "i think about our walks", "i wanna see you" */
const WARM = /^(?:.{2,30} (?:is|are|was|feels) (?:not the same|(?:so |too |very )?(?:quiet|empty)) without (?:you|u)\b|i (?:\p{L}+ )?(?:see (?:you|u) (?:only |just |more )?as (?:a|my) |(?:want|hope) (?:for )?(?:us|we) (?:to |can |will )?(?:still )?(?:be|stay|remain) friends|like (?:you|how|the way|your|our|living|working|talking|being)|think (?:about|of)|thought (?:about|of) (?:you|our|us)|(?:always )?smile (?:when|whenever|every time)|tell (?:everybody|everyone|all my friends) about (?:it|you|your)|(?:wanna|want to|would love to|'d love to|hope to|can'?t wait to) (?:see|hear|meet|visit|hug|talk|catch up|make (?:it|this|things) (?:right|up)|fix)|look forward|owe you (?:a lot|so much|everything)|learned (?:a lot|so much|everything)|need (?:it|them|this|the money|my money) (?:for|to|by)|still (?:have|use|wear)\b.*\b(?:gave|made|bought|sent) me|want you to (?:be there|be with us|come|be proud|be happy)|don'?t want to (?:disappoint|hurt|upset|lose) you)|(?:i'?m|i am|i was) (?:so |very |really )?sorry (?:for|that|about|i)\b|(?:i was|i'?m|i am|it was|it'?s) (?:wrong|lucky|blessed|so lucky|(?:all )?my fault)|i'?d love to|without (?:you|your help) (?:i|we)\b|(?:thank (?:you|u)|thanks) (?:so much )?for (?!everything|all|that|this|it\b)\p{L}+)/u;

// ---- what is never offered ----

/** Words that could hurt, or that are too big for one tap. They may write them themselves. */
const NOT_BY_A_TAP = /\bin love\b|\bwish (?:you|u|he|she|they) (?:would |could |had |were |'d )?(?:just |only )?(?:stop\w*|not|never|leave|left|gone|go|shut\w*|dead|away|somewhere)\b|\bregret (?:ever )?\p{L}+ing\b|\b(?:scared|afraid) of me\b|\bon the street\b|\b(?:leave me alone|go away|get out|get lost|shut up)\b|\b(?:clown|joker|goat|animal|monster|loser|coward|hypocrite|nobody likes)\b|\b(?:happier|better|easier) before\b|\b(?:i'?ll|will|going to|gonna|go) (?:embarrass|shame|disgrace|expose|post|come to (?:your|his|her|their|the)|tell (?:everyone|everybody|your|his|her|their))\b|\bknow where (?:you|he|she|they)\b|\bhow (?:bad|awful|ugly|boring)\b|\bmiss(?:ed)? the (?:old|other|last|previous)\b/u;
/** They are angry, and only that. Then a friendly line from before would be wrong. */
const DONE_WITH_THEM = /\b(?:relie(?:f|ved)|(?:better|happier|easier|fine|good|ok) (?:off )?without (?:you|him|her|them)|(?:can|could) ?n[o']?t stand|cannot stand|no longer|finally free|sick of|tired of (?:you|him|her|them)|fed up|had enough|bor(?:ed|ing)|(?:ashamed|disappointed|embarrassed) (?:of|in|by) (?:you|him|her|them)|feel sorry for (?:you|him|her|them)|(?:do|does|did) ?n[o']?t (?:like|love|care|trust|respect|miss))\b/u;
/** Somebody who is afraid right now, and not of an answer. That could be danger or an illness, so the page doesn't touch it. */
const AFRAID_NOW = /\b(?:i'?m|i am|i feel|i dey) (?:\p{L}+ )?(?:scared|afraid|terrified|frightened|worried|fear)\b(?!.*\byou\b)/u;
/** Words that can also be a goodbye. */
const AS_A_GOODBYE = /\b(?:finally|goodbye|for good|after (?:tonight|today)|look after|take care of (?:him|her|them|my)|everything (?:else )?is sorted|a burden|last time|(?:to|will|you|you'll) remember me (?:well|as|like|when))\b|\bfeel safe\b.*\bhome\b/u;
/** A boss needn't hear about an interview somewhere else. */
const BOSS = /\b(?:boss|manager|supervisor|oga|director|hr|team lead|employer)\b/u;
const FOR_A_BOSS = /\b(?:interview|another (?:company|job|place|offer)|new job|job offer|other offers?|recruiter|cv)\b/u;

/** Hard words about themselves are no insult: "i felt so stupid", "i dont want to look greedy" */
const MYSELF = /\b(?:i|i'?m) (?:feel|felt|was|am|look|looked)? ?(?:so |really |a bit |very )?(?:stupid|dumb|silly|foolish|selfish|rude|horrible)\b|\b(?:look|seem|sound|be) (?:greedy|rude|stupid|desperate|selfish|stingy|needy|cheap)\b/giu;

// ---- what makes no sense without the rest ----

/** "i only see you as a friend", "i want us to stay friends": that friend is nobody else */
const FRIENDS = /\b(?:as (?:a|my) (?:good |best )?friend|(?:be|stay|remain) friends)\b/giu;
/** What they would say, and not what they would do: "i only need it for rent", but not "beg her" */
const SAYS = /^(?:i|i'?(?:m|ll|d|ve)|my|we|we'?(?:re|ll|ve)|you|your|sorry|thanks?|please|pls|abeg|it|it'?s|half|let|from|until|by|this|that|\d+\p{L}*)\b/u;
/** What they are about to do with this message: "i want to wish you merry christmas" */
const TO_DO = /^i (?:\p{L}+ )?(?:want|wanna|would like|need|have|plan|'?d like) (?:to )?(?:wish|congratulat|greet|invite|celebrate|surprise|write|text|call|tell|say|ask|thank|apologi[sz]e)/u;
/** What that person asked or said: "you asked if i am happy here" */
const THEY_SAID = /^you (?:\p{L}+ )?(?:ask|want|think|thought|said|say|told|tell|wonder|love the|like the)\w*\b/u;
/** What could happen, and not what they want to say: "you will be embarrassed", "i go somewhere else" */
const COULD_BE = /^you(?:'ll|'d| will| would| might| may| could)(?: \p{L}+)? (?:be|feel|get|think|say|hate|laugh|refuse|reject|shout|cry|leave|block|ignore)\b(?!.*\b(?:proud|happy|glad|pleased)\b)|^you never\b(?! (?:gave up|let|left|complained|judged|asked))|\b(?:go|going) (?:somewhere|someplace) else\b|\b(?:find|look for|go to|get|choose|take) (?:another|a different|a better|someone|somebody)\b/u;
/** What they told the AI friend to do: "forget the party". And questions, because one of them is mostly the message itself. */
const AN_ORDER = /^(?:forget|remember|tell|ask|say|do|does|did|don'?t|stop|make|help|write|give|send|go|call|try|keep|look|can|could|would|will|what|who|how|why|when|where|is|are)\b|\?\W*$/u;
/** "i hope it doesn't rain" is nothing that they would miss. It has to be about the two of them. */
const ONLY_A_HOPE = /\b(?:hop(?:e|ed|ing)|wish\w*|dream\w*)\b(?!.*\b(?:you|your|we|us|our|could|had)\b)/u;
/** Only a feeling, and not what it is about: "im so nervous", "i feel guilty". If the reason was cut off, it is not offered. */
/** A bad feeling in the middle of a sentence belongs to what they did: "i bought it and said i painted it, now i feel silly" */
const FEELS_BAD = /\b(?:asham\w*|embarrass\w*|guilt\w*|silly|stupid|(?:feel|felt) (?:so |very |really )?(?:bad|awful|terrible|small))\b/u;
const ONLY_A_FEELING = /^(?:i|i'?m|it)\b(?: (?:am|was|were|feel|felt|is|be|been|so|very|really|a bit|a little|too|just|also|always|still|now|then|that))* (?!wrong\b|sorry\b)[\p{L}']+$/u;

/** The beginning of a reply. It means nothing if nobody has said anything before: "ok", "i know" */
const REPLY = /^(?:ok(?:ay)?|k|yes|yeah|yep|no|nah|nope|fine|alright|sure|good|great|well|(?:i know|i understand|i see)(?=\s*(?:$|[,.!;]|but\b))|understood|true|that['’]?s (?:ok(?:ay)?|fine|true|good|fair)|it['’]?s (?:ok(?:ay)?|fine)|no (?:problem|wahala|worries)|never ?mind|whatever|then|why|really|thanks? (?:you )?anyway|see you|another time|maybe|bye|i['’]?m (?:fine|ok(?:ay)?|good|alright)(?=\s*(?:$|[,.!;])))\b[\s,.!:-]*/iu;
/** "then i'm happy for you": that is only true if the answer is the one that they fear. Not "then i come on sunday". */
const ONLY_THEN = /^\W*(?:ok(?:ay)?\W+)?then (?:i'?m|i am|it'?s|good|fine)\b/u;
/** What comes before the thing itself: "i'd tell her that", "i just want to say" */
const BEFORE = /^(?:(?:that|because|just|so|and|but|well|maybe|like)\s+)+|^(?:i(?:['’]?d| would|['’]?ll| will| want to| wanna| just want to| just wanna| need to| have to)? (?:just )?(?:like to )?(?:tell|say|let|ask)(?: to)?(?: (?:him|her|them|you))?(?: know)?,?(?: that)?\s+)(?=(?:i|i'?m|you|we|he|she|they|thank|sorry|it)\b)/iu;
const HELLO = /^(?:aunt(?:y|ie)?|mum(?:my)?|mom(?:my)?|mama|dad(?:dy)?|papa|bro(?:ther)?|sis(?:ter)?|sir|ma|madam|boss|oga|uncle|grandma|grandpa|coach|teacher|dear|hey|hi|hello|babe|baby|my (?:dear|love|guy|friend))\b[\s,]+(?=\p{L})/iu;

// ---- "she" becomes "you" ----

const AGREES = { is: "are", was: "were", has: "have", does: "do", "isn't": "aren't", isnt: "arent", "wasn't": "weren't", wasnt: "werent", "hasn't": "haven't", hasnt: "havent", "doesn't": "don't", doesnt: "dont", goes: "go", teaches: "teach", watches: "watch", washes: "wash", carries: "carry", tries: "try", worries: "worry" };
const WITH_S = new Set("helps makes gives cooks calls cares works sings takes shows brings loves likes needs wants tells lets gets keeps listens supports understands waits believes thinks feels looks texts asks pays comes buys plays stays laughs smiles drives reads writes reminds misses means deserves".split(" "));
const ADVERB = "always|never|still|really|just|only|also|sometimes|often|even|actually|already|usually|once|first|then";

/** After "her": then it is "your soup". In "i miss her so much" and at the end it is "you". */
const NOT_A_THING = new Set("a an the this that my me so too very and but or because cos if when while as than then now again always never ever still just only really even to for with at in on of from by about after before since until up down out back home here there every everyday all not more most less a lot much often sometimes today tonight tomorrow yesterday daily forever anymore first last happy proud sad angry better well how what where why who i he she we they you it is was are were will would can could know think say cry laugh smile go come see dearly badly deeply".split(" "));

const escape = (text) => text.replace(/[\\^$.*+?()[\]{}|/-]/gu, "\\$&");

/** Turns what they said about the person to the person. Null if it isn't sure. */
export function toThem(piece, who) {
  let text = piece.replace(/[’`]/gu, "'").trim();
  const word = who?.word ?? "they";
  const label = (who?.label ?? "").replace(/^(?:your|the) /iu, "");
  const turn = (pattern, into) => { text = text.replace(pattern, into); };
  if (label) { // "my aunt", "femi", "femi's"
    const last = escape(label.split(" ").at(-1));
    const name = /^(?:your|the) /iu.test(who.label) ? `(?:my|the) (?:[\\p{L}-]+ )?${last}(?:y|ie)?` : `(?:${escape(label)}|${escape(label.split(" ")[0])})`;
    turn(new RegExp(`\\b${name}'?s(?= \\p{L})(?! (?:is|was|has|had|will|did)\\b)`, "giu"), "your");
    turn(new RegExp(`\\b${name}(?![\\p{L}'])`, "giu"), "\u0001");
  }
  const they = { she: "she", he: "he", they: "he|she|they" }[word];
  if (new RegExp(`\\b(?:${they})'s\\b`, "iu").test(text)) return null; // "she's" can be "you are" or "you have"
  turn(new RegExp(`\\b(?:${they})\\b(?!')`, "giu"), "\u0001");
  turn(new RegExp(`\\b(?:${they})'(ll|d)\\b`, "giu"), "you'$1");
  if (word !== "she") turn(word === "he" ? /\bhim\b/giu : /\b(?:him|them)\b/giu, "you");
  if (word !== "she") turn(word === "he" ? /\bhis\b(?= \p{L})/giu : /\b(?:his|their)\b(?= \p{L})/giu, "your");
  if (word !== "he") turn(/\bher\b(?:( )([\p{L}']+))?/giu, (_, space = "", next = "") => (next && !NOT_A_THING.has(next.toLowerCase()) ? `your ${next}` : `you${space}${next}`));
  turn(/\b(?:him|her|them)sel(?:f|ves)\b/giu, "yourself");
  // A "you" that was "she": then the verb has to fit too
  let sure = true;
  turn(new RegExp(`\u0001((?: (?:${ADVERB}))*)(?: ([\\p{L}']+))?`, "giu"), (_, adverbs, verb) => {
    if (!verb) return `you${adverbs}`;
    const small = verb.toLowerCase();
    if (Object.hasOwn(AGREES, small)) return `you${adverbs} ${AGREES[small]}`;
    if (WITH_S.has(small)) return `you${adverbs} ${small.slice(0, -1)}`;
    if (/[^s]s$/u.test(small) && !["this", "us", "yes", "its", "as"].includes(small)) sure = false; // a verb that it doesn't know
    return `you${adverbs} ${verb}`;
  });
  return sure && !/\b(?:he|she|him|his|her|hers|they|them|their|theirs)\b/iu.test(text) ? text : null;
}

const clean = (text) => text.replace(/\s+/gu, " ").replace(/^[\s,;:.-]+|[\s,;:-]+$/gu, "").trim();

/**
 * @param {string[]} typed  everything that they typed before the message, and that is for the person
 * @param {string} [answer]  what they would say if the thing that they fear comes back
 * @param {string} message
 * @param {{label: string, word: string} | null} who  the person it is for
 * @param {boolean} [hides]  an AI has found a secret, a lie, an insult or a threat
 * @param {Set<string>} [not]  pieces that the message has in other words. An AI says so
 * @returns {{words: string, from: string}[]}  words: turned to the person. from: as they typed it
 */
export function adds({ typed, answer = "", message, who, hides = false, not = new Set() }) {
  const all = [...typed, answer].filter(Boolean);
  const noInsult = (text) => text.replace(MYSELF, " ");
  const any = (...rules) => all.some((text) => rules.some((rule) => rule.test(plain(text))));
  if (hides || !all.length || [...all, message].some((text) => isHarmful(noInsult(text)) || NOT_BY_A_TAP.test(plain(text)))) return [];
  if (any(AFRAID_NOW, AS_A_GOODBYE, DONE_WITH_THEM) || all.some((text) => couldBeDanger(text) || ["self", "unsafe"].includes(byPhrases(text, { alone: true })))) return [];
  if (BOSS.test(plain(`${who?.label} ${typed.join(" ")}`)) && any(FOR_A_BOSS)) return [];
  const thanks = THANKS.test(plain([...typed, message].join("\n")));
  const thanked = /\bthank\w*(?: (?:you|u|so|very|much|a|lot))* for\b(?! (?:everything|all|that|this|it)\b)/u.test(plain(message));

  /** One piece, turned to them, if it may be offered. place: 1 first */
  const offer = (piece, isAnswer) => {
    const own = clean((isAnswer ? piece.replace(HELLO, "").replace(BEFORE, "").replace(REPLY, "") : piece).replace(HELLO, "").replace(BEFORE, ""));
    const words = clean(toThem(own, who) ?? "");
    const small = plain(words), many = countWords(words);
    if (many < (/^i'?m /u.test(small) ? 2 : FEWEST_WORDS) || many > MOST_WORDS || words.length > LONGEST) return null;
    if (not.has(piece) || (!isAnswer && isAboutWriting(words)) || isAboutOthers(words.replace(FRIENDS, ""), who) || AN_ORDER.test(small) || TO_DO.test(small) || THEY_SAID.test(small) || COULD_BE.test(small)) return null;
    if (!isAnswer && !/\b(?:i|i'?m|i'?ve|me|my|we|us|our|you|your)\b/u.test(small)) return null;
    if (HURTS.test(small) && !/\bdon'?t want to (?:disappoint|hurt|upset|lose) you\b/u.test(small)) return null;
    const forWhat = /^thank\w*/u.test(small);
    const heart = forWhat ? !thanked && (WARM.test(small) || !THANKS.test(plain(message))) : (HEART.test(small) || WARM.test(small)) && !ONLY_A_HOPE.test(small);
    if (isAnswer ? !SAYS.test(small) : !heart && !(thanks ? KIND : SURELY_KIND).test(small)) return null;
    if (!isNew(forWhat ? small.replace(/^thank\w*(?: (?:you|u))?/u, "") : words, message, who, { atAll: !heart || forWhat })) return null;
    return { words, from: own, place: isAnswer ? 2 : heart ? 1 : 3 };
  };
  const found = [];
  const look = (text, isAnswer = false) => {
    // A whole sentence if all of it is new. Otherwise the parts of it that are.
    for (const sentence of text.replace(HELLO, "").split(/[.!?;\n]+/u)) {
      if (isAboutOthers(sentence.replace(FRIENDS, ""), who, { strict: false })) continue;
      const parts = cut([sentence]);
      const offers = parts.map((part) => (parts.length > 1 && (ONLY_A_FEELING.test(plain(part)) || FEELS_BAD.test(plain(part))) ? null : offer(part, isAnswer)));
      const pointsBack = (one) => one && /\b(?:it|that|this)$/u.test(plain(one.words)); // "i was embarrassed to say it": what?
      const whole = parts.length > 1 && (offers.every(Boolean) || offers.some(pointsBack)) ? offer(sentence, isAnswer) : null;
      found.push(...(whole ? [whole] : offers.filter((one) => one && !(parts.length > 1 && pointsBack(one)))));
    }
  };
  for (const text of typed) look(text);
  if (answer && !ONLY_THEN.test(plain(answer))) look(answer, true);
  const same = (a, b) => plain(a).includes(plain(b)) || plain(b).includes(plain(a));
  return found.filter(({ words }, i) => !found.slice(0, i).some((one) => same(one.words, words)))
    .sort((a, b) => a.place - b.place).slice(0, MOST).map(({ words, from }) => ({ words, from }));
}
