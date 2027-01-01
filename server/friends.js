// Moves a friend onto his own computer, and brings him what you say.
//
// He is a small program (friend/) with a file of notes, and both are on a computer that is made only for him.
// What a visitor tells him is written down there and nowhere else: this server keeps only the name of that
// computer and when it was last used. So when it is deleted, he is gone, and nobody here can read his notes.

import { readFileSync, readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";

const HOME = "/home/sprite";
const LONGEST_PIECE = 4000; // measured on 31 December 2026: one argument may have 8 KB, but there may be many
const MOST_BYTES = 400_000;

/** Runs on his computer, once: unpacks him and says where Node is. */
const MOVE_IN = `const [home, ...pieces] = process.argv.slice(1), fs = require("fs"), path = require("path");
const files = JSON.parse(require("zlib").gunzipSync(Buffer.from(pieces.join(""), "base64")));
for (const [name, text] of Object.entries(files)) { const to = path.join(home, name); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, text); }
console.log(process.execPath);`;

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const PROGRAM = Object.fromEntries([...readdirSync(new URL("../friend", import.meta.url)).map((name) => `friend/${name}`), "shared/words.js", "shared/hello.js", "shared/his-words.js", "shared/harm.js"].map((path) => [path, read(path)]));

const ascii = (value) => JSON.stringify(value).replace(/[\u007f-\uffff]/g, (unit) => `\\u${unit.charCodeAt(0).toString(16).padStart(4, "0")}`);
const inPieces = (text) => text.match(new RegExp(`[\\s\\S]{1,${LONGEST_PIECE}}`, "g"));

export class Friends {
  constructor({ sprites }) {
    this.sprites = sprites;
  }

  /** Puts him on his computer, with the notes of his first minute. @returns {Promise<{computer: string, node: string}>} */
  async moveIn(computer, visit) {
    const files = { ...PROGRAM, "package.json": '{"type":"module"}', "friend/notes.json": JSON.stringify(visit) };
    const node = await this.#run(computer, ["sh", "-lc", 'exec node -e "$0" "$@"', MOVE_IN, HOME, ...inPieces(gzipSync(JSON.stringify(files)).toString("base64"))]);
    return { computer, node: node.trim() };
  }

  /** He does one thing on his computer. Null if his notes are gone. */
  async does({ computer, node }, step, data = {}) {
    const answer = await this.#run(computer, [node, `${HOME}/friend/main.js`, step, ...inPieces(ascii(data))]);
    try { return JSON.parse(answer); } catch { throw new Error("he didn't answer"); }
  }

  /** An error of the API may repeat the command, and your words are part of it. So only its number gets out. */
  async #run(computer, argv) {
    const { exit, output } = await this.sprites.run(computer, argv, { mostBytes: MOST_BYTES }).catch((error) => { throw new Error(`his computer didn't answer (${error.status ?? error.name})`); });
    if (exit !== 0) throw new Error(`he stopped (${exit})`);
    return output;
  }
}
