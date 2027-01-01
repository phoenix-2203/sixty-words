// A tap adds your own words from before to the end of your message: the same words, in the same order.
// Only a big letter and a full stop come with them, if the rest of your message has those too.
// The server and the page both use this file, so the server knows the longer message and needn't read it again.

export function addTo(message, words) {
  const before = message.trimEnd();
  const line = isNeat(before) ? neat(words, /[.!?]$/u.test(before)) : words;
  return `${before}${/[\p{L}\p{N}]$/u.test(before) ? "." : ""} ${line}`;
}

/** Does it begin with a big letter, and is no "i" small? */
const isNeat = (text) => /^\P{L}*\p{Lu}/u.test(text) && !/(?<![\p{L}'’])i(?![\p{L}])/u.test(text);

function neat(words, withStop) {
  const line = words.replace(/(?<![\p{L}'’])i(?![\p{L}])/gu, "I").replace(/\p{L}/u, (first) => first.toUpperCase());
  return withStop && /[\p{L}\p{N}]$/u.test(line) ? `${line}.` : line;
}
