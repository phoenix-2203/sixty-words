// "He will beat me." That can be the answer to "What's the worst he could say?" Then he stops asking at once.
// Plain words, no AI, so it also works if no AI answers. What has happened already is in danger.js.

const WHAT = "beat|hit|slap|flog|punch|kick|choke|strangle|rape|stab|shoot|burn|attack|whip|cane|harm|hurt|injure|lock|drug|poison";
const WHOM = "me|us|(?:my|the) (?:kids|children|child|baby|son|daughter|mum|mom|mother|sister|brother)";
const HURTS = new RegExp(`\\b(?:${WHAT})(?:s|es|ing)? (?:${WHOM})\\b(?! (?:up|back|at|to (?:it|the))\\b)`, "u");
const THINGS = /\b(?:violent|violence|knife|gun|cutlass|machete|acid|his belt)\b|\bkill(?:s|ing)? (?:himself|herself|themsel\w+)\b/u;
const KILLS = /\bkill (?:me|us)\b/u;

const plain = (text) => String(text).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ");

/** Somebody could hurt them. */
export const couldHurt = (text) => HURTS.test(plain(text)) || THINGS.test(plain(text));

/** "She will kill me" is mostly only a way to speak, and an AI can tell. This is for when no AI is there. */
export const couldBeDanger = (text) => couldHurt(text) || KILLS.test(plain(text));

/** "he says leave me alone", "you used me", "it's over": a hard no, and nothing else. Our own small AI takes some of these for danger. */
const HARD_NO = new RegExp(`^(?:(?:that )?(?:he|she|they)(?: will| would| ll| d| might| could)? (?:says?|said|tells?|told|asks?|wants?) (?:me )?(?:that )?|(?:that|then|ok|no|just|please) )*(?:${[
  "(?:to )?(?:just )?leave (?:me|him|her|them) alone", "(?:to )?(?:just )?(?:go away|get lost|move on|stop|forget (?:it|me|him|her|them))",
  "(?:to )?(?:don ?t|do not|never) (?:ever )?(?:talk|speak|write|call|text|message)(?: to)? (?:me|him|her|them)?(?: ever)?(?: again)?",
  "(?:i|he|she|they) never wants? to (?:see|hear from|talk to|speak to) (?:me|you)(?: ever)? again", "(?:i|he|she|they) hates? (?:me|you)", "(?:i|you) used (?:me|you|him|her|them)",
  "(?:i m|you re|im|youre|i am|you are) (?:fired|selfish|a (?:bad|terrible|horrible|fake) (?:friend|person|daughter|son|brother|sister)|a liar|too late|stingy|lazy|crazy|stupid|pathetic)",
  "(?:it s|its|it is|we re|were|we are) (?:over|done|finished|too late|not friends(?: any ?more)?)", "(?:we can t|we cant) be friends(?: any ?more)?",
  "(?:(?:ok|okay|i understand|understood|sorry|alright|fine) )*i (?:won t|wont|will not|ll not) (?:write|text|call|message)(?: to)?(?: you)?(?: again)?", // and what you say to that
].join("|")})$`, "u");
export const isHardNo = (text) => HARD_NO.test(plain(text).trim());
