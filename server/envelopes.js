// The sixty words that visitors leave for the next person.
//
// Each envelope is one small file. A new one goes into "waiting", where no page can read it.
// Only the owner can open it, with the private command in bin/envelopes.js. Opening it also says that
// a real person wrote it, and visitors read that under the words. If the owner is not sure about that,
// the envelope goes into "unsure" and visitors read only the words.

import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { countWords, SHEET } from "../shared/words.js";

export const LONGEST_ENVELOPE = 600; // characters
const MOST_WAITING = 300;
const NAME = /^[0-9a-f]{8}$/;

/** Why these words can't go into an envelope, or null if they can. */
export function problemWith(text) {
  const words = countWords(text);
  if (words === 0) return "empty";
  if (words > SHEET || text.length > LONGEST_ENVELOPE) return "too-long";
  if (/https?:|www\.|\w@\w/i.test(text)) return "link";
  return null;
}

export class Envelopes {
  /** first: the envelope that is always there. A real person wrote it. */
  constructor({ folder, first }) {
    for (const state of ["waiting", "open", "unsure"]) {
      this[state] = join(folder, state);
      mkdirSync(this[state], { recursive: true });
    }
    this.first = first;
  }

  leave(text) {
    if (readdirSync(this.waiting).length >= MOST_WAITING) return false;
    const name = randomBytes(4).toString("hex");
    writeFileSync(join(this.waiting, name), text.replace(/\s+/gu, " ").trim());
    return true;
  }

  /** One that the owner approved, or the very first one. */
  pick(random = Math.random) {
    const from = (state, byPerson) => this.list(state).map(({ text }) => ({ text, byPerson }));
    const all = [{ text: this.first, byPerson: true }, ...from("open", true), ...from("unsure", false)];
    return all[Math.floor(random() * all.length)];
  }

  list(state) {
    return readdirSync(this[state]).filter((name) => NAME.test(name)).sort().map((name) => ({ name, text: readFileSync(join(this[state], name), "utf8") }));
  }

  approve(name, { byPerson = true } = {}) {
    renameSync(this.#find(name, ["waiting"]), join(byPerson ? this.open : this.unsure, name));
  }

  remove(name) {
    rmSync(this.#find(name, ["waiting", "open", "unsure"]));
  }

  #find(name, states) {
    const path = NAME.test(name) && states.map((state) => join(this[state], name)).find(existsSync);
    if (!path) throw new Error(`There is no envelope called ${name}`);
    return path;
  }
}
