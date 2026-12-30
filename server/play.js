// The rules of one play. No network and no clock in here: only what is allowed and what it costs.

import { SHEET, countWords, splitWords } from "../shared/words.js";
import { FILES, LETTER, stepAfter, stepAfterRefusal } from "./desk.js";

export const QUESTION = "Who helped you once?";
export const LONGEST_HINT = 8;
export const SHORTEST_HINT = 3; // "tar -xf photo.jpg"
export const KEPT_FOR_THE_LETTER = 10;
export const LONGEST_ANSWER = 200; // characters

export class Play {
  phase = "setting"; // setting, playing, opened, leaving, gone, stopped
  step = "look";
  files = new Set(FILES);
  spoken = []; // every word he has said, in order
  asks = 0;
  question = "not yet"; // not yet, waiting, answered, skipped
  answer = null; // kept in memory only, wiped when the play ends
  letter = null;

  get left() {
    return SHEET - this.spoken.length;
  }

  /** The longest hint he can still give. 0 means he has gone quiet and can only point. */
  get longestHint() {
    const canSpend = this.left - KEPT_FOR_THE_LETTER - this.#questionCost;
    return canSpend < SHORTEST_HINT ? 0 : Math.min(LONGEST_HINT, canSpend);
  }

  /** The most the next ask can take from the sheet. Shown before the visitor presses. */
  get mostAnAskCanCost() {
    return this.longestHint && this.longestHint + this.#questionCost;
  }

  get #questionCost() {
    return this.asks === 0 ? countWords(QUESTION) : 0;
  }

  /** He says a hint. The first time he also asks his question. Returns what he said, line by line. */
  hear(hint) {
    if (this.phase !== "playing") throw new Error("He can only speak while the parcel is closed");
    if (countWords(hint) > this.longestHint) throw new Error("That hint is longer than he can afford");
    const lines = this.asks === 0 ? [hint, QUESTION] : [hint];
    if (this.asks === 0) this.question = "waiting";
    this.asks += 1;
    this.spoken.push(...lines.flatMap(splitWords));
    return lines;
  }

  /** The answer is free. An empty one counts as skipping. */
  reply(text) {
    if (this.question !== "waiting") return;
    const answer = String(text ?? "").trim().slice(0, LONGEST_ANSWER);
    this.answer = answer || null;
    this.question = answer ? "answered" : "skipped";
  }

  /** Called after a line that the gate refused. It can still show how much a visitor has understood. */
  tried(line) {
    this.step = stepAfterRefusal(this.step, line);
  }

  /** Called after a command that worked. Returns true if it opened the parcel. */
  ran(argv) {
    this.step = stepAfter(this.step, argv);
    if (this.step !== "opened") return false;
    this.files.add(LETTER);
    if (this.question === "waiting") this.question = "skipped";
    this.phase = "opened";
    return true;
  }

  /** All that the writer of his letter may know. */
  get forTheLetter() {
    return { left: this.left, asked: this.asks > 0, answer: this.answer };
  }

  writes(letter) {
    if (countWords(letter) !== this.left) throw new Error(`The letter has ${countWords(letter)} words, the sheet has room for ${this.left}`);
    this.letter = letter;
  }

  forget() {
    this.answer = null;
  }

  /** What the page may know. Never the answer, and never the step, which would give the puzzle away. */
  get view() {
    const { phase, left, mostAnAskCanCost, asks, question, letter } = this;
    return { phase, left, mostAnAskCanCost, asks, question, letter };
  }
}
