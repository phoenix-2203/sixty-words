// Counts words. The server and the page both use this file, so they always agree.
// The model is never asked how many words it wrote.
//
// A word is a run of characters between spaces that holds a letter or a digit.
// "a-lot" is one word, "-a" is one word, and a dash on its own is none.

export const SHEET = 60;

const HOLDS_A_LETTER = /[\p{L}\p{N}]/u;

/** Splits a text into its words. A lone dash stays with the word before it, so nothing is lost. */
export function splitWords(text) {
  const words = [];
  for (const piece of String(text).split(/\s+/u)) {
    if (HOLDS_A_LETTER.test(piece)) words.push(piece);
    else if (piece && words.length) words[words.length - 1] += ` ${piece}`;
  }
  return words;
}

export function countWords(text) {
  return splitWords(text).length;
}

/**
 * Would you say that to the person ("sorry i disappeared")? Or is it about them ("she paid for it"), or about what you would say?
 * Only the first kind may stand on the paper for them already.
 */
const ABOUT_THEM = /\b(?:he|she|him|her|his|hers|they|them|their|theirs)\b/iu;
const ABOUT_SAYING = /^\W*(?:that\b|i(?:'?d| would|'?ll| will) (?:just |only |probably |maybe )?(?:say|tell|ask|call|write)\b|idk\b|i (?:really )?(?:don'?t|do not) know\W*$)/iu;
export const isToThem = (text) => !ABOUT_THEM.test(text) && !ABOUT_SAYING.test(text);
