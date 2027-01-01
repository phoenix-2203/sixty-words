// "He wrote none of this." The page may only say so if it is true. So the message is compared with every line
// that he has said: four of his words in a row, and the sentence is not shown.
// The server checks it, and the page checks it too, in case the server doesn't answer.

import { splitWords } from "./words.js";

const RUN = 4;
const plain = (text) => splitWords(text.toLowerCase()).map((word) => word.replace(/[^\p{L}\p{N}]/gu, "")).filter(Boolean);

/** How many words of the message are his: every run of four words or more that he has said. */
export function hisWordsIn(message, hisLines) {
  const theirs = plain(message);
  const taken = new Set();
  for (const line of hisLines) {
    const his = plain(line);
    for (let i = 0; i + RUN <= his.length; i++) {
      for (let j = 0; j + RUN <= theirs.length; j++) {
        if (his.slice(i, i + RUN).every((word, step) => word === theirs[j + step])) for (let step = 0; step < RUN; step++) taken.add(j + step);
      }
    }
  }
  return taken.size;
}

/** True if the message holds a run of his words. */
export const hasHisWords = (message, hisLines) => hisWordsIn(message, hisLines) > 0;
