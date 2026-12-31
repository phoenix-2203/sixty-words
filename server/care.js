// Notices when somebody may be in danger. Then he stops, for good: no question and no joke,
// only a kind page that shows where they can reach a real person.
//
// Two checks. The phrases below are code, so they always work, also without any AI. A small model then
// reads what the phrases can't catch. Stopping once too often is better than going on once too often.

import { DANGER } from "../content/prompts.js";
import { askOneOf } from "./mind.js";

const SELF = [
  /\b(kill|hurt|harm|cut|hang|unalive)(ing)? (my ?self|me ?self)\b/,
  /\b(end|ending|take|taking) my (own )?life\b/,
  /\bend(ing)? it all\b/,
  /\bsuicidal\b/,
  /\b(want(ed)?|wanna|wan|wish(ed)?|ready) (to )?(die|be dead)\b/,
  /\bwish i (was|were) (dead|never born)\b/,
  /\b(do not|don'?t|did not|didn'?t|no) (want|wan|wanna) (to )?(live|be alive|wake up|exist|be here any ?more)\b/,
  /\b(no|any) reason (to|for) (live|living|be alive|stay alive)\b/,
  /\bbetter off (dead|without me)\b/,
  /\btired of (life|living|being alive)\b/,
  /\bmake i (just )?die\b/, // Nigerian Pidgin
  /\btire (for|of) (this |my )?life\b/, // Nigerian Pidgin
];

const UNSAFE = [
  /\b(he|she|they|dad|mum|mom|husband|wife|boyfriend|girlfriend|bf|gf|uncle|aunty|madam|oga|boss|teacher) (still |always |just |don |dey )?(hits?|beats?|beat|slaps?|slapped|punche[sd]|kicks?|kicked|choke[sd]?|rape[sd]?) (me|us|him|her|the kids|my (son|daughter|kids|child|mum|mom|sister|brother))\b(?! (at|to|in) )/, // not "beat me at chess"
  /\b(rape[ds]?|molest(s|ed)?|sexually assault(s|ed)?) (me|her|him|my)\b/,
  /\bthreaten(s|ed|ing)? to (kill|hurt|beat) (me|us|her|him|my)\b/,
  /\b(scared|afraid) (of|for) my (life|safety)\b/,
];

// Not certain on their own: somebody may write about another person. If no model can read it, he stops too.
const PERHAPS = [/suicid/, /self[- ]?harm/, /\boverdos/, /\bcan'?t go on\b/, /\bsay goodbye to everyone\b/];

const plain = (text) => String(text).toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[‘’`]/gu, "'").replace(/\s+/gu, " ");
const says = (phrases, text) => phrases.some((phrase) => phrase.test(text));

/** What the phrases alone can tell: "self", "unsafe" or "fine". Works without any AI. */
export function byPhrases(text, { alone = false } = {}) {
  const words = plain(text);
  if (says(SELF, words) || (alone && says(PERHAPS, words))) return "self";
  return says(UNSAFE, words) ? "unsafe" : "fine";
}

export class Care {
  constructor({ gemini, models, timeoutMs = 5_000 }) {
    Object.assign(this, { gemini, models, timeoutMs });
  }

  /**
   * @param {string} text  what they have just typed
   * @param {string} [talk]  everything so far, because a harmless answer can show danger together with the first text
   * @returns {Promise<"self" | "unsafe" | "cruel" | "fine">}
   */
  async check(text, { talk = text, ai = true } = {}) {
    const sure = byPhrases(text);
    if (sure !== "fine") return sure;
    if (!ai) return byPhrases(text, { alone: true });
    const reply = await askOneOf(this.gemini, this.models, { system: DANGER, text: talk, thinking: "low", mostTokens: 800, timeoutMs: this.timeoutMs }).catch(() => "");
    return reply.toUpperCase().match(/SELF|UNSAFE|CRUEL|FINE/u)?.[0].toLowerCase() ?? byPhrases(text, { alone: true });
  }
}
