// "He wrote none of this." The page may only say so if it is true. So the message is compared with every line
// that he has said: four of his words in a row, and the sentence is not shown.
// The server checks it, and the page checks it too, in case the server doesn't answer.

import { splitWords } from "./words.js";

const RUN = 4;
const plain = (text) => splitWords(text.toLowerCase()).map((word) => word.replace(/[^\p{L}\p{N}]/gu, "")).filter(Boolean);

/** True if the message holds a run of his words. */
export function hasHisWords(message, hisLines) {
  const theirs = ` ${plain(message).join(" ")} `;
  return hisLines.some((line) => {
    const his = plain(line);
    return his.some((_, i) => i + RUN <= his.length && theirs.includes(` ${his.slice(i, i + RUN).join(" ")} `));
  });
}
