// Gets his letter written in time, and exactly long enough for what is left of the sheet.
//
// A writer is { name, write(request, signal) }. It returns a letter with [pieces] that can be left out (see fit.js).
// The first writer starts. If it fails, or is slow, the next one starts as well. Each AI model is one writer.
// Once the parcel is open there is less patience: then a slow writer gets company at once.
// A writer can also let a model choose among letters written by hand: only the list of writers changes, nothing else.
//
// Writing starts long before the parcel is open. If he then spends more words, the same letter usually still fits.
// If it doesn't, the next writer starts. If nothing good is ready in time, he uses a saved letter.
// So nobody waits for long.

import { fit } from "./fit.js";
import { savedLetter } from "./saved-letter.js";

/**
 * What a writer may know.
 * left: how many words he has now. In the end he may have a few less.
 * answer: what the visitor told him. Null if they skipped his question, or never asked him anything.
 * @typedef {{left: number, asked: boolean, answer: string | null}} Request
 */

export class Letters {
  /**
   * @param {{writers?: {name: string, write: (request: Request, signal: AbortSignal) => Promise<string | null>}[], slowMs?: number, longestWaitMs?: number}} options
   *   slowMs: when the next writer starts too, while the visitor still plays, and hurryMs: while they wait.
   *   longestWaitMs: the most they wait after the parcel is open
   */
  constructor({ writers = [], slowMs = 30_000, hurryMs = 7_000, longestWaitMs = 20_000 } = {}) {
    Object.assign(this, { writers, slowMs, hurryMs, longestWaitMs });
  }

  draft() {
    return new Draft(this);
  }
}

/** The letter for one visitor, while they are still playing. */
class Draft {
  #letters;
  #request = null;
  #stop = null;
  #started = 0; // how many writers have been asked
  #writing = 0; // how many of them are still writing
  #written = []; // their letters, the first writer's first
  #waited = false; // the parcel is open and the visitor waits
  #settled = () => {};

  constructor(letters) {
    this.#letters = letters;
  }

  /** Starts writing. If he knows something new about the visitor, it starts again. If only words were spent, it goes on. */
  begin(request) {
    const { asked, answer } = this.#request ?? {};
    if (!this.#request || asked !== request.asked || answer !== request.answer) {
      this.drop();
      this.#stop = new AbortController();
    }
    this.#request = request;
    if (!this.#writing && !this.#fitting) this.#startNext();
  }

  /** The parcel is open: the letter must come now. */
  async finish(request) {
    this.begin(request);
    if (this.#writing && !this.#fitting) {
      this.#waited = true;
      this.#startNext();
      let late;
      await new Promise((resolve) => {
        this.#settled = resolve;
        late = setTimeout(resolve, this.#letters.longestWaitMs);
      });
      clearTimeout(late);
    }
    const letter = this.#fitting ?? { text: savedLetter(request), by: "saved" };
    this.drop();
    return letter;
  }

  drop() {
    this.#stop?.abort();
    this.#request = this.#stop = null;
    this.#started = this.#writing = 0;
    this.#written = [];
    this.#waited = false;
  }

  /** The best letter so far that fills exactly the words he has left. */
  get #fitting() {
    for (const { letter, by } of this.#written.filter(Boolean)) {
      const text = fit(letter, this.#request.left);
      if (text) return { text, by };
    }
    return null;
  }

  #startNext() {
    const { writers, slowMs, hurryMs } = this.#letters;
    if (this.#started === writers.length) return;
    const place = this.#started++;
    const { name } = writers[place];
    const { signal } = this.#stop;
    this.#writing++;
    const slow = setTimeout(() => this.#startNext(), this.#waited ? hurryMs : slowMs);
    signal.addEventListener("abort", () => clearTimeout(slow), { once: true });
    writers[place].write(this.#request, signal).catch(() => null).then((letter) => {
      if (signal.aborted) return;
      clearTimeout(slow);
      this.#writing--;
      if (letter) this.#written[place] = { letter, by: name };
      if (!this.#fitting) this.#startNext();
      if (this.#fitting || !this.#writing) this.#settled();
    });
  }
}
