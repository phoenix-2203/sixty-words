// How many people have pressed "I sent it". One number in one small file, and nothing else:
// no name, no text, no time, and nothing that says who it was.

import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

export class Sent {
  #file;

  constructor({ file }) {
    this.#file = file;
    try {
      this.number = Math.max(0, Math.floor(Number(JSON.parse(readFileSync(file, "utf8")).sent))) || 0;
    } catch {
      this.number = 0;
    }
  }

  add() {
    this.number += 1;
    mkdirSync(dirname(this.#file), { recursive: true });
    writeFileSync(`${this.#file}.new`, JSON.stringify({ sent: this.number }));
    renameSync(`${this.#file}.new`, this.#file); // a crash in between can't break the old number
  }
}
