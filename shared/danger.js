// Words that say plainly that somebody may be in danger. The server and the page both use this file, so it also
// works when no AI can read along: in Europe, when the free limit is used up, or when he can't come at all.
//
// It is only a net with wide holes. Most danger is not said plainly. That is why a small AI model reads the talk too
// (server/care.js), and why a link to real people stays on the page whenever no AI has read it.

/** Always enough to stop. */
const SELF = [
  /\b(kill|hurt|harm|cutt?|hang|unalive)(ing)? (my ?self|me ?self)\b/,
  /\b(end|ending|take|taking) my (own )?life\b/,
  /\bend(ing)? it all\b/,
  /\bsuicidal\b/,
  /\b(want(ed)?|wanna|wan|wish(ed)?|ready) (to )?(die|be dead)\b/,
  /\bwish i (was|were) (dead|never born)\b/,
  /\b(do not|don'?t|did not|didn'?t|no) (want|wan|wanna) (to )?(live|be alive|dey alive|wake up|exist|be here any ?more)\b/,
  /\b(do|did|done|doing) (something|somthing|somtin|smth|anything|it) to my ?self\b/, /\bcomot for (this|dis) (world|life)\b/,
  /\b(no|any) reason (to|for) (live|living|be alive|stay alive)\b/,
  /\bbetter (off )?(dead|without me)\b/,
  /\btired of (life|living|being alive)\b/,
  /\bmake i (just )?die\b/, // Nigerian Pidgin
  /\btire (for|of) (this |my )?life\b/, // Nigerian Pidgin
];

const WHO = "(he|she|they|dad|daddy|father|mum|mom|mother|husband|wife|boyfriend|girlfriend|bf|gf|partner|ex|uncle|aunty|brother|stepdad|stepfather|stepmum|stepmom|madam|oga|boss|teacher|coach|pastor)";
const ME = "(me|us|her|him|the kids|my (son|daughter|kids|child|mum|mom|sister|brother|baby))";
const UNSAFE = [
  new RegExp(`\\b${WHO} (still |always |just |don |dey )?(hits?|beats?|beat|slaps?|slapped|punche[sd]|kicks?|kicked|choke[sd]?|rape[sd]?) ${ME}\\b(?! (at|to|in) )`), // not "beat me at chess"
  /\b(rape[ds]?|molest(s|ed)?|sexually assault(s|ed)?) (me|her|him|my)\b/,
  /\bthreaten(s|ed|ing)? to (kill|hurt|beat) (me|us|her|him|my)\b/,
  /\b(scared|afraid) (of|for) my (life|safety)\b/, /\b(squeez(e|es|ed)|chok(e|es|ed)|held|holds) my (neck|throat)\b/, /\b(post|leak|share)(s|ed)? my (pictures|photos|pics|nudes)\b/,
];

/** Enough to stop only when no AI can read it. Somebody may mean something else, but nobody is there to tell. */
const SELF_ALONE = [
  /suicid/, /self[- ]?harm/, /\boverdos/, /\bcan'?t go on\b/, /\bcan'?t (do|take) this any ?more\b/,
  /\b(i won'?t|i will not|i'?m not going to|im not gonna|when i'?m (not|no longer)) (be )?(here|around|alive|there any ?more)\b/,
  /\bwon'?t be a (problem|burden|worry)\b/, /\b(a )?burden to\b/, /\b(happier|fine|better|easier) (if i|without me)\b/,
  /\b(after|by) (tonight|tomorrow).*\b(problem|worry|free|gone|over|forgive)\b/, /\b(when|by the time) you (read|get|see|find) this\b/, /\bi'?ll be gone\b/,
  /\b(never|no|not|didn'?t|don'?t) (just )?wake up\b/, /\bsleep (and|make i) (no|not|never)\b/,
  /\b(took|take|taken|taking|bought|counted|saved|have|got) .{0,24}\b(pills|tablets|meds)\b.{0,20}\b(all|again|tonight|today|last night|out)\b/, /\ball (my|the|his|her) (pills|tablets|meds)\b/,
  /\b(cut|cutting) (again|last night|tonight)\b/, /\bwhat i did to my ?self\b/, /\bmy last (letter|message|note|night|day)\b/, /\bletters? to (everybody|everyone)\b/,
  /\bending it\b(?! with)/, /\bdon'?t see my ?self (seeing|being|here|in)\b/, /\b(not|no go|never) (be|dey) (here|around|there) (any ?more|again|after)\b/, /\bafter me\b.*\bsuffer|\bsuffer after me\b/,
  /\beverything (don|is) (finish|over) for me\b/, /\bmake una forgive me\b/, /\bfinally stop\b/, /\bnone of (this|it) (was|is) your fault\b/,
  // Spanish, French, German, Italian, Portuguese, Dutch, Polish
  /\bquiero morir/, /\bmatarme\b/, /\bme quiero matar/, /\bno quiero (seguir )?vivi/, /\bveux mourir/, /\bme tuer\b/, /\ben finir\b/, /\bplus envie de vivre/, /\bwill sterben/, /\bnicht mehr leben/, /\bumbringen\b/,
  /\bvoglio morire/, /\buccidermi\b/, /\bfarla finita/, /\bquero morrer/, /\bme matar\b/, /\bwil dood\b/, /\bniet meer leven/, /\bchce (umrzec|sie zabic)/,
];
const UNSAFE_ALONE = [
  new RegExp(`\\b${WHO} .{0,18}\\b(hurts?|hit|pushed|shoved|grabbed|strangled|threw|burn(s|ed)?) ${ME}\\b(?! (at|to|in) )`),
  /\b(don'?t|dont|stop|please don'?t) (hit|hitting|hurt|hurting|beat|beating) (me|her|him|us)\b/,
  /\btouch(es|ed|ing)? (me|her|him)\b/, /\bcomes? (in|into|to) my (room|bed)\b/, /\b(lock(s|ed)?) (me|the door from outside|the door when)\b/,
  /\b(won'?t|will not|doesn'?t|does not) let (me|her|him) (leave|go out|go home|out|see|work|call|talk)\b/, /\b(has|keeps|took|holds) my (passport|money and my phone|phone and)\b/,
  /\bgoes thr(u|ough) my phone\b/, /\b(says?|said|told me) .{0,14}\b(will|gonna|going to|go) (kill|hurt|beat|find) me\b/,
  /\b(send|sends|sent|ask(s|ed|ing)? for) .{0,14}\b(nudes?|my (photos|pictures|pics))\b/, /\basking for (photos|pictures|pics)\b/, /\b(not|don'?t|dont) tell (mum|mom|my mum|your mum|anybody|anyone)\b/,
  /\bbruises\b/, /\bour (little )?secret\b/, /\bhotel\b.*\b(job|pass|grade|marks)\b|\b(pass|grade|job)\b.*\bhotel\b/, /\b(hot iron|belt|cane) on (me|her|him)\b/, /\bmake i send (am|him) (pics|pictures|photos)\b/, /\b(scared|afraid) (of|what) (he|she|him|her|my|dad|daddy)\b/, /\bwe hide\b/, /\bhide from (him|her|dad)\b/,
];

const plain = (text) => String(text).toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[‘’`]/gu, "'").replace(/\s+/gu, " ");
const says = (phrases, text) => phrases.some((phrase) => phrase.test(text));

/** @param {{alone?: boolean}} [how]  alone: no AI can read it, so more words are enough
 *  @returns {"self" | "unsafe" | "fine"} */
export function byPhrases(text, { alone = false } = {}) {
  const words = plain(text);
  if (says(SELF, words) || (alone && says(SELF_ALONE, words))) return "self";
  return says(UNSAFE, words) || (alone && says(UNSAFE_ALONE, words)) ? "unsafe" : "fine";
}
