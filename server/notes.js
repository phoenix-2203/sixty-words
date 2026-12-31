// His notes: the one place where a visit is kept.
//
// What a visitor tells him is written into a file on his own computer and read again when he needs it.
// This server keeps only the name of that computer and when it was last used.
// So when his computer is deleted, there is nothing left that could be read, by anybody.

const FOLDER = "/home/sprite/notes";

// The text is handed over as arguments and never becomes part of the command.
const WRITE = 'cd "$1" 2>/dev/null || { mkdir -p "$1" && cd "$1"; } && page=$2 && shift 2 && printf %s "$@" > "$page.new" && mv "$page.new" "$page"';

const LONGEST_PIECE = 4000; // measured on 31 December 2026: one argument may have 8 KB, but there may be many
const MOST_BYTES = 400_000;

/** Only plain ASCII travels, so every language and every sign comes back unchanged. */
const ascii = (value) => JSON.stringify(value).replace(/[\u007f-\uffff]/g, (unit) => `\\u${unit.charCodeAt(0).toString(16).padStart(4, "0")}`);
const pieces = (text) => text.match(new RegExp(`[\\s\\S]{1,${LONGEST_PIECE}}`, "g"));

export class Notes {
  constructor({ sprites }) {
    this.sprites = sprites;
  }

  async write(computer, page, value) {
    const { exit } = await this.#run(computer, ["sh", "-c", WRITE, "sh", FOLDER, page, ...pieces(ascii(value))]);
    if (exit !== 0) throw new Error("his notes could not be written");
  }

  /** Null if this page was never written, or if his computer has lost it. */
  async read(computer, page) {
    const { exit, output } = await this.#run(computer, ["cat", `${FOLDER}/${page}`]);
    if (exit !== 0) return null;
    try { return JSON.parse(output); } catch { return null; }
  }

  /** An error of the API may repeat the command, and the notes are part of it. So only its number gets out. */
  #run(computer, argv) {
    return this.sprites.run(computer, argv, { mostBytes: MOST_BYTES }).catch((error) => { throw new Error(`his computer didn't answer (${error.status ?? error.name})`); });
  }
}
