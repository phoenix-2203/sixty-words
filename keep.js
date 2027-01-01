// What stays in this browser, and for how long. Nothing of it is sent anywhere by itself.
//
//   until this tab is closed   the words of a visit that is not over, so that a reload loses nothing
//   until you delete it        one letter for every message: what the friend wrote, and who it is about

function read(store, name) {
  try { return JSON.parse(store().getItem(name)); } catch { return null; }
}
function write(store, name, value) {
  try {
    if (value === null) store().removeItem(name);
    else store().setItem(name, JSON.stringify(value));
  } catch { /* a private window, or no space: then it is only remembered until a reload */ }
}
const tab = () => sessionStorage;
const browser = () => localStorage;

export const unfinished = {
  read: () => read(tab, "sixty-unfinished"),
  write: (visit) => write(tab, "sixty-unfinished", visit),
};

const MOST = 8; // letters. Then the oldest one goes

/**
 * One letter for every message, the newest first: { text, who, at, sent, asks, example }.
 * at: when he wrote it, and its name here. asks: when the next friend should ask about it
 */
export const letters = {
  all() {
    const kept = read(browser, "sixty-letter");
    return Array.isArray(kept) ? kept : kept?.who ? [{ ...kept, at: 0 }] : []; // until 1 January there was only one
  },
  /** instead: the letter about the same message, if you weren't done with it. Ready stories only leave the last one. */
  add(letter, instead = null) {
    this.write([letter, ...this.all().filter(({ at, example }) => at !== instead && !example)].slice(0, MOST));
  },
  change(at, more) {
    this.write(this.all().map((letter) => (letter.at === at ? { ...letter, ...more } : letter)));
  },
  drop(at) {
    this.write(this.all().filter((letter) => letter.at !== at));
  },
  write(all) {
    write(browser, "sixty-letter", all.length ? all : null);
  },
};

/** A random number that says nothing about you. The server uses it to count your visits of one day. */
export function browserNumber() {
  const known = read(browser, "sixty-browser");
  if (known) return known;
  const made = crypto.randomUUID?.() ?? String(Math.random()).slice(2);
  write(browser, "sixty-browser", made);
  return made;
}
