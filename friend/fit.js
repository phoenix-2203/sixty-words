// Makes a letter exactly as long as what is left of the sheet.
//
// Every letter is written with pieces in [square brackets] that can be left out. A piece can have pieces
// of its own: [He had a dog. [It never barked.]] The code decides which ones stay, so that the words add up.
// So no model ever has to count, and one letter still fits after he has spent a few more words.

import { countWords } from "../shared/words.js";

const MOST_PIECES = 14; // more would be too many ways to try

/** Turns "a [b [c]] d" into ["a ", ["b ", ["c"]], " d"]. Null if a bracket is missing its partner. */
function read(letter) {
  const open = [[]];
  let pieces = 0;
  for (const part of letter.split(/([[\]])/u)) {
    if (part === "[") {
      open.push([]);
      pieces++;
    } else if (part === "]") {
      if (open.length === 1) return null;
      const piece = open.pop();
      open.at(-1).push(piece);
    } else if (part) {
      open.at(-1).push(part);
    }
  }
  return open.length === 1 && pieces <= MOST_PIECES ? open[0] : null;
}

/** Every way to read the letter. The first one has all its pieces, then pieces near the end go first. */
function* ways([first, ...rest]) {
  if (first === undefined) return void (yield "");
  const starts = Array.isArray(first) ? [...ways(first), ""] : [first];
  for (const start of starts) for (const end of ways(rest)) yield start + end;
}

/** Repairs what leaving out a piece can do: double spaces, a space before a comma, a small letter after a full stop. */
const tidy = (text) => text
  .replace(/\s+/gu, " ")
  .replace(/ (?=[,.;:!?])/gu, "")
  .replace(/^[\s,;:]+/u, "")
  .replace(/,(?=[.!?])/gu, "")
  .trim()
  .replace(/(^|[.!?] )(\p{Ll})/gu, (_, before, letter) => before + letter.toUpperCase());

/** The letter with all its pieces, for reading and checking. Null if its brackets make no sense. */
export function whole(letter) {
  return read(letter) && tidy(letter.replace(/[[\]]/gu, ""));
}

/** The letter with exactly this many words. What comes first stays longest. Null if the words can't add up. */
export function fit(letter, words) {
  const parts = read(letter);
  if (!parts) return null;
  for (const way of ways(parts)) {
    const text = tidy(way);
    if (countWords(text) === words) return text;
  }
  return null;
}
