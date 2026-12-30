// One short hint from the friend. The model writes it, the code decides if he may say it.

import { HINT_PROMPT, HINTS } from "../content/friend.js";
import { countWords } from "../shared/words.js";
import { NEXT_COMMAND } from "./desk.js";

const MODEL = "gemini-3.5-flash-lite";
const FEWEST_OWN_WORDS = 2; // a hint is never only a command, unless he is almost out of words
// Words that would tell a visitor they did badly.
const SHAMING = /\b(wrong|mistakes?|mistyped|errors?|typos?|forgot|forget|missed|missing|careful|silly|simply|simple|easy|obvious|obviously|should|already told|pay attention)\b/i;
// Words that someone who has never used a terminal would have to look up.
const JARGON = /\b(flags?|options?|arguments?|parameters?|syntax|archives?|extract|director(y|ies)|terminal|commands?)\b/i;

export class Hints {
  constructor({ gemini, timeoutMs = 5_000 }) {
    this.gemini = gemini;
    this.timeoutMs = timeoutMs;
  }

  /**
   * @param {{step: string, longest: number, typed: string, screen: string, said: number}} about
   *   said: how many hints he gave before, so that a saved hint is not repeated at once
   */
  async write({ step, longest, typed, screen, said }) {
    const next = NEXT_COMMAND[step];
    const { known, does, saved, last } = HINTS[step];
    // Google's filter blocks almost every reply that contains a bare "ls", so that one is always a saved hint.
    if (step !== "look") {
      const text = `What they know so far: ${known}\nWhat they typed last: ${typed || "nothing yet"}\nWhat the screen said: ${screen || "nothing yet"}\nWhat works next: ${next}\nWhat that does: ${does}`;
      const reply = await this.gemini.ask({ model: MODEL, system: HINT_PROMPT, text, timeoutMs: this.timeoutMs }).catch(() => null);
      const hint = reply?.text.replace(/^["“]|["”]$/gu, "");
      if (hint && this.#mayBeSaid(hint, next, longest)) return { text: hint, by: reply.model };
    }
    const short = saved.filter((hint) => countWords(hint) <= longest);
    return { text: short.length ? short[said % short.length] : last, by: "saved" };
  }

  #mayBeSaid(hint, next, longest) {
    const words = countWords(hint);
    return words <= longest && hint.endsWith(next) && words - countWords(next) >= FEWEST_OWN_WORDS && !hint.includes("\n") && !SHAMING.test(hint) && !JARGON.test(hint);
  }
}
