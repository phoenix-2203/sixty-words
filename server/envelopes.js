// The sixty words that visitors leave for the next person.
//
// Each envelope is one small file. A new one goes into "waiting", where no page can read it.
// Only the owner can move it to "open", with the private command in bin/envelopes.js.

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
  constructor({ folder, first }) {
    this.waiting = join(folder, "waiting");
    this.open = join(folder, "open");
    this.first = first;
    mkdirSync(this.waiting, { recursive: true });
    mkdirSync(this.open, { recursive: true });
  }

  leave(text) {
    if (readdirSync(this.waiting).length >= MOST_WAITING) return false;
    const name = randomBytes(4).toString("hex");
    writeFileSync(join(this.waiting, name), text.replace(/\s+/gu, " ").trim());
    return true;
  }

  /** One that the owner approved, or the very first one. */
  pick(random = Math.random) {
    const texts = [this.first, ...this.list("open").map((envelope) => envelope.text)];
    return texts[Math.floor(random() * texts.length)];
  }

  list(state) {
    return readdirSync(this[state]).filter((name) => NAME.test(name)).sort().map((name) => ({ name, text: readFileSync(join(this[state], name), "utf8") }));
  }

  approve(name) {
    renameSync(this.#path("waiting", name), join(this.open, name));
  }

  remove(name) {
    rmSync(NAME.test(name) && existsSync(join(this.open, name)) ? join(this.open, name) : this.#path("waiting", name));
  }

  #path(state, name) {
    if (!NAME.test(name) || !existsSync(join(this[state], name))) throw new Error(`There is no envelope called ${name}`);
    return join(this[state], name);
  }
}
