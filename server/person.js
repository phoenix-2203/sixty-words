// The person a message is for. "aunt" becomes "your aunt", "femi" becomes "Femi",
// "girl from Spanish class" becomes "the girl from Spanish class".

const SHE = "aunt|aunty|auntie|mum|mom|mummy|mommy|mama|mumsy|mother|sister|sis|grandma|gran|granny|nana|grandmother|wife|daughter|girlfriend|gf|niece|landlady|stepmother|stepmum|stepmom|mother.in.law|sister.in.law|daughter.in.law|godmother|madam";
const HE = "dad|daddy|popsie|father|papa|brother|bro|uncle|grandpa|grandad|granddad|grandfather|husband|hubby|son|boyfriend|bf|nephew|stepfather|stepdad|father.in.law|brother.in.law|son.in.law|godfather";
const THEY = "parents|grandparents|in.laws|kids|children|siblings|cousins?|friends?|mate|bestie|twin|partner|fianc[eé]e?|ex|oga|boss|manager|supervisor|colleagues?|co.?workers?|team|neighbou?rs?|flatmates?|roommates?|housemates?|landlord|teachers?|lecturer|professor|tutor|coach|pastor|imam|priest|doctor|nurse|therapist|client|customer|tenant|classmates?|students?|child|baby|family";
const SOMEBODY = "girl|woman|lady|guy|man|boy|kid|person|one|driver|cleaner|tailor|barber|hairdresser|postman|guard|gateman|lawyer|plumber|mechanic|waiter|waitress|cook|chef|trainer|instructor|agent|seller|nanny|babysitter";
const BEFORE = "(?:(?:old|former|first|best|good|close|big|little|small|older|younger|elder|eldest|only|dear|late|new|ex|\\p{L}+(?:'s|s'))[ -])*";

const RELATION = new RegExp(`^(?:${BEFORE}|(?:[\\p{L}-]+ ){1,2})(?:${SHE}|${HE}|${THEY})$`, "iu"); // also "old maths teacher"
const endsWith = (list) => new RegExp(`(?:^|[ -])(?:${list})$`, "iu");
const SOMEBODY_THERE = new RegExp(`^(?:(?:new|old|nice|young|bus|taxi|school)[ -])?(?:${SOMEBODY})(?: |$)`, "iu");
const NOBODY = /^(?:nobody .*|no.?one .*|he|him|she|her|they|them|it|this|that|these|those|someone|somebody|anyone|anybody|person|people|nobody|no.?one|none|everyone|everybody|me|myself|i|you|we|us|idk|i ?d(?:o|u)n'?t know|dunno|not sure|nothing|no idea|no|yes|test|lol|haha)$/iu;

/** "sorry i disappeared" is what they would say, and not a name, even if an AI thinks so. */
const NOT_A_NAME = /(?:^|\s)(?:i|i'm|im|i've|ive|you|sorry|thanks?|please|pls|because|am|was|were|did|didn'?t|don'?t|can'?t|won'?t)(?:\s|$)/iu;

/** How people type these words when they are in a hurry, or in Lagos. */
const TYPED = { ant: "aunt", anty: "aunty", aunti: "auntie", bos: "boss", broda: "brother", brotha: "brother", brothr: "brother", cosin: "cousin", cusin: "cousin", cuzin: "cousin", freind: "friend", frend: "friend", frnd: "friend", granma: "grandma", nieghbor: "neighbour", nieghbour: "neighbour", sista: "sister", sistr: "sister", collegue: "colleague" };
const MISTAKES = new RegExp(`\\b(my (?:\\p{L}+ )??)(${Object.keys(TYPED).join("|")})\\b`, "giu");
const typed = (text) => text.replace(MISTAKES, (_, my, word) => my + TYPED[word.toLowerCase()]);

/**
 * @param {string} name  how they call this person, with or without "my"
 * @param {string} [word]  "she", "he" or "they", if somebody knows it
 * @param {string} [text]  where the name is from. "my guy" becomes "your guy", but "a guy" becomes "the guy".
 * @returns {{label: string, word: "she" | "he" | "they"} | null}  null if this can't be a person
 */
export function person(name, word, text = name) {
  const who = String(name ?? "").replace(/[“”"«»]/gu, "").replace(/[’`]/gu, "'").replace(/\s+/gu, " ").trim()
    .replace(/^(?:(?:to|tell|for|maybe|probably|i think|i guess|just|only|um+|its|it's|it is|thats|that's)\s+)+/iu, "")
    .replace(/[.,!?;:]+$/u, "")
    .replace(/^(?:my|your|our|the|a|an)\s+/iu, "");
  if (!/^\p{L}[\p{L}\p{M}'.\- ]{0,39}$/u.test(who) || who.split(" ").length > 5 || NOBODY.test(who) || NOT_A_NAME.test(who)) return null;
  if (/^\p{Ll}/u.test(who) && Object.hasOwn(TYPED, who.split(" ").at(-1))) return person(who.replace(/\S+$/u, (last) => TYPED[last]), word, text);
  const sure = endsWith(SHE).test(who) || /^(?:mrs|ms|miss|madam|girl|woman|lady)\b/iu.test(who) ? "she" : endsWith(HE).test(who) || /^(?:mr|sir|guy|man|boy)\b|\b(?:guy|man)$/iu.test(who) ? "he" : null;
  const said = sure ?? (["she", "he"].includes(word) ? word : "they");
  const [first, ...rest] = who.split(" ");
  if (/^\p{Lu}\p{L}*'s$/u.test(first) && !RELATION.test(first.slice(0, -2))) return { label: who, word: said }; // "Ada's mum"
  if (/^(?:his|her|their)$/iu.test(first) && rest.length) return { label: who.toLowerCase(), word: said }; // "her friend"
  if (RELATION.test(who)) return { label: `your ${small(who)}`, word: said };
  if (SOMEBODY_THERE.test(who)) return { label: `${new RegExp(`\\b(?:my|your) ${who}`, "iu").test(text) ? "your" : "the"} ${who}`, word: said };
  return { label: [capital(first), ...rest.map((part) => (rest.length < 3 && !SMALL_WORD.test(who) ? capital(part) : part))].join(" "), word: said };
}

const SMALL_WORD = /\b(?:from|at|in|of|next|the|who|that|with|and|to|for|on|is|was|my|i)\b/iu;
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
/** "Old Boss" is written small, but Ada stays Ada in "Ada's friend". */
const small = (who) => who.split(" ").map((part) => (/^\p{Lu}.*'s$/u.test(part) ? part : part.toLowerCase())).join(" ");

// ---- without any AI ----

const ENDED = /\b(?:died|dead|death|dying|dies|passed (?:away|on)|late|lost|funeral|burial|buried|grave|blocked|ex|broke up|split up|not to (?:write|call|text))\b/iu;
const SERIOUS = /\b(?:died|dead|death|dying|dies|die|kill\w*|funeral|burial|buried|grave|grief|griev\w*|mourn\w*|passed (?:away|on)|cancer|tumou?r|leuk\w*|chemo\w*|terminal|hospice|coma|transplant|dialysis|diabet\w*|epilep\w*|seizures?|asthma|malaria|typhoid|covid|infection|bleed\w*|paralys\w*|wheelchair|heart attack|heart failure|kidneys?|(?:lost|losing) (?:the|her|his|our|my|a) (?:baby|babies|child|son|daughter|mum|mom|dad|mother|father|husband|wife|brother|sister|friend)|stroke|dementia|alzheimer\w*|parkinson\w*|hiv|sickle|diagnos\w*|hospi\w*|icu|surgery|operation|ill|illness|sick|sickness|disease|miscarr\w*|stillborn|abort\w*|suicid\w*|self.?harm\w*|overdos\w*|hurts? me|hits?|hitting|beats?|beating|slap\w*|punch\w*|rap(?:e|ed|ist)|abus\w*|molest\w*|assault\w*|threat\w*|stalk\w*|violen\w*|unsafe|danger\w*|blackmail\w*|accident|crash\w*|kidnap\w*|depress\w*|addict\w*|rehab)\b/iu;
/** These can be serious or not: "i was scared you would laugh". If an AI has read the text, it decides. */
const PERHAPS = /\b(?:scared|afraid|panic|alone|lonely)\b/iu;

/** Death, danger or illness is in the text. Then he makes no jokes, whatever an AI thinks. */
export const isSurelySerious = (text) => SERIOUS.test(text);

/** The same if no AI has read it. Then he is more careful. */
export const isSerious = (text) => SERIOUS.test(text) || PERHAPS.test(text);

const PRONOUN = /^(?:he|she|him|her|his|hers|they|them|their|theirs)$/u;
const OTHERS = new RegExp(`\\b(?:he|she|him|her|his|hers|they|them|their|theirs|somebody|someone|nobody|no.?one|girl|woman|lady|guy|man|boy|${SHE}|${HE}|${THEY})(?:'s|s)?\\b`, "giu");

/**
 * Is somebody in it besides the writer and the person who gets the message?
 * strict: "he" counts too, because nobody can be sure who that is
 */
export function isAboutOthers(text, who, { strict = true } = {}) {
  const label = ` ${(who?.label ?? "").toLowerCase()} `;
  const plain = text.replace(/[’`]/gu, "'");
  const others = [...plain.matchAll(OTHERS)].map(([word]) => word.toLowerCase()).filter((word) => strict || !PRONOUN.test(word));
  // A name in the middle of a sentence. Many people type names small, so an AI looks for them too.
  const names = [...plain.matchAll(/(?<=[\p{L}\p{N},] )\p{Lu}\p{Ll}+/gu)].map(([word]) => word.toLowerCase());
  // "Tunde saw it too": a big first word with "is", "was", "saw" or "helped" after it can be a name as well.
  const [, first] = plain.match(/^(?!(?:It|This|That|There|What|Everything|Nothing|Something)\b)(\p{Lu}\p{Ll}+) (?:is|has|does|did|had|said|told|saw|knew|made|came|got|went|gave|took|\p{Ll}{2,}(?:s|ed))\b/u) ?? [];
  if (first) names.push(first.toLowerCase());
  for (const [, word] of plain.matchAll(DOES)) if (!NO_NAME.has(word.toLowerCase())) names.push(word.toLowerCase());
  return [...others, ...names].some((word) => !label.includes(` ${word} `));
}

/** "but tunde is never home": many people type names small. A word without "the" or "my" before it that isn't one of these can be a name. */
const DOES = /(?:^|[,.;:!?]\s*|\b(?:and|but|because|cos|coz|cuz|so|when|if|that|like|since|while|then|now|how|what|why)\s)(\p{L}{3,}) (?:is|was|has|had|does|did|never|always|keeps?|kept|says|said|left|took|went|wants?|wanted|thinks?|thought|told|tells|knows?|knew|came|comes|got|gave|gives|made|makes|saw|drinks?|asked|asks|still|also|dey|don|go)\b/giu;
const NO_NAME = new Set("you she they that this there here what who which where when how why everything nothing something anything everybody everyone nobody noone somebody someone people things life money work school food time today tomorrow yesterday tonight love rent church home christmas easter monday tuesday wednesday thursday friday saturday sunday morning night dinner lunch breakfast rice tea coffee music football traffic nepa light power one two all none both some most many much more less sorry thanks thank please and but because just maybe even only also still never always not now then well yes okay true english maths writing talking sleeping cooking".split(" "));

const A_SENTENCE = /(?:^|\s)(?:i|im|i'm|we|you|that|it|its|is|was|are|be|been|so|no|not|dont|don't|because|when|how|what|why|just|please|sorry|late|make|say|tell|have|had|has|do|did|want|need|like|love|miss)(?:\s|$)/iu;

/** Their answer to "Who would you like to tell?" is a name if it is short, and not a sentence. */
export const nameIn = (text) => {
  const plain = String(text).trim();
  return plain.split(/\s+/u).length <= 4 && !A_SENTENCE.test(plain.replace(/^(?:i think|maybe|probably|to|tell)\s+/iu, "")) ? person(plain) : personIn(plain);
};

/** Finds "my aunt" in a text. Null if there is nobody or more than one, or any word for a death or an end: then he asks. */
export function personIn(text) {
  const plain = typed(String(text).replace(/[’`]/gu, "'"));
  if (ENDED.test(plain)) return null;
  const found = new Map();
  for (const [, who] of plain.matchAll(new RegExp(`\\bmy (${BEFORE}(?:${SHE}|${HE}|${THEY}))(?![\\p{L}'])`, "giu"))) found.set(who.toLowerCase().split(" ").at(-1), who);
  if (found.size !== 1) return null;
  const she = /\b(?:she|her|hers)\b/iu.test(plain);
  const he = /\b(?:he|him|his)\b/iu.test(plain);
  return person([...found.values()][0], she === he ? undefined : she ? "she" : "he");
}

/** Without an AI: is the last message still not sent? */
export const notSent = (text) => /^\W*not yet\b|\b(?:did ?n'?t|did not|have ?n'?t|have not|never|not|could ?n'?t|could not|can'?t|cannot)\b.{0,16}\b(?:sen[dt]|write|wrote|written|do it|done it)\b(?! back)/iu.test(text.replace(/[’`]/gu, "'"));

// "write it for me", "can you draft something", "abeg write am", "help me write it"
const ASKS = [
  /\b(?:write|draft|compose|word|type|phrase|finish|make) (?:it|this|that|one|something|smth|sth|am|the (?:message|text|email|letter)|a (?:message|text|email|letter|reply|note)|me (?:a|the|something))\b(?!.*\b(?:to|for) (?:me|us) (?:last|yesterday|every))/iu,
  /\b(?:can|could|will|would|pls|please|abeg) (?:you |u )?(?:pls |please |just )?(?:write|draft|compose)\b/iu,
  /\bhelp me (?:to )?(?:write|draft|word|phrase)\b/iu,
  /\byou (?:write|do) it\b/iu,
  /\bwrite am\b/iu,
];
const THEIR_OWN = /\b(?:i|she|he|they|we|to) (?:should |will |must |need to |want to |have to |had to |didn'?t |never |can'?t |cant |couldn'?t )?(?:write|wrote|draft|type) (?:it|this|that|something|a|the)\b/iu;

/** They ask him to write the message. Without an AI this has to be plain. */
export const asksHim = (text) => ASKS.some((ask) => ask.test(text)) && !THEIR_OWN.test(text);

const MAY_ASK = /\b(?:writ\w*|draft\w*|compos\w*|word|wording|phras\w*|typ(?:e|ing)|generat\w*|script|template|reply|respond|finish|make|do it|help|for me|give me|suggest\w*|put it|what (?:should|do|can|could|would) i (?:say|write|tell|put|text)|you (?:say|tell))\b/iu;

/** An AI thinks so. That counts only if there is a word for it. "I don't know what to say" doesn't ask for anything. */
export const mayAskHim = (text) => MAY_ASK.test(text);
