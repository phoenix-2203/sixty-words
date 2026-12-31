// What stays in this browser, and for how long. Nothing of it is sent anywhere by itself.
//
//   until this tab is closed   the words of a visit that is not over, so that a reload loses nothing
//   until you delete it        the last friend's letter and who it is about, for the next friend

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

export const letter = {
  read: () => read(browser, "sixty-letter"),
  write: (value) => write(browser, "sixty-letter", value),
};

/** A random number that says nothing about you. The server uses it to count four visits a day. */
export function browserNumber() {
  const known = read(browser, "sixty-browser");
  if (known) return known;
  const made = crypto.randomUUID?.() ?? String(Math.random()).slice(2);
  write(browser, "sixty-browser", made);
  return made;
}
