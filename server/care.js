// Notices when somebody may be in danger. Then he stops, for good: no question and no joke,
// only a kind page that shows where they can reach a real person.
//
// Two checks. The phrases (shared/danger.js) are code, so they always work, also without any AI. A small model
// then reads what the phrases can't catch. Stopping once too often is better than going on once too often.

import { DANGER } from "../content/prompts.js";
import { byPhrases } from "../shared/danger.js";
import { askOneOf } from "./mind.js";

export class Care {
  constructor({ gemini, models }) {
    Object.assign(this, { gemini, models });
  }

  /**
   * @param {string} text  what they have just typed
   * @param {string} [talk]  everything so far, because a harmless answer can show danger together with the first text
   * @returns {Promise<"self" | "unsafe" | "cruel" | "fine">}
   */
  async check(text, { talk = text, ai = true, timeoutMs = 5_000 } = {}) {
    const sure = byPhrases(text);
    if (sure !== "fine") return sure;
    if (!ai) return byPhrases(text, { alone: true });
    const reply = await askOneOf(this.gemini, this.models, { system: DANGER, text: talk, thinking: "low", mostTokens: 800, timeoutMs }).catch(() => "");
    return reply.toUpperCase().match(/SELF|UNSAFE|CRUEL|FINE/u)?.[0].toLowerCase() ?? byPhrases(text, { alone: true });
  }
}
