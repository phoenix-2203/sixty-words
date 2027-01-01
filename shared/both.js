// Which of your own words ended up in your message? The page underlines them on both papers. Plain code, no AI.
//
// One word counts if it is more than a little one like "i" or "the". Three words in a row always count: "i want you".

import { LITTLE } from "./little.js";

/** Every word of a text, where it stands, and how it reads without its big letters and full stops. */
const wordsOf = (text) => [...text.matchAll(/\S+/gu)].map(({ 0: word, index }) => ({ from: index, to: index + word.length, word: word.toLowerCase().replace(/[’`]/gu, "'").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "") }));

/** A text in pieces: those that are in the other text too, and the rest. */
function pieces(text, words, marked) {
  const all = [];
  let done = 0;
  for (let i = 0; i < words.length; i++) {
    if (!marked.has(i)) continue;
    let last = i;
    while (marked.has(last + 1)) last++;
    if (words[i].from > done) all.push({ text: text.slice(done, words[i].from), both: false });
    all.push({ text: text.slice(words[i].from, words[last].to), both: true });
    done = words[last].to;
    i = last;
  }
  if (done < text.length) all.push({ text: text.slice(done), both: false });
  return all;
}

/**
 * @param {string[]} typed  everything that you told him
 * @param {string} message
 * @returns {{typed: {text: string, both: boolean}[][], message: {text: string, both: boolean}[]}}
 */
export function inBoth(typed, message) {
  const inMessage = wordsOf(message);
  const markedThere = new Set();
  const before = typed.map((text) => {
    const words = wordsOf(text);
    const marked = new Set();
    for (let i = 0; i < words.length; i++) {
      for (let j = 0; j < inMessage.length; j++) {
        const same = (step) => Boolean(words[i + step]?.word) && words[i + step].word === inMessage[j + step]?.word;
        if (!same(0) || same(-1)) continue; // a run begins here, or it has begun before
        let long = 1;
        while (same(long)) long++;
        if (long < 3 && words.slice(i, i + long).every(({ word }) => LITTLE.has(word))) continue;
        for (let step = 0; step < long; step++) { marked.add(i + step); markedThere.add(j + step); }
      }
    }
    return pieces(text, words, marked);
  });
  return { typed: before, message: pieces(message, inMessage, markedThere) };
}

/**
 * A text in pieces again: the lines that stand out in it, and the rest. Nothing is changed or added.
 * @param {string} text  what you typed
 * @param {string[]} lines  parts of it. Only the spaces may be others
 * @returns {{text: string, out: boolean}[]}
 */
export function standsOut(text, lines) {
  const all = [];
  let done = 0;
  const places = lines.filter((line) => line.trim()).map((line) => {
    const words = line.trim().split(/\s+/u).map((word) => word.replace(/[\\^$.*+?()[\]{}|/-]/gu, "\\$&"));
    return new RegExp(words.join("\\s+"), "u").exec(text);
  }).filter(Boolean).sort((a, b) => a.index - b.index);
  for (const { 0: found, index } of places) {
    if (index < done) continue;
    if (index > done) all.push({ text: text.slice(done, index), out: false });
    all.push({ text: found, out: true });
    done = index + found.length;
  }
  if (done < text.length) all.push({ text: text.slice(done), out: false });
  return all;
}

/** Is there anything in these words that somebody would miss? Not in "i" or "and", and not in the name of the person. */
export const weighs = (text, who = "") => {
  const name = new Set(wordsOf(who).map(({ word }) => word));
  return wordsOf(text).some(({ word }) => word && !LITTLE.has(word) && !name.has(word));
};
