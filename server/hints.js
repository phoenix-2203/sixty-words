// One short hint from the friend. The model writes it, the code decides if he may say it.

import { HINT_PROMPT, HINTS } from "../content/friend.js";
import { countWords } from "../shared/words.js";
import { NEXT_COMMAND } from "./desk.js";

const MODEL = "gemini-3.5-flash-lite";
// Words that would tell a visitor they did badly.
const SHAMING = /\b(wrong|mistakes?|mistyped|errors?|typos?|forgot|forget|missed|missing|careful|silly|simply|simple|easy|obvious|obviously|should|already told|pay attention)\b/i;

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
    const { known, does, saved } = HINTS[step];
    // Google's filter blocks almost every reply that contains a bare "ls", so that one is always a saved hint.
    if (step !== "look") {
      const text = `What they know so far: ${known}\nWhat they typed last: ${typed || "nothing yet"}\nWhat the screen said: ${screen || "nothing yet"}\nWhat works next: ${next}\nWhat that does: ${does}`;
      const reply = await this.gemini.ask({ model: MODEL, system: HINT_PROMPT, text, timeoutMs: this.timeoutMs }).catch(() => null);
      const hint = reply?.text.replace(/^["“]|["”]$/gu, "");
      if (hint && this.#mayBeSaid(hint, next, longest)) return { text: hint, by: reply.model };
    }
    const short = saved.filter((hint) => countWords(hint) <= longest);
    return { text: short[said % short.length], by: "saved" };
  }

  #mayBeSaid(hint, next, longest) {
    return countWords(hint) <= longest && hint.endsWith(next) && !hint.includes("\n") && !SHAMING.test(hint);
  }
}
