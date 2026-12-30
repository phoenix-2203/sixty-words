// Puts a saved letter together so that it fills the sheet exactly.

import { ASKED, NEVER_ASKED } from "../content/saved-letters.js";
import { countWords } from "../shared/words.js";

/** Every way to take one version of each passage that adds up to exactly this many words. */
function* thatFit(passages, left, taken = []) {
  if (passages.length === 0) {
    if (left === 0) yield taken;
    return;
  }
  const [versions, ...rest] = passages;
  for (const version of versions) {
    const words = countWords(version);
    if (words <= left) yield* thatFit(rest, left - words, [...taken, version]);
  }
}

/** Among letters of the same length, the one that leaves the fewest passages out reads best. */
export function savedLetter({ left, asked }) {
  let best = null;
  for (const versions of thatFit(asked ? ASKED : NEVER_ASKED, left)) {
    const said = versions.filter(Boolean);
    if (!best || said.length > best.length) best = said;
  }
  return best && best.join(" ");
}
