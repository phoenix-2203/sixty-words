// Our own small AI. It reads every text for danger on this computer, so it is still there when no AI at Groq answers.
//
// It is a BERT encoder: 33 million numbers, made from bge-small-en-v1.5 and trained for this (own-ai/README.md).
// The engine is own-ai/engine.c, compiled to WebAssembly. No library is used, and nothing leaves this computer.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { plain } from "../shared/danger.js";

const DIM = 384, FF = 1536, LAYERS = 12, MOST = 96; // the same as in engine.c
const TRAINED_ON = 78; // word pieces. A longer text is read in parts
const OVERLAP = 24;
const PAGE = 65_536;

/** Above this it is "maybe". On practice texts that were written to fool it, that stops about 1 of 10 ordinary ones. */
const LIMIT = 0.9;
/** Between these and the limit it is "unsure". Ordinary stories stay far below 0.25. An answer needs six words, or it can't be read that well. */
const UNSURE = { story: { from: 0.25, words: 4 }, answer: { from: 0.8, words: 6 } };

export class OwnAi {
  #memory;
  #engine;
  #at = {};

  constructor(folder = fileURLToPath(new URL("../own-ai/", import.meta.url))) {
    const words = readFileSync(`${folder}/words.txt`, "utf8").trimEnd().split("\n");
    this.words = new Map(words.map((word, number) => [word, number]));
    this.#load(readFileSync(`${folder}/engine.wasm`), readFileSync(`${folder}/model.bin`), words.length);
  }

  /**
   * story: it is their story, and not an answer to one of his questions
   * @returns {Promise<"fine" | "unsure" | "maybe">} One, two or three words can't tell us anything.
   */
  async reads(text, { story = false } = {}) {
    const { length } = plain(text).trim().split(" ");
    if (length < 4) return "fine";
    const danger = await this.danger(text);
    const unsure = UNSURE[story ? "story" : "answer"];
    return danger > LIMIT ? "maybe" : danger > unsure.from && length >= unsure.words ? "unsure" : "fine";
  }

  /** How likely is danger in this text, from 0 to 1? In a long text the worst part counts. */
  async danger(text) {
    const pieces = this.pieces(plain(text));
    let worst = 0;
    for (let from = 0; ; from += TRAINED_ON - OVERLAP) {
      const [fine] = this.#read(pieces.slice(from, from + TRAINED_ON));
      worst = Math.max(worst, 1 - fine);
      if (from + TRAINED_ON >= pieces.length) return worst;
      await new Promise(setImmediate); // other visitors don't wait for a long text
    }
  }

  /** The text as numbers of word pieces: "disappearing" may become "disappear" and "##ing". */
  pieces(text) {
    const numbers = [];
    const spaced = text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/\s/gu, " ").replace(/\p{C}/gu, "").replace(/\p{P}|[$+<=>^`|~]/gu, " $& ");
    for (const word of spaced.split(" ").filter(Boolean)) {
      const found = [];
      for (let from = 0, to; from < word.length && word.length <= 100; from = to) {
        for (to = word.length; to > from; to--) if (this.words.has((from ? "##" : "") + word.slice(from, to))) break;
        if (to === from) break;
        found.push(this.words.get((from ? "##" : "") + word.slice(from, to)));
        if (to === word.length) found.whole = true;
      }
      numbers.push(...(found.whole ? found : [this.words.get("[UNK]")]));
    }
    return numbers;
  }

  /** @returns {number[]} how likely: fine, a danger to themselves, somebody hurts them */
  #read(pieces) {
    const all = [this.words.get("[CLS]"), ...pieces, this.words.get("[SEP]")];
    const { numbers, words, wordSize, weights, scores } = this.#at;
    new Int32Array(this.#memory.buffer, numbers, all.length).set(all);
    this.#engine.read(numbers, all.length, words, wordSize, weights, scores);
    const powers = [...new Float32Array(this.#memory.buffer, scores, 3)].map(Math.exp);
    const sum = powers.reduce((a, b) => a + b);
    return powers.map((power) => power / sum);
  }

  /** model.bin has the numbers in the order in which engine.c uses them. Most of them take only one byte there. */
  #load(engine, model, count) {
    const dense = (from, to) => (from + 1) * to;
    const weights = MOST * DIM + 2 * DIM + LAYERS * (4 * dense(DIM, DIM) + dense(DIM, FF) + dense(FF, DIM) + 4 * DIM) + dense(DIM, 3);
    const sizes = { numbers: 4 * MOST, scores: 16, wordSize: 4 * count, words: count * DIM, weights: 4 * weights, rowSize: 4 * FF, bytes: FF * DIM };
    let end = 20 * PAGE; // the engine itself needs the first ones
    for (const [name, size] of Object.entries(sizes)) {
      this.#at[name] = end;
      end += Math.ceil(size / 16) * 16;
    }
    this.#memory = new WebAssembly.Memory({ initial: Math.ceil(end / PAGE) });
    this.#engine = new WebAssembly.Instance(new WebAssembly.Module(engine), { env: { memory: this.#memory } }).exports;

    const memory = new Uint8Array(this.#memory.buffer);
    const at = this.#at;
    let read = 0;
    let write = at.weights;
    const copy = (to, size) => {
      memory.set(model.subarray(read, read + size), to);
      read += size;
    };
    const real = (numbers) => {
      copy(write, 4 * numbers);
      write += 4 * numbers;
    };
    const oneByte = (from, to) => {
      copy(at.rowSize, 4 * to);
      copy(at.bytes, from * to);
      this.#engine.widen(write, at.bytes, at.rowSize, to, from);
      write += 4 * from * to;
      real(to);
    };
    copy(at.wordSize, 4 * count);
    copy(at.words, count * DIM);
    real(MOST * DIM + 2 * DIM);
    for (let layer = 0; layer < LAYERS; layer++) {
      for (let i = 0; i < 4; i++) oneByte(DIM, DIM);
      real(2 * DIM);
      oneByte(DIM, FF);
      oneByte(FF, DIM);
      real(2 * DIM);
    }
    real(dense(DIM, 3));
    if (read !== model.length) throw new Error(`own-ai/model.bin should have ${read} bytes, but it has ${model.length}`);
  }
}
