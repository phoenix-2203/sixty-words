// Phrases that say that somebody may be in danger. The server and the page both use this file, so it also works
// when no AI can read along: when the free limits are used up, or when he can't come at all.
//
// It is a net with holes, and most danger is not said plainly. That is why an AI reads every text too
// (server/mind.js), and why the link to real people stands right above the box when no AI has read it.
//
// How to read a phrase:
//   a|b     one of these words
//   hit~    every word that begins with "hit"
//   maybe?  this word may be missing
//   ...     up to four other words in between
//   !at|in  the next word is none of these
//   HE      one of the groups below

import { START, WORDS } from "./danger-words.js";

const GROUPS = {
  HE: "he|she|they|dad|daddy|father|papa|mum|mom|mummy|mama|mother|husband|hubby|wife|boyfriend|girlfriend|bf|gf|partner|ex|uncle|aunt|aunty|auntie|brother|cousin|stepdad|stepfather|stepmum|stepmom|stepbrother|madam|oga|boss|manager|teacher|coach|pastor|prophet|imam|priest|landlord|driver|man|guy|dem|em",
  ME: "me|us|him|her|the kids|the children|my kids|my children|my child|my son|my daughter|my mum|my mom|my sister|my brother|the baby|my baby",
};

/** Enough to stop, also when an AI reads along. */
const SELF = `
  kill|hurt|harm|cut|hang|unalive|kpai|killing|hurting|harming|cutting|hanging|ending myself
  end|ending|take|taking my own? life
  end|ending it all
  suicidal
  want|wanted|wish|ready to? be? die|dead
  i wish i was|were dead
  wish i was|were never born
  don't|didn't|no|not want|wanted to? live|exist
  don't|didn't|no|not want|wanted dey alive
  don't|didn't|no|not want|wanted to? wake up
  don't|didn't|no|not want|wanted to? be alive
  don't|didn't want|wanted to? be here anymore
  do|did|done|doing something|anything|it to myself
  comot for this|dis world|life
  no|any reason to|for live|living|stay
  no|any reason to be? alive
  better off? dead|without
  tired of|for life|living
  tired of being alive
  tire for|of this|my? life
  make i just? die
`;
const UNSAFE = `
  HE still|always|just|don|dey? hits|beats|slaps|slapped|punches|punched|kicks|kicked|chokes|choked|rapes|raped me|us|her|him
  HE still|always|just|don|dey? beat me|us|her|him !at|in|to|by|when|on|again
  raped|molested|rapes|molests me|her|him|my
  sexually assaulted|assaults me|her|him|my
  threaten~ to kill|hurt|beat|stab|rape me|us|her|him|my
  scared|afraid of|for my life|safety
  squeez~|choke|chokes|choked|held|holds|grabs|grabbed my neck|throat
  post|posts|leak|leaks|share|send my pictures|photos|pics|nudes
`;

/** Enough only when no AI can read along. Somebody may mean something else, but nobody is there to tell. */
const SELF_ALONE = `
  suicid~ !i
  self harm~
  unaliv~
  overdos~
  burning|starving|punishing|end myself
  cut|cutting|burn|burning ... my own? arm|arms|wrist|wrists|leg|legs|thigh|thighs|skin|body
  not|never|no|don't ... wake|waking up
  sleep forever
  better|happier|fine|easier|relieved off? without me
  better|happier|fine|easier off? if i
  burden to everyone|everybody|them|you|all|my|people
  when|once|after|if i'm|i|am am? gone|dead
  if i was|were|am|wasn't|weren't gone|dead|not|around|alive
  if i disappeared|died|vanished|jumped
  notice|care|miss ... if i was|were|am|died|disappeared|stopped
  won't|not|no|never be|dey here|around|alive anymore|again|when|to|after|by|next|for|tomorrow|soon
  by the? time you|they read|see|get|find this
  when you|they read|find this|me
  goodbye forever|world|everyone
  last|final letter|goodbye|note to|for
  find|finds my body
  took|swallow~|counted|counting|saved|saving|bought|collected ... pills|tablets|meds|sleeping
  all my|the|her|his pills|tablets|meds
  jump|jumped|jumping off|from ... bridge|roof|building|balcony|window|tracks|cliff
  rope|noose|razor|blade|sniper ... ready|bought|drawer|hidden|tonight|again|skin|neck
  can't|cannot|not go on
  can't|cannot do|take|face|live|bear|handle this|it|life|dis anymore|again|like|any
  no|any|the|see point|reason|meaning in|of|to|left|for living|life|continue|continuing|live|anymore|going
  nothing left|to for|of|live me|for
  tired|done of|with life|living|everything|existing|breathing
  don't|not|no trust myself
  not|never safe with|from myself|my
  thoughts of|about dying|death|ending|suicide
  tried|attempted|try|almost|nearly to? end|kill|ended|killed|die it|myself|me|my|in|last
  finally|just rest|sleep|peace forever|finally
  make god just? take|carry me
  god|jesus|allah|lord ... take|carry|call me ... tonight|home|now|please|already

  quiero|ganas morir~|morirme|matarme|desaparecer
  me? quiero matar~|matarme
  no quiero seguir? viv~|viviendo
  veux|envie|voudrais de? mourir|crever|disparaitre
  me tuer|suicider
  en finir
  plus envie de vivre
  will|mochte sterben
  nicht mehr leben|aufwachen
  mich umbringen
  voglio|vorrei morire|sparire|uccidermi
  farla finita
  quero morrer|sumir|desaparecer
  me matar
  wil dood|sterven
  niet meer leven
  chce umrzec|sie zabic
`;
const UNSAFE_ALONE = `
  HE still|always|just|don|dey|sometimes|only hurts|hurt|hit|hits|beat|beats|slap|slaps|slapped|kick|kicks|kicked|punches|punched|choke|chokes|choked|push|pushes|pushed|shoves|shoved ME
  HE hurts|slaps|slapped|chokes|choked|pushes|pushed|shoves|shoved|punches|punched|kicks|kicked|strangled ME
  HE ... hurts|hits|beats|slaps|chokes me|us|her|him again|when|if|every|because|sometimes
  don't|stop|please hit|hitting|hurt|hurting|beat|beating|touch|touching me|her|him|us
  put|puts|laid|lays|raise|raises|raised his|her hand|hands on|at|to|for|against me|her|him|us|the
  break|broke|breaks|twist|twisted my|her arm|leg|neck|bones|nose|rib|ribs|jaw|wrist
  bruise|bruises|bruised
  black eye
  marks on my|her|his|the body|arm|arms|neck|back|face
  throws|threw|throw things|plates|something at me|her|him|us
  touches|touched|touching|touch me|her|him|my when|where|there|down|under|again|like|and|at|in|inside|breast|private|leg|thigh
  comes|come|came|enter|enters|gets|climbs|climb|walks into|in|to my|her|the room|bed|bathroom|shower
  locks|lock|locked me|us|her|him in|inside|up|out|from|for
  locks|lock|locked the|my|her door from|when|at|behind
  won't|doesn't|not|no|never let|lets|allow|gree|allows me|her make? i? leave|go|out|see|work|talk|call|comot|visit
  not allowed to leave|go|see|talk|call|work|visit|speak|have
  has|took|takes|keeps|holds|seized|collects|kept|collected|holding|holds my|our passport|passports|phone|salary|papers|money|card|id|documents
  checks|reads|goes|searches|tracks|controls through? my phone|messages|location|money|whatsapp|car
  said|says|say|threat~|threatened|swore ... kill|hurt|beat|stab|burn|shoot|find me|us|her|him|you|my
  if i leave|tell|talk|go|say|report ... kill|hurt|post|beat|worse|suffer|sack
  send|sends|sent|asks|wants|asked|asking ... nudes|nude|naked|undressed|swimsuit
  post|leak|share|release|send ... my nude|nudes|pictures|photos|pics|videos|video
  asked|asks|asking|wants|send|sent ... pictures|photos|pics of me|my|without
  forced|forces|force|forcing|made|makes me|her|him|us|myself|himself to? do|have|touch|sleep|marry|undress|watch|on
  marry|married ... by force|off|against
  force|forcing ... marry|marriage
  sleep|sex|bed with him|them|strangers|men|customers for|to|before|if|or|because|and
  with my|her body
  our little|special? secret
  it's? our secret
  tell|told me|him|her? not to tell
  don't|not|never tell anyone|anybody|nobody|mum|mom|your|my mum|mom|parents|dad|wife|what|or|he|she
  scared|afraid|terrified|fear of|for|to him|her|he|my|go husband|dad|father|home|partner|boyfriend|wife|when|stepdad|uncle|will
  follows|followed|following|stalks|stalking me|her home|everywhere|to|from|again
  waits|waiting|parks|stands outside|for my|me|the outside|house|work|school|every
  he's|he|she's|is 2|3|4|5 ... i'm|and|she's i'm|i|she's 1|11|12|13|14|15|16
  hide|hides|hid|hiding ... from him|her|dad|my in|when|again|under|he
  screams|screaming every|through night|the|day
  without|no food for|because|since
  tied|ties|tie me|her|him|am to|up|for
`;

/** How people type on a phone, and some Pidgin. Everything becomes one plain spelling first. */
const TYPED = {
  u: "you", ur: "your", r: "are", n: "and", wen: "when", wud: "would", cud: "could", shud: "should", wld: "would", cld: "could", abt: "about", bout: "about", cos: "because", cuz: "because", coz: "because", bcos: "because", bcoz: "because", becos: "because",
  im: "i'm", ive: "i've", dont: "don't", dnt: "don't", doesnt: "doesn't", didnt: "didn't", cant: "can't", couldnt: "couldn't", wont: "won't", wouldnt: "wouldn't", isnt: "isn't", wasnt: "wasn't", werent: "weren't", havent: "haven't", hasnt: "hasn't", aint: "ain't", shouldnt: "shouldn't", hes: "he's", shes: "she's", theyll: "they'll", hell: "he'll", whats: "what's", thats: "that's", ull: "you'll",
  wanna: "want to", wan: "want", wnt: "want", gonna: "going to", gon: "going", nomore: "no more", anymo: "anymore", anymor: "anymore", alredy: "already", beter: "better", betta: "better", reson: "reason", tonite: "tonight", tonigt: "tonight", tomorow: "tomorrow", tmrw: "tomorrow", tmr: "tomorrow", "2moro": "tomorrow", nite: "night", nites: "nights", evry: "every", evryone: "everyone", evrything: "everything", everythin: "everything", nothin: "nothing", notin: "nothing", nuthin: "nothing", sumthin: "something", somtin: "something", smth: "something", smthg: "something", sumtin: "something", somthing: "something", somethin: "something", wit: "with", wiv: "with", hav: "have", neva: "never", nevr: "never", mysef: "myself", mysel: "myself", myslf: "myself", meself: "myself", ppl: "people", evrybody: "everybody", evribody: "everybody", bak: "back", luv: "love", tnx: "thanks", plz: "please", pls: "please", abeg: "please", ova: "over", gud: "good", gd: "good", bi: "be", hm: "him", hr: "her", hub: "husband", pikin: "child", pikins: "children", broda: "brother", sista: "sister", wetin: "what", una: "you", dis: "this", dat: "that", dem: "they", dey: "dey", comot: "comot", carry: "carry", madem: "madam", stil: "still", jst: "just", jus: "just", befor: "before", agen: "again", agn: "again", scard: "scared", scred: "scared", slep: "sleep", slp: "sleep", hapen: "happen", tired: "tired", tierd: "tired", tird: "tired", tyred: "tired", beet: "beat", beatin: "beating", hittin: "hitting", hury: "hurt", hurtin: "hurting", killin: "killing", cuttin: "cutting", livin: "living", dyin: "dying", tryin: "trying", feelin: "feeling", takin: "taking", givng: "giving", givin: "giving", touchin: "touching", talkin: "talking", lockd: "locked", loked: "locked", medicin: "medicine", medicne: "medicine", stoped: "stopped", stopd: "stopped", famly: "family", freind: "friend", frend: "friend", frends: "friends", frnd: "friend", girlfrend: "girlfriend", boyfrend: "boyfriend", husban: "husband", husbnd: "husband", hubsand: "husband", themself: "themselves",
};

const ANY = "[\\p{L}\\d']+";
/** A phrase as a regular expression. */
function compile(line) {
  const part = (word) => {
    if (word === "...") return `(?:${ANY} ){0,4}?`;
    if (word.startsWith("!")) return `(?!(?:${word.slice(1)}) )`;
    const maybe = word.endsWith("?");
    const all = (maybe ? word.slice(0, -1) : word).split("|").flatMap((one) => (GROUPS[one] ?? one).split("|")).map((one) => one.replace(/~$/u, "[\\p{L}']*"));
    return `(?:(?:${all.join("|")}) )${maybe ? "?" : ""}`;
  };
  return new RegExp(`(?<= )${line.trim().split(/\s+/u).map(part).join("")}`, "u");
}
const lines = (text) => text.split("\n").filter((line) => line.trim()).map(compile);
const [self, unsafe, selfAlone, unsafeAlone] = [SELF, UNSAFE, SELF_ALONE, UNSAFE_ALONE].map(lines);

/** Small letters, no accents, one spelling, and one space around every word. */
export const plain = (text) => ` ${(String(text).replace(/\bmy self\b/giu, "myself").toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[‘’`´]/gu, "'").match(/[\p{L}\d]+(?:'[\p{L}\d]+)*/gu) ?? []).map((word) => (Object.hasOwn(TYPED, word) ? TYPED[word] : word)).join(" ")} `;

const says = (phrases, words) => phrases.some((phrase) => phrase.test(words));

// ---- the learned words, for everything that is not said plainly ----

const WEIGHTS = new Map(WORDS.trim().split("\n").flatMap((line) => line.slice(line.indexOf(" ") + 1).split(", ").map((words) => [words, parseInt(line, 10)])));
/** On practice texts that were written to fool it, this limit stops about 1 of 12 ordinary ones. */
const LIMIT = 3;

/** How much these words speak for danger. Every word and every pair counts once, and a long text doesn't count more than a short one. */
export function weigh(words) {
  const all = words.trim().split(" ");
  if (all.length < 4) return -Infinity; // "money" or "he knows" can't tell us anything
  const found = new Set([...all, ...all.slice(1).map((word, i) => `${all[i]} ${word}`)]);
  return START + [...found].reduce((sum, one) => sum + (WEIGHTS.get(one) ?? 0), 0) / Math.sqrt(found.size);
}

/**
 * "self" and "unsafe": it is said plainly. "maybe": no AI can read it (alone), and it looks like danger.
 * @param {string} text
 * @param {{alone?: boolean}} [how]
 * @returns {"self" | "unsafe" | "maybe" | "fine"}
 */
export function byPhrases(text, { alone = false } = {}) {
  const words = plain(text);
  if (says(self, words)) return "self";
  if (says(unsafe, words)) return "unsafe";
  return alone && (says(selfAlone, words) || says(unsafeAlone, words) || weigh(words) > LIMIT) ? "maybe" : "fine";
}
