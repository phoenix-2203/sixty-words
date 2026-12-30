// The two kinds of writers for his letter: a model that writes it, and a model that only chooses
// among letters written by hand. Both return a letter with [pieces] that can be left out (see fit.js).

import { CHOOSING_PROMPT, GOODBYE, LETTER_PROMPT, quoted, tellWriter } from "../content/letter.js";
import { fit, whole } from "./fit.js";
import { problemWithLetter } from "./letter-check.js";

const MOST_NOTES = 6; // for one letter. A visitor never gets all his notes, whatever they write

// The goodbye is always his own. A model that writes one anyway loses it here.
const ITS_GOODBYE = /\s*\[?\s*(good ?bye|bye)\b[^.!?[\]]*[.!]?\s*\]?\s*$/iu;

/** What a model sent, as a letter: one line, plain apostrophes, and his goodbye at the end. */
export function asLetter(text) {
  const written = text.replace(/\s+/gu, " ").replace(/[‘’]/gu, "'").replace(ITS_GOODBYE, "").trim();
  return written && `${written} ${GOODBYE}`;
}

/** Why he can't use this letter, or null if he can. */
export function refusal(letter, { left, answer }) {
  if (!letter) return "nothing written";
  return problemWithLetter(letter, answer) ?? (fit(letter, left) ? null : "it can't be made to fit the sheet");
}

const shuffled = (list) => list.map((item) => [Math.random(), item]).sort(([a], [b]) => a - b).map(([, item]) => item);

export class ModelWriter {
  /** notes: small true things about him. onRefused: is told why a letter was not used, never the letter itself */
  constructor({ gemini, model, notes, thinking = "low", timeoutMs = 60_000, onRefused = () => {} }) {
    Object.assign(this, { gemini, model, notes, thinking, timeoutMs, onRefused, name: model });
  }

  async write(request, signal) {
    const text = tellWriter({ ...request, notes: shuffled(this.notes).slice(0, MOST_NOTES) });
    const reply = await this.gemini.ask({ model: this.model, system: LETTER_PROMPT, text, thinking: this.thinking, mostTokens: 8000, timeoutMs: this.timeoutMs, signal });
    const letter = asLetter(reply.text);
    const problem = refusal(letter, request);
    if (problem) this.onRefused(`${this.model}: ${problem}`);
    return problem ? null : letter;
  }
}

/** Letters written by hand, one per paragraph. Each begins with who it is for: "answered:", "skipped:" or "never asked:". */
export function readLetters(file) {
  return file.split(/\n\s*\n/u).map((paragraph) => paragraph.replace(/^#.*$/gmu, "").replace(/\s+/gu, " ").trim()).filter(Boolean).map((paragraph) => {
    const [, kind, text] = paragraph.match(/^(answered|skipped|never asked):\s*(.+)$/u) ?? [];
    if (!text || !whole(text)) throw new Error(`This letter can't be used: ${paragraph.slice(0, 60)}`);
    return { for: kind, text };
  });
}

export class Chooser {
  name = "chosen";

  constructor({ gemini, model, letters, timeoutMs = 8_000 }) {
    Object.assign(this, { gemini, model, letters, timeoutMs });
  }

  async write({ left, asked, answer }, signal) {
    const kind = !asked ? "never asked" : answer ? "answered" : "skipped";
    const letters = shuffled(this.letters.filter((letter) => letter.for === kind && fit(letter.text, left)));
    // If nobody told him anything, there is nothing to choose by.
    if (kind !== "answered" || letters.length < 2) return letters[0]?.text ?? null;
    const list = letters.map(({ text }, i) => `${i + 1}. ${whole(text)}`).join("\n");
    const reply = await this.gemini.ask({ model: this.model, system: CHOOSING_PROMPT, text: `They answered: ${quoted(answer)}\n\nHis letters:\n${list}`, timeoutMs: this.timeoutMs, signal });
    return letters[Number(reply.text.match(/\d+/u)?.[0]) - 1]?.text ?? null;
  }
}
