// The person a message is for. "aunt" becomes "your aunt", "femi" becomes "Femi",
// "girl from Spanish class" becomes "the girl from Spanish class".

import { isSerious } from "../shared/serious.js";

const SHE = "aunt|aunty|auntie|mum|mom|mummy|mommy|mama|mumsy|mother|sister|sis|grandma|gran|granny|nana|grandmother|wife|daughter|girlfriend|gf|niece|landlady|stepmother|stepmum|stepmom|stepsister|goddaughter|stepdaughter|mother.in.law|sister.in.law|daughter.in.law|godmother|madam";
const HE = "dad|daddy|popsie|father|papa|brother|bro|uncle|grandpa|grandad|granddad|grandfather|husband|hubby|son|boyfriend|bf|nephew|stepfather|stepdad|stepbrother|godson|stepson|father.in.law|brother.in.law|son.in.law|godfather";
const THEY = "team lead(?:er)?|mentor|dentist|pharmacist|accountant|team.?mates?|employer|employee|intern|assistant|buddy|bff|pal|line manager|head of department|headmaster|headmistress|principal|crush|parents|grandparents|in.laws|kids|children|siblings|cousins?|friends?|mate|bestie|twin|partner|fianc[eé]e?|ex|oga|boss|manager|supervisor|colleagues?|co.?workers?|team|neighbou?rs?|flatmates?|roommates?|housemates?|landlord|teachers?|lecturer|prof|professor|tutor|coach|pastor|imam|priest|doctors?|nurses?|therapist|clients?|customers?|tenants?|classmates?|students?|child|baby|babe|boo|sweetheart|darling|spouse|family";
const SOMEBODY = "girl|woman|lady|guy|man|boy|kid|person|one|driver|cleaner|tailor|barber|hairdresser|postman|guard|gateman|lawyer|plumber|mechanic|waiter|waitress|cook|chef|trainer|instructor|agent|seller|nanny|babysitter|stranger";
/** "my guy", "my tailor". Not "my one chance" */
const MY_OWN = "girl|lady|guy|man|driver|cleaner|tailor|barber|hairdresser|lawyer|plumber|mechanic|trainer|instructor|nanny|babysitter";
const BEFORE = "(?:(?:old|former|first|best|good|close|big|little|small|older|younger|elder|eldest|only|dear|late|new|ex|two|three|four|other|baby|twin|half|step|foster|family|childhood|school|work|church|gym|uni|university|college|primary|secondary|high|music|football|maths?|english|science|history|driving|class|form|room|online|guy|girl|male|female|\\p{L}+(?:'s|s'))[ -])*";

const RELATION = new RegExp(`^(?:${BEFORE}|(?:[\\p{L}-]+ ){1,2})(?:${SHE}|${HE}|${THEY})s?$`, "iu"); // also "old maths teacher" and "two sisters"
const endsWith = (list) => new RegExp(`(?:^|[ -])(?:${list})$`, "iu");
const SOMEBODY_THERE = new RegExp(`^(?:(?:new|old|nice|young|bus|taxi|school)[ -])?(?:${SOMEBODY})(?: |$)`, "iu");
const NOBODY = /^(?:nobody .*|no.?one .*|he|him|she|her|they|them|it|this|that|these|those|someone|somebody|anyone|anybody|person|people|nobody|no.?one|none|everyone|everybody|me|myself|i|you|we|us|secret|private|idk|i ?d(?:o|u)n'?t know|dunno|not sure|nothing|no idea|no|yes|test|lol|haha)$/iu;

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
    .replace(/^(?:(?:to|tell|for|maybe|probably|i think|i guess|just|only|both|all|um+|its|it's|it is|thats|that's)\s+)+(?:of )?/iu, "")
    .replace(/[.,!?;:]+$/u, "")
    .replace(/^(?:my|your|our|the|a|an|this)\s+/iu, "");
  if (/^that person$/iu.test(who)) return { label: "that person", word: "they" };
  if (!/^\p{L}[\p{L}\p{M}'.\- ]{0,39}$/u.test(who) || who.split(" ").length > 5 || NOBODY.test(who) || NOT_A_NAME.test(who)) return null;
  if (/^\p{Ll}/u.test(who) && Object.hasOwn(TYPED, who.split(" ").at(-1))) return person(who.replace(/\S+$/u, (last) => TYPED[last]), word, text);
  const sure = / and /iu.test(who) ? "they" : endsWith(SHE).test(who) || /^(?:mrs|ms|miss|madam|girl|woman|lady)\b|^(?:aunt|aunty|auntie|sister|mama|mummy|grandma) /iu.test(who) ? "she" : endsWith(HE).test(who) || /^(?:mr|sir|guy|man|boy)\b|\b(?:guy|man)$|^(?:uncle|brother|papa) /iu.test(who) ? "he" : null;
  const said = sure ?? (["she", "he"].includes(word) ? word : "they");
  const [first, ...rest] = who.split(" ");
  if (/^\p{Lu}\p{L}*'s$/u.test(first) && !RELATION.test(first.slice(0, -2))) return { label: who, word: said }; // "Ada's mum"
  if (/^(?:his|her|their)$/iu.test(first) && rest.length) return { label: who.toLowerCase(), word: said }; // "her friend"
  if (RELATION.test(who)) return { label: `your ${small(who)}`, word: said };
  if (/^\p{L}+ and \p{L}+$/u.test(who)) return { label: who.replace(/\p{L}+/gu, (part) => (part === "and" ? part : capital(part))), word: "they" }; // "ada and tunde"
  if (SOMEBODY_THERE.test(who)) return { label: `${new RegExp(`\\b(?:my|your) ${who}`, "iu").test(text) ? "your" : "the"} ${who}`, word: said };
  return { label: [capital(first), ...rest.map((part) => (rest.length < 3 && !SMALL_WORD.test(who) ? capital(part) : part))].join(" "), word: said };
}

const SMALL_WORD = /\b(?:from|at|in|of|next|the|who|that|with|and|to|for|on|is|was|my|i)\b/iu;
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
/** "Old Boss" is written small, but Ada stays Ada in "Ada's friend". */
const small = (who) => who.split(" ").map((part) => (/^\p{Lu}.*'s$/u.test(part) ? part : part.toLowerCase())).join(" ");

// ---- without any AI ----

const ENDED = new RegExp(`\\b(?:died|dead|death|dying|dies|passed (?:away|on)|(?:my|the|her|his|our|their) late|(?:lost|losing) (?:my|our|her|his|their|a|the) (?:${SHE}|${HE}|${THEY}|pregnancy)|funeral|burial|buried|grave|blocked|not to (?:write|call|text))\\b`, "iu");
export { isSerious, isSurelySerious } from "../shared/serious.js";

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
const NO_NAME = new Set("you she they that this half there here what who which where when how why everything nothing something anything everybody everyone nobody noone somebody someone people things life money work school food time today tomorrow yesterday tonight love rent church home christmas easter monday tuesday wednesday thursday friday saturday sunday morning night dinner lunch breakfast rice tea coffee music football traffic nepa light power one two all none both some most many much more less sorry thanks thank please and but because just maybe even only also still never always not now then well yes okay true english maths writing talking sleeping cooking".split(" "));

const A_SENTENCE = /(?:^|\s)(?:i|im|i'm|we|you|he|she|they|he's|she's|hes|shes|they're|that|it|its|is|was|are|be|been|so|no|not|dont|don't|because|when|how|what|why|just|please|sorry|late|make|say|tell|have|had|has|do|did|want|need|like|love|miss)(?:\s|$)/iu;

/** "kasia?? i just said that", "well, my sister": the first part that is a person. Null if there is a longer sentence before it. */
export const nameAtOnce = (text) => {
  const called = String(text).match(/\bname(?:'s| is) (\p{L}{2,})/iu)?.[1];
  if (called) return person(called);
  for (const part of String(text).split(/[.?!,;:()\n]+/u).map((one) => one.trim()).filter(Boolean)) {
    if (part.split(/\s+/u).length > 4 || NOBODY.test(part) || /\b(?:me|you|him|them|us)\b/iu.test(part)) return null;
    const who = NO_NAME.has(part.toLowerCase()) ? null : nameIn(part);
    if (who) return who;
  }
  return null;
};

/** Their answer to "Who would you like to tell?" is a name if it is short, and not a sentence. */
export const nameIn = (text) => {
  const plain = String(text).trim();
  const named = withAName(plain.replace(/[’`]/gu, "'")); // "my brother tunde"
  if (named) return person(named, person(plain.slice(0, plain.indexOf(named)))?.word);
  return plain.split(/\s+/u).length <= 4 && !A_SENTENCE.test(plain.replace(/^(?:i think|maybe|probably|to|tell)\s+/iu, "")) ? person(plain) : personIn(plain);
};

/** "her mum died": then the message isn't for her mum. */
const THEIR_LOSS = new RegExp(`\\b(?:her|his|their) (?:${SHE}|${HE}|${THEY}) (?:has |just |suddenly )*(?:died|passed (?:away|on)|is dead|was buried)\\b`, "giu");
/** "my friend lost her baby": then it is for the friend */
const SHE_LOST = new RegExp(`\\b(?:has |had |just |suddenly )*(?:lost|losing) (?:her|his|their) (?:${SHE}|${HE}|${THEY}|pregnancy)\\b`, "giu");
/** "my friend's mother died": then it is for the friend, too */
/** "my friend's business idea": a message about it is for the friend, if it isn't about a person again */
const OWNS = new RegExp(`\\b(?:my|our) (${BEFORE}(?:${SHE}|${HE}|${THEY}))'s (?!(?:\\p{L}+ )?(?:${SHE}|${HE}|${THEY}|${SOMEBODY})\\b)\\p{L}+`, "iu");
/** They begin to write at once: "mum im sorry i didnt call", "Hey Tunde, sorry for yesterday" */
const CALLS = new RegExp(`^\\W*(?:(?:hey|hi|hello|dear|yo|ok|please|pls|good (?:morning|evening|afternoon)),? )?(?:my )?(${SHE}|${HE}|boss|oga)(?:[,!.]+ ?| )(?=(?:i|i'm|im|i've|ive|sorry|thank|thanks|please|can|could|how|we|you|happy|merry|it)\\b)`, "iu");
/** "my son is being bullied and i want to write to his teacher" */
const TO_HIS = new RegExp(`\\b(?:write|talk|speak|complain|apologi[sz]e|say (?:sorry|thanks|thank you|hi|hello)) to ((?:his|her|their) (?:${SHE}|${HE}|${THEY}))\\b`, "iu");
/** "my teenage daughter": a word that he doesn't know stands between. The label goes without it, because it could be a rude one. */
const WITH_A_WORD = new RegExp(`\\b(?:my|our) (?!(?:and|or|to|for|from|with|by|of|in|on|at|is|was|that|the|${SHE}|${HE}|${THEY})s?\\b)[\\p{L}-]{3,} (${SHE}|${HE}|${THEY})(?![\\p{L}'])`, "iu");
const CALLS_A_NAME = /^\W*(?:hey|hi|hello|dear) (\p{L}{3,14})(?:[,!.]+ | (?=(?:i|i'm|im|sorry|thank|thanks)\b))/iu;
const OF_A_FRIEND = new RegExp(`\\b(?:my|our) ((?:\\p{L}+ )?(?:${SHE}|${HE}|${THEY}))(?:'s|s) (?:${SHE}|${HE}|${THEY}) (?:has |just |suddenly |recently )*(?:died|passed (?:away|on)|is dead|was buried)\\b`, "iu");
const AFTER_IT = /\b(?:the |a )?(?:funeral|burial|death)\b/giu;
const TITLE = "(?:(?:mrs?|ms|miss|dr|aunt|aunty|auntie|uncle|sister|brother|pastor|coach|chief|madam)\\.? )?";
/** Words that only stand before the person whom they want to tell: "say sorry to kasia", "i owe femi 40k", "tell the coach that". */
const TO_WHOM = [
  /\b(?:sorry|thanks|thank you|no|yes|hello|hi|congrat\w*|happy birthday|apologi[sz]e|confess|talk|speak|write|apology) to (WHO)(?=[\s.,;!?]|$)/iu,
  /\btell(?:ing)? (WHO)(?= (?:that|i|im|i'm|i've|ive|about|how|why|the truth|what|to|sorry|he|she|they)\b|[.,;!?]|$)/iu,
  /\bask (WHO)(?= (?:if|for|to|out|about|whether|why)\b|[.,;!?]|$)/iu,
  /\bremind (WHO)(?= (?:that|to|about|of)\b|[.,;!?]|$)/iu,
  /\bthank(?:ed|ing)? (WHO)(?= (?:for|because|and|properly|yet)\b|[.,;!?]|$)/iu,
  /\bowe (WHO)(?= (?:[\d#$₦€£]|an? |some|money|so |lots|my |for))/iu,
  /\b(?:proposal|invitation|offer|gift|present|message|letter|request) from (WHO)(?=[\s.,;!?]|$)/iu,
  /\b(?:miss|avoid(?:ing)?|ignor(?:e|ed|ing)) (WHO)(?= (?:so|a lot|and|but|since|very|for|because)\b|[.,;!?]|$)/iu,
];
const NOT_WHOM = new Set("him her them me us you it that this these those the a an my his hers their our your all some if about off out up back again jokes lies goodbye bye hello god jesus allah others another each only mine yours someone's myself yourself strangers hear say tell ask bother disturb interrupt inform see know have keep leave make let write call come meet help trouble burden disappoint invite change lend give buy pay marriage drugs alcohol sex questions".split(" "));

/** Without "my" before it: a name, or "the coach". */
function whomIn(plain) {
  for (const pattern of TO_WHOM) {
    const [, the] = plain.match(new RegExp(pattern.source.replace("WHO", `(?:the|a|an) ${BEFORE}(?:${SHE}|${HE}|${THEY}|${SOMEBODY})`), "iu")) ?? [];
    if (the) return the;
    const [, name] = plain.match(new RegExp(pattern.source.replace("WHO", `${TITLE}\\p{L}{3,}`), "iu")) ?? [];
    if (name && !NO_NAME.has(name.toLowerCase()) && !NOT_WHOM.has(name.toLowerCase()) && !A_SENTENCE.test(name)) return name;
  }
  return null;
}

/** "my mum's birthday", "my sister's phone": a message about it is for her. */
const THEIRS = new RegExp(`\\b(?:my|our) (${BEFORE}(?:${SHE}|${HE}|${THEY}))(?:'s|s) (?:\\d+(?:st|nd|rd|th) )?(?:surprise |old |new |favou?rite |first |last )?(?:birthday|bday|wedding|party|graduation|engagement|invitation|dinner|phone|car|laptop|camera|book|bike|guitar|jacket|dress|shoes?|charger|umbrella|mug|plate|window|key|money|calls?|messages?|texts?|cooking|food|cake|joke|house|flat|dog|cat|plants?|music|noise|tv|generator|gen|garden|tree|parking)\\b`, "iu");
/** "the nurse who looked after my baby": then it isn't for the baby. */
const WHO_DID = new RegExp(`\\b(?:thank(?:ed|ing)?|tell|ask|sorry to|thanks to|miss|find) (the (?:[\\p{L}-]+ )?(?:${SHE}|${HE}|${THEY}|${SOMEBODY})s?) (?:who|that)\\b`, "iu");

/** "my friend tolu", "from my cousin Ada in june": then it is Tolu. Only if the word after it can't be anything else. */
const WITH_A_NAME = new RegExp(`(?<!\\b(?:help(?:ed|ing)?|let|make|made|see|saw|watch(?:ed)?|hear|heard|have|had) )\\bmy (?:${BEFORE})(?:friend|bestie|cousin|brother|sister|colleague|co.?worker|classmate|roommate|flatmate|neighbou?r|boss|manager|boyfriend|girlfriend|husband|wife|son|daughter|ex),? (?!and\\b)(\\p{L}{3,14})(?=$|[.,;!?\\n]|\\s+(?:and|but|so|since|because|who|from|in|on|at|for|when|after|before|about|a|an|the|some|money|last|this|that|is|was|has|had|does|did|owes?|owed|borrowed|moved|helped|gave|paid|lent|told|said|asked|left|stopped|called|never|always|got|keeps?|still|works|lives|wants|needs|again|now|[\\d#$₦€£])(?![\\p{L}]))`, "iu");
const FITS_AFTER = new Set("a about after again ago all am an and are at be been being by for in is of on so to almost alone alot already also although always another any anymore anyway around as asap away back bad because before big birthday both but by bye call calls can cash congrats congratulations could dearly did does dollars done down each else enough even ever every everyday everything except face far fast first food forever forgive free from full gave get gist give goodbye good got had happy hard has hate have hello help her here him his home hope how hug if instead into job just know last late lately later laugh left less lent like likes long lost lots love loves luck many married may maybe meet merry might miss moved much must myself naira never new news next nice not nothing now off often once only or our out over own owe owes paid past pay please plenty pounds quick quit rather real really rent right sad safe said same saw say says school see sent she should sick since sleep some something sometimes soon sorry still stop stuff such support talk tell text than thank thanks that the their them then there they things think this though thought through time today together told tomorrow tonight too took true truth two under until upset vex very via visit wait want wants was welcome well went were what whenever where while who whole why will wish with without work works would write wrong yesterday yet you young your".split(" "));
for (const verb of "began became broke bought brought built chose cut drank drove ate fell felt fought flew forgot forgave found grew hid hit held hurt kept knew led left lent lost met put ran rang read sang sat shook shot shut slept sold spent spoke stole stood stuck swore taught threw understood woke won wore wrote dey don wan sef abeg group circle move clean cook study drink drive walk run learn play read sing dance travel marry win lose find fix build pack smoke".split(" ")) FITS_AFTER.add(verb);
const NAMES_LIKE_WORDS = new Set("ahmed mohammed mohamed muhammed fred ted jared saeed waheed rasheed majeed hamed hameed khaled waleed alfred emily sally molly billy lily kelly carly holly polly ally willy nelly beverly kimberly sterling james chris thomas dennis agnes charles lucas marcus nicholas tobias elias matthias jonas andreas iris alexis travis curtis louis lewis francis frances doris gladys idris yunus abbas silas".split(" "));
function withAName(plain) {
  const [, name] = plain.match(WITH_A_NAME) ?? [];
  const word = name?.toLowerCase();
  if (!word || FITS_AFTER.has(word) || NO_NAME.has(word) || NOT_WHOM.has(word) || NO_PERSON.has(word) || A_SENTENCE.test(word) || RELATION.test(word)) return null; // "my ex boyfriend still"
  return NAMES_LIKE_WORDS.has(word) || !/(?:ly|ing|ed|s)$/u.test(word) ? name : null;
}

/** The text begins with them: "a friend from school keeps asking me for money", "the barber messed up my hair". Not "a friend told me that". */
const BEGINS_WITH = /^\W*(?:the|this|that|a|an|one) ((?:[\p{L}-]+ )?(?:friend|colleague|co.?worker|classmate|roommate|flatmate|neighbou?r|client|customer|tenant|landlord|teacher|lecturer|professor|tutor|coach|pastor|nurse|student|stranger|driver|cleaner|tailor|barber|hairdresser|postman|guard|gateman|lawyer|plumber|mechanic|waiter|waitress|cook|chef|trainer|instructor|agent|seller|nanny|babysitter))(?= \p{L})(?! (?:just |once |always )?(?:told|tells|said|says|thinks|thought|advised|suggested|recommended)\b)/iu;
/** "the girl i met on the train", "i was mean to a girl in school": then it is the girl */
const THAT_ONE = new RegExp(`^\\W*(?:the|this|that|a) ((?:[\\p{L}-]+ )?(?:girl|woman|lady|guy|man|boy)) (?:i|from|who|that|at|in|on|next)\\b|\\b(?:to|with|about|(?:i|i've) (?:\\p{L}+ )?(?:ghosted|hurt|ignored|blocked|insulted|dumped|rejected|upset|disappointed|like|love|miss)) (?:the|this|that|a) ((?:[\\p{L}-]+ )?(?:girl|woman|lady|guy|man|boy))\\b`, "iu");

/** Somebody has asked them out, proposed or offered something, and they don't say who: "a guy asked me out". Then it is "the guy", or "that person". */
const ASKED_THEM = new RegExp(`\\b(?:(someone|somebody|a person|he|she|they)|(?:a|an|this|that|the|some|one) ((?:[\\p{L}-]+ )?(?:${SOMEBODY}|friend|colleague|neighbou?r|classmate|co-?worker)))(?: (?:who|that|from [\\p{L} ]{2,20}|in [\\p{L} ]{2,20}|at [\\p{L} ]{2,20}))?(?: (?:just|really|has|have|keeps?|kept|always|still|again))* (?:asked me (?:out|to (?:marry|be|go out|date))|asking me out|propos\\w+|(?:wants?|wanted) (?:to (?:marry|date|be with|go out with|kiss|see)|me)\\b|likes? me|loves? me|fell for me|has a crush|have a crush|flirts?)`, "iu");
const A_PROPOSAL = /\b(?:(?:a|an|the|his|her|this|that|my|some) )?(?:marriage |love |business |job )?(?:proposals?|love letter|date request)\b|\basked me out\b|\bpropos(?:ed|es|ing) to me\b/iu;
export function whoAsked(text) {
  const plain = String(text).replace(/[’`]/gu, "'");
  const [whole, , somebody] = plain.match(ASKED_THEM) ?? [];
  if (!whole && !A_PROPOSAL.test(plain)) return null;
  const word = /\b(?:she|her|girl|woman|lady)\b/iu.test(plain) ? "she" : /\b(?:he|him|his|guy|man|boy)\b/iu.test(plain) ? "he" : "they";
  return (somebody && person(somebody, word, plain)) || { label: "that person", word };
}

/** "ada", and nothing else */
function justAName(plain) {
  const word = plain.trim().replace(/[.!?]+$/u, "").toLowerCase();
  if (!/^\p{L}{3,14}$/u.test(word) || FITS_AFTER.has(word) || NO_NAME.has(word) || NOT_WHOM.has(word) || NO_PERSON.has(word) || A_SENTENCE.test(word)) return null;
  return NAMES_LIKE_WORDS.has(word) || !/(?:ly|ing|ed|s)$/u.test(word) ? person(word) : null;
}
const NO_PERSON = new Set("hey yo sup test testing debt loan fees salary exam birthday wedding divorce breakup break secret truth lie fight message letter text email reply answer question story idea dunno nah nope yep sure cool lol haha hmm guys man bro robot friend friends computer claude chatgpt start begin send write bored sad angry lonely tired drunk sick gay pregnant scared afraid broke shy nobody everyone someone anyone family friendship job boredom guilt shame regret apology confession proposal invitation christmas party trip holiday travel phone laptop car house shoe shoes shirt dress bag book bike money wallet watch jacket charger umbrella key keys plate pot food office room door window number picture pictures dog cat gift present place wife's husband's".split(" "));

/** "i'm not going to my cousins wedding bc of my ex": then it isn't for the ex. */
const A_REASON = /\b(?:because|bc|bcs|bcos|cos|coz|cuz) of (?:my|the|an?|his|her|their) (?:\p{L}+ )?\p{L}+/giu;
const ONE_OF = /\bone of my ((?:\p{L}+ )?(?:friend|colleague|co.?worker|cousin|classmate|brother|sister|teacher|neighbou?r|student|aunt|uncle|client|customer|roommate|flatmate|niece|nephew|son|daughter))s\b/giu;

/** Many people leave out the ' in "my sister's husband". */
const NO_MARK = new RegExp(`\\b((?:my|our) (?:\\p{L}+ )?(?:${SHE}|${HE}|friend|neighbou?r|colleague|cousin|roommate|flatmate|classmate|teacher|kid|partner|ex))s (?=(?:${SHE}|${HE}|${THEY})\\b)`, "giu");
const A_PARENT = "mum|mummy|mom|mommy|mother|mama|dad|daddy|father|papa";
const BOTH = new RegExp(`\\bmy (?:${A_PARENT}) and (?:my )?(?:${A_PARENT})\\b`, "giu");

/** Finds "my aunt" in a text, or "kasia" in "say sorry to kasia". Null if there is nobody or more than one, or any word for a death: then he asks. */
export function personIn(text) {
  const words = String(text).replace(ONE_OF, "my $1").replace(BOTH, "my parents").replace(NO_MARK, "$1's ");
  const without = words.replace(A_REASON, "");
  return without === words || ENDED.test(words) ? find(words) : find(without) ?? find(words);
}

function find(text) {
  const all = typed(text.replace(/[’`]/gu, "'"));
  const without = all.replace(THEIR_LOSS, "").replace(SHE_LOST, "");
  const plain = without === all ? all : without.replace(AFTER_IT, "");
  const [, friend] = plain.match(OF_A_FRIEND) ?? [];
  if (friend) return person(friend, undefined, plain);
  if (ENDED.test(plain)) return null;
  const [, did] = plain.match(WHO_DID) ?? plain.match(TO_HIS) ?? [];
  if (did) return person(did, undefined, plain);
  const found = new Map();
  for (const [, who] of plain.matchAll(new RegExp(`\\b(?:my|our) (${BEFORE}(?:(?:${SHE}|${HE})s?|${THEY}|${MY_OWN}))(?![\\p{L}']|[ -]in[ -]law)`, "giu"))) found.set(who.toLowerCase().split(" ").at(-1), who);
  const [, theirs] = plain.match(THEIRS) ?? [];
  if (theirs) found.delete(`${theirs.toLowerCase().split(" ").at(-1)}s`); // "my best friends birthday" is about one friend
  if (found.size + (theirs ? 1 : 0) > 1) return null;
  const whom = theirs ?? (found.size ? null : whomIn(plain));
  if (!found.size && !whom) {
    const [, one, two] = plain.match(THAT_ONE) ?? plain.match(BEGINS_WITH) ?? plain.match(OWNS) ?? plain.match(WITH_A_WORD) ?? plain.match(CALLS) ?? [];
    const [, name] = one || two ? [] : plain.match(CALLS_A_NAME) ?? [];
    if (name && !FITS_AFTER.has(name.toLowerCase()) && !NO_NAME.has(name.toLowerCase()) && !NOT_WHOM.has(name.toLowerCase()) && !NO_PERSON.has(name.toLowerCase())) return person(name);
    return whoAsked(plain) ?? (one || two ? person(one ?? two, undefined, plain) : justAName(plain));
  }
  const she = /\b(?:she|her|hers)\b/iu.test(plain);
  const he = /\b(?:he|him|his)\b/iu.test(plain);
  const word = she === he ? undefined : she ? "she" : "he";
  const named = !theirs && found.size ? withAName(plain) : null;
  return named ? person(named, word ?? person([...found.values()][0])?.word) : person(whom ?? [...found.values()][0], word, plain);
}

/** Without an AI: is the last message still not sent? */
export const notSent = (text) => /^\W*not yet\b|\b(?:did ?n'?t|did not|have ?n'?t|have not|never|not|could ?n'?t|could not|can'?t|cannot)\b.{0,16}\b(?:sen[dt]|write|wrote|written|do it|done it)\b(?! back)/iu.test(text.replace(/[’`]/gu, "'"));

/** Without an AI: how did it go? Only if they say it plainly. "heard" if not: then he thanks them for telling him. */
export function howItWent(text) {
  const words = String(text).toLowerCase().replace(/[’`]/gu, "'");
  if (notSent(words)) return "unsent";
  if (/\b(?:no|any) (?:answer|reply|response)\b|\b(?:has ?n'?t|have ?n'?t|did ?n'?t|not|never|nothing)\b.{0,14}\b(?:answer\w*|repl\w+|respon\w+|said anything|back|read it|seen it|yet)\b|\bstill waiting\b|\bon read\b|\bblue ticks?\b/u.test(words)) return "waiting";
  if (isSerious(words)) return "heard";
  if (/\b(?:not|n't|was ?nt) (?:even )?(?:mad|angry|upset)\b/u.test(words)) return "good";
  if (/\b(?:not|never|but|wish|if|almost)\b|n't\b/u.test(words)) return "heard";
  if (/\b(?:blocked me|shouted|insulted|said no|refused|hates? me|(?:is|was|got|so|very) (?:angry|mad)|hung up|went bad\w*|bad)\b/u.test(words)) return "bad";
  return /\b(?:called me|called back|wrote back|replied|answered|laughed|smiled|hugged|thanked me|forgave|forgiven|said yes|so happy|(?:was|is) happy|we(?:'re| are|re) (?:fine|good|ok|okay|friends)|went (?:well|good|great|fine|ok)|good|great|fine|perfect)\b/u.test(words) ? "good" : "heard";
}

// "write it for me", "can you draft something", "abeg write am", "help me write it"
const ASKS = [
  /\b(?:write|draft|compose|word|type|phrase) (?:it|this|that|one|something|smth|sth|am|the (?:message|text|email|letter)|a (?:message|text|email|letter|reply|note)|me (?:a|the|something))\b(?!.*\b(?:to|for) (?:me|us) (?:last|yesterday|every))/iu,
  /\b(?:finish|make) (?:(?:it|this|that|one|something) (?:for me|pls|please|sound|look|read|nicer?|better)|(?:me )?(?:a|the) (?:message|text|email|letter|reply|note))\b/iu, // never "i don't want to make it awkward"
  /\b(?:can|could|will|would|pls|please|abeg) (?:you |u )?(?:pls |please |just )?(?:write|draft|compose)\b/iu,
  /\bhelp me (?:to )?(?:write|draft|word|phrase)\b/iu,
  /\byou (?:write|do) it\b/iu,
  /\bwrite am\b/iu,
];
const THEIR_OWN = /\b(?:i|i'?ll|she|he|they|we|to) (?:should |will |would |can |could |must |need to |want to |have to |had to |didn'?t |never |can'?t |cant |couldn'?t )?(?:just |also )?(?:write|wrote|draft|type) (?:it|this|that|something|a|the)\b|\b(?:write|do|say|send|text) (?:it |that |this )?(?:by )?myself\b/iu;

/** They ask him to write the message. Without an AI this has to be plain. */
export const asksHim = (text) => ASKS.some((ask) => ask.test(text)) && !THEIR_OWN.test(text);

const MAY_ASK = /\b(?:writ\w*|draft\w*|compos\w*|word|wording|phras\w*|typ(?:e|ing)|generat\w*|script|template|reply|respond|finish|make|do it|help|for me|give me|suggest\w*|put it|what (?:should|do|can|could|would) i (?:say|write|tell|put|text)|you (?:say|tell))\b/iu;

/** An AI thinks so. That counts only if there is a word for it. "I don't know what to say" doesn't ask for anything. */
export const mayAskHim = (text) => MAY_ASK.test(text);
