// How many people pressed "I sent it". One number in one small file, and nothing else:
// no name, no text, no time, and nothing that says who it was.
//
// Our own tests must never be in it. So nothing is counted before the owner opens the page to everybody
// (then he makes an empty file called "counting" next to it), and our checks never press the button.

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

export class Sent {
  #file;

  constructor({ folder }) {
    this.#file = join(folder, "sent.json");
    this.counting = existsSync(join(folder, "counting"));
    try {
      this.number = Math.max(0, Math.floor(Number(JSON.parse(readFileSync(this.#file, "utf8")).sent))) || 0;
    } catch {
      this.number = 0;
    }
  }

  /** @returns {number} the new number. Before the page is open it stays what it is */
  add() {
    if (!this.counting) return this.number;
    this.number += 1;
    mkdirSync(dirname(this.#file), { recursive: true });
    writeFileSync(`${this.#file}.new`, JSON.stringify({ sent: this.number }));
    renameSync(`${this.#file}.new`, this.#file);
    return this.number;
  }
}
