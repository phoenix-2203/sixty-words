// What the AI has found in the three ready stories (shared/stories.js), written down once by bin/know.js.
// It only counts for exactly the same words and exactly the same form. Everything else goes to the AI.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

export const keyOf = ({ form, text }) => createHash("sha256").update(JSON.stringify([form.name, form.system, form.schema, text])).digest("base64url").slice(0, 20);

export class Known {
  /** @param {string} [file]  content/known.json */
  constructor(file) {
    this.answers = file ? JSON.parse(readFileSync(file, "utf8")) : {};
  }

  /** The AI's answer from that day. Null if it has never seen this. */
  of(question) {
    const found = this.answers[keyOf(question)];
    return found ? structuredClone(found.answer) : null;
  }
}
