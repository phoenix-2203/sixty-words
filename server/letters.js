// Gets his letter written, exactly long enough for what is left of the sheet, and in time.
//
// A writer is { name, write(request, signal) }. The first one starts. If it fails, or is slow, the next one
// starts as well, and the first good letter wins. Each AI model is one writer. A writer can also let a model
// choose among letters written by hand: only the list of writers changes, nothing else.
//
// Writing starts before the parcel is open. If he then spends more words, or hears an answer, it starts again.
// If nothing good is ready in time, he uses a saved letter. So nobody waits for long.

import { countWords } from "../shared/words.js";
import { savedLetter } from "./saved-letter.js";

/**
 * What a writer may know.
 * @typedef {{left: number, asked: boolean, answer: string | null}} Request
 */

export class Letters {
  /**
   * @param {{writers?: {name: string, write: (request: Request, signal: AbortSignal) => Promise<string | null>}[], slowMs?: number, longestWaitMs?: number}} options
   *   slowMs: when the next writer starts too. longestWaitMs: the most a visitor waits after the parcel is open
   */
  constructor({ writers = [], slowMs = 12_000, longestWaitMs = 20_000 } = {}) {
    this.writers = writers;
    this.slowMs = slowMs;
    this.longestWaitMs = longestWaitMs;
  }

  draft() {
    return new Draft(this);
  }

  /** The first good letter from any writer, or null if none of them can. */
  firstGood(request, signal) {
    return new Promise((resolve) => {
      let started = 0;
      let writing = 0;
      const startNext = () => {
        if (signal.aborted) return;
        if (started === this.writers.length) return void (writing || resolve(null));
        const writer = this.writers[started++];
        writing++;
        const slow = setTimeout(startNext, this.slowMs);
        writer.write(request, signal).catch(() => null).then((text) => {
          writing--;
          clearTimeout(slow);
          if (text && countWords(text) === request.left) resolve({ text, by: writer.name });
          else startNext();
        });
      };
      signal.addEventListener("abort", () => resolve(null), { once: true });
      startNext();
    });
  }
}

/** The letter for one visitor, while they are still playing. */
class Draft {
  #letters;
  #for = null;
  #stop = null;
  #letter = null;

  constructor(letters) {
    this.#letters = letters;
  }

  /** Starts writing. If he is already writing for exactly this, it goes on. If anything changed, it starts again. */
  begin(request) {
    const wanted = JSON.stringify(request);
    if (this.#for === wanted) return;
    this.drop();
    this.#for = wanted;
    this.#stop = new AbortController();
    this.#letter = this.#letters.firstGood(request, this.#stop.signal);
  }

  /** The parcel is open: the letter must come now. */
  async finish(request) {
    this.begin(request);
    let late;
    const tooLate = new Promise((resolve) => { late = setTimeout(resolve, this.#letters.longestWaitMs, null); });
    const letter = await Promise.race([this.#letter, tooLate]);
    clearTimeout(late);
    this.drop();
    return letter ?? { text: savedLetter(request), by: "saved" };
  }

  drop() {
    this.#stop?.abort();
    this.#for = this.#stop = this.#letter = null;
  }
}
