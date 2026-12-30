// Gets his letter written, exactly long enough for what is left of the sheet.
//
// A writer is { name, write(request, signal) }. Writers are tried in order until one gives a letter
// with the right number of words. If none does in time, he uses a saved letter, so nobody waits for ever.
// To let a model choose from hand-written letters, or to use only saved ones, change the list of writers.

import { countWords } from "../shared/words.js";
import { savedLetter } from "./saved-letter.js";

export class Letters {
  constructor({ writers = [], deadlineMs = 20_000 } = {}) {
    this.writers = writers;
    this.deadlineMs = deadlineMs;
  }

  /** @param {{left: number, asked: boolean, answer: string | null}} request */
  async write(request) {
    const signal = AbortSignal.timeout(this.deadlineMs);
    for (const writer of this.writers) {
      if (signal.aborted) break;
      const text = await writer.write(request, signal).catch(() => null);
      if (text && countWords(text) === request.left) return { text, by: writer.name };
    }
    return { text: savedLetter(request), by: "saved" };
  }
}
