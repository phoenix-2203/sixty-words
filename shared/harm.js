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
