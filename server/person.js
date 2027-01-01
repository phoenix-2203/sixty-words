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
  if (/^that person$/iu.test(who)) return { label: "that person", word: "they" };
  if (!/^\p{L}[\p{L}\p{M}'.\- ]{0,39}$/u.test(who) || who.split(" ").length > 5 || NOBODY.test(who) || NOT_A_NAME.test(who)) return null;
  if (/^\p{Ll}/u.test(who) && Object.hasOwn(TYPED, who.split(" ").at(-1))) return person(who.replace(/\S+$/u, (last) => TYPED[last]), word, text);
  const sure = endsWith(SHE).test(who) || /^(?:mrs|ms|miss|madam|girl|woman|lady)\b|^(?:aunt|aunty|auntie|sister|mama|mummy|grandma) /iu.test(who) ? "she" : endsWith(HE).test(who) || /^(?:mr|sir|guy|man|boy)\b|\b(?:guy|man)$|^(?:uncle|brother|papa) /iu.test(who) ? "he" : null;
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

const ENDED = /\b(?:died|dead|death|dying|dies|passed (?:away|on)|late|lost|funeral|burial|buried|grave|blocked|not to (?:write|call|text))\b/iu;
const SERIOUS = /\b(?:died|dead|death|dying|dies|die|kill\w*|funeral|burial|buried|grave|grief|griev\w*|mourn\w*|passed (?:away|on)|cancer|tumou?r|leuk\w*|chemo\w*|terminal|hospice|coma|transplant|dialysis|diabet\w*|epilep\w*|seizures?|asthma|malaria|typhoid|covid|infection|bleed\w*|paralys\w*|wheelchair|heart attack|heart failure|kidneys?|(?:lost|losing) (?:the|her|his|our|my|a) (?:baby|babies|child|son|daughter|mum|mom|dad|mother|father|husband|wife|brother|sister|friend)|stroke|dementia|alzheimer\w*|parkinson\w*|hiv|sickle|diagnos\w*|hospi\w*|icu|surgery|operation|blood tests?|test results?|biops\w*|lumps?|(?:body|brain|ct|mri) scans?|ill|illness|sick|sickness|disease|miscarr\w*|stillborn|abort\w*|suicid\w*|self.?harm\w*|overdos\w*|hurts? me|hits?|hitting|beats?|beating|slap\w*|punch\w*|rap(?:e|ed|ist)|abus\w*|molest\w*|assault\w*|threat\w*|stalk\w*|violen\w*|unsafe|danger\w*|blackmail\w*|accident|crash\w*|kidnap\w*|depress\w*|addict\w*|rehab)\b/iu;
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
  return plain.split(/\s+/u).length <= 4 && !A_SENTENCE.test(plain.replace(/^(?:i think|maybe|probably|to|tell)\s+/iu, "")) ? person(plain) : personIn(plain);
};

/** "her mum died": then the message isn't for her mum. */
const THEIR_LOSS = new RegExp(`\\b(?:her|his|their) (?:${SHE}|${HE}|${THEY}) (?:has |just |suddenly )*(?:died|passed (?:away|on)|is dead|was buried)\\b`, "giu");
const AFTER_IT = /\b(?:the |a )?(?:funeral|burial|death)\b/giu;
const TITLE = "(?:(?:mrs?|ms|miss|dr|aunt|aunty|auntie|uncle|sister|brother|pastor|coach|chief|madam)\\.? )?";
/** Words that only stand before the person whom they want to tell: "say sorry to kasia", "i owe femi 40k", "tell the coach that". */
const TO_WHOM = [
  /\b(?:sorry|thanks|thank you|no|yes|hello|hi|congrat\w*|happy birthday|apologi[sz]e|confess|talk|speak|write|apology) to (WHO)(?=[\s.,;!?]|$)/iu,
  /\btell (WHO)(?= (?:that|i|im|i'm|i've|ive|about|how|why|the truth|what|to|sorry|he|she|they)\b|[.,;!?]|$)/iu,
  /\bask (WHO)(?= (?:if|for|to|out|about|whether|why)\b|[.,;!?]|$)/iu,
  /\bthank(?:ed|ing)? (WHO)(?= (?:for|because|and|properly|yet)\b|[.,;!?]|$)/iu,
  /\bowe (WHO)(?= (?:[\d#$₦€£]|an? |some|money|so |lots|my |for))/iu,
  /\b(?:proposal|invitation|offer|gift|present|message|letter|request) from (WHO)(?=[\s.,;!?]|$)/iu,
  /\b(?:miss|avoid(?:ing)?|ignor(?:e|ed|ing)) (WHO)(?= (?:so|a lot|and|but|since|very|for|because)\b|[.,;!?]|$)/iu,
];
const NOT_WHOM = new Set("him her them me us you it that this these those the a an my his hers their our your all some if about off out up back again jokes lies goodbye bye hello god jesus allah others another each only mine yours someone's myself yourself strangers hear say tell ask bother disturb interrupt inform see know have keep leave make let write call come meet help trouble burden disappoint invite change lend give buy pay marriage drugs alcohol sex questions".split(" "));

/** Without "my" before it: a name, or "the coach". */
function whomIn(plain) {
  for (const pattern of TO_WHOM) {
    const [, the] = plain.match(new RegExp(pattern.source.replace("WHO", `the (?:${SHE}|${HE}|${THEY}|${SOMEBODY})`), "iu")) ?? [];
    if (the) return the;
    const [, name] = plain.match(new RegExp(pattern.source.replace("WHO", `${TITLE}\\p{L}{3,}`), "iu")) ?? [];
    if (name && !NO_NAME.has(name.toLowerCase()) && !NOT_WHOM.has(name.toLowerCase()) && !A_SENTENCE.test(name)) return name;
  }
  return null;
}

/** "my mum's birthday", "my sister's phone": a message about it is for her. */
const THEIRS = new RegExp(`\\bmy (${BEFORE}(?:${SHE}|${HE}|${THEY}))(?:'s|s) (?:\\d+(?:st|nd|rd|th) )?(?:birthday|bday|wedding|party|graduation|engagement|invitation|dinner|phone|car|laptop|camera|book|bike|guitar|jacket|dress|shoes?|charger|umbrella|mug|plate|window|key|money|calls?|messages?|texts?|cooking|food|cake|joke|house|flat|dog|cat|plants?)\\b`, "iu");
/** "the nurse who looked after my baby": then it isn't for the baby. */
const WHO_DID = new RegExp(`\\b(?:thank(?:ed|ing)?|tell|ask|sorry to|thanks to|miss|find) (the (?:[\\p{L}-]+ )?(?:${SHE}|${HE}|${THEY}|${SOMEBODY})) (?:who|that)\\b`, "iu");

/** "my friend tolu", "from my cousin Ada in june": then it is Tolu. Only if the word after it can't be anything else. */
const WITH_A_NAME = new RegExp(`\\bmy (?:${BEFORE})(?:friend|bestie|cousin|brother|sister|colleague|co.?worker|classmate|roommate|flatmate|neighbou?r|boss|manager|boyfriend|girlfriend|husband|wife|son|daughter|ex),? (?!and\\b)(\\p{L}{3,14})(?=$|[.,;!?\\n]|\\s+(?:and|but|so|since|because|who|from|in|on|at|for|when|after|before|about|a|an|the|some|money|last|this|that|is|was|has|had|does|did|owes?|owed|borrowed|moved|helped|gave|paid|lent|told|said|asked|left|stopped|called|never|always|got|keeps?|still|works|lives|wants|needs|again|now|[\\d#$₦€£])(?![\\p{L}]))`, "iu");
const FITS_AFTER = new Set("a about after again ago all am an and are at be been being by for in is of on so to almost alone alot already also although always another any anymore anyway around as asap away back bad because before big birthday both but by bye call calls can cash congrats congratulations could dearly did does dollars done down each else enough even ever every everyday everything except face far fast first food forever forgive free from full gave get gist give goodbye good got had happy hard has hate have hello help her here him his home hope how hug if instead into job just know last late lately later laugh left less lent like likes long lost lots love loves luck many married may maybe meet merry might miss moved much must myself naira never new news next nice not nothing now off often once only or our out over own owe owes paid past pay please plenty pounds quick quit rather real really rent right sad safe said same saw say says school see sent she should sick since sleep some something sometimes soon sorry still stop stuff such support talk tell text than thank thanks that the their them then there they things think this though thought through time today together told tomorrow tonight too took true truth two under until upset vex very via visit wait want wants was welcome well went were what whenever where while who whole why will wish with without work works would write wrong yesterday yet you young your".split(" "));
const NAMES_LIKE_WORDS = new Set("ahmed mohammed mohamed muhammed fred ted jared saeed waheed rasheed majeed hamed hameed khaled waleed alfred emily sally molly billy lily kelly carly holly polly ally willy nelly beverly kimberly sterling james chris thomas dennis agnes charles lucas marcus nicholas tobias elias matthias jonas andreas iris alexis travis curtis louis lewis francis frances doris gladys idris yunus abbas silas".split(" "));
function withAName(plain) {
  const [, name] = plain.match(WITH_A_NAME) ?? [];
  const word = name?.toLowerCase();
  if (!word || FITS_AFTER.has(word) || NO_NAME.has(word) || NOT_WHOM.has(word) || A_SENTENCE.test(word)) return null;
  return NAMES_LIKE_WORDS.has(word) || !/(?:ly|ing|ed|s)$/u.test(word) ? name : null;
}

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

/** Finds "my aunt" in a text, or "kasia" in "say sorry to kasia". Null if there is nobody or more than one, or any word for a death: then he asks. */
export function personIn(text) {
  const all = typed(String(text).replace(/[’`]/gu, "'"));
  const without = all.replace(THEIR_LOSS, "");
  const plain = without === all ? all : without.replace(AFTER_IT, "");
  if (ENDED.test(plain)) return null;
  const [, did] = plain.match(WHO_DID) ?? [];
  if (did) return person(did, undefined, plain);
  const found = new Map();
  for (const [, who] of plain.matchAll(new RegExp(`\\bmy (${BEFORE}(?:${SHE}|${HE}|${THEY}))(?![\\p{L}'])`, "giu"))) found.set(who.toLowerCase().split(" ").at(-1), who);
  const [, theirs] = plain.match(THEIRS) ?? [];
  if (theirs) found.delete(`${theirs.toLowerCase().split(" ").at(-1)}s`); // "my best friends birthday" is about one friend
  if (found.size + (theirs ? 1 : 0) > 1) return null;
  const whom = theirs ?? (found.size ? null : whomIn(plain));
  if (!found.size && !whom) return whoAsked(plain);
  const she = /\b(?:she|her|hers)\b/iu.test(plain);
  const he = /\b(?:he|him|his)\b/iu.test(plain);
  const word = she === he ? undefined : she ? "she" : "he";
  const named = !theirs && found.size ? withAName(plain) : null;
  return named ? person(named, word ?? person([...found.values()][0])?.word) : person(whom ?? [...found.values()][0], word);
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
