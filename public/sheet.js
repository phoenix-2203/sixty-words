// His sheet of paper: sixty empty spaces. What he says is written into the last ones and torn off.
// What is left at the end is filled by his letter.

import { SHEET, splitWords } from "../shared/words.js";
import { calm, move, wait } from "./motion.js";

// Lengths of ordinary words, so that the empty sheet already looks like a letter.
const LENGTHS = [3, 4, 2, 5, 3, 6, 4, 2, 7, 3, 5, 4, 3, 2, 6, 5, 3, 4, 8, 2, 4, 3, 5, 6, 2, 3, 7, 4, 3, 5];
const COMMAND = /(?:ls -a|ls|file \S+|cat \S+|tar -\w+ \S+)$/;
const WRITING_MS = 170; // one word
const RESTS = { ".": 300, "?": 300, "!": 300, ",": 130, ":": 130 }; // he stops a little after a sentence

/** The words of a line, and which of them are a command for the computer. */
export function parts(line) {
  const words = splitWords(line);
  const command = line.match(COMMAND)?.[0];
  const from = command ? words.length - splitWords(command).length : words.length;
  return words.map((text, i) => ({ text, command: i >= from }));
}

export class Sheet {
  constructor(desk) {
    this.sheet = desk.querySelector(".sheet");
    this.words = desk.querySelector(".words");
    this.letter = desk.querySelector(".letter");
    this.count = desk.querySelector(".count b");
    this.reset();
  }

  reset(left = SHEET) {
    this.sheet.classList.remove("written");
    this.letter.textContent = "";
    this.words.replaceChildren(...LENGTHS.concat(LENGTHS).slice(0, left).flatMap((length) => {
      const slot = Object.assign(document.createElement("span"), { className: "slot" });
      slot.style.setProperty("--n", length);
      return [slot, " "];
    }));
    this.#show(left);
  }

  /** How many words he still has. It goes down with every word he writes, also in his letter. */
  get left() {
    return Number(this.count.textContent);
  }

  #show(left) {
    this.count.textContent = left;
  }

  get #empty() {
    return [...this.words.querySelectorAll(".slot:not(.has-word)")];
  }

  /** Marks the most that the next hint can take. */
  mark(most) {
    const slots = this.#empty;
    slots.forEach((slot, i) => slot.classList.toggle("may", i >= slots.length - most));
  }

  /** Writes a line into the last spaces, word by word. */
  async speak(line, onWord) {
    const said = parts(line);
    const slots = this.#empty.slice(-said.length);
    await this.#resize(() => slots.forEach((slot, i) => putWord(slot, said[i])));
    for (const slot of slots) {
      await this.#ink(slot);
      slot.classList.add("now");
      this.#show(this.left - 1);
      onWord?.(this.left);
    }
    await wait(calm() ? 0 : 260);
    return slots;
  }

  /** The written spaces are gone from the sheet, and the sheet is shorter. Returns where they were. */
  tear(slots) {
    const boxes = slots.map((slot) => slot.getBoundingClientRect());
    const [left, right] = [Math.min(...boxes.map((box) => box.left)), Math.max(...boxes.map((box) => box.right))];
    const [top, bottom] = [Math.min(...boxes.map((box) => box.top)), Math.max(...boxes.map((box) => box.bottom))];
    this.#resize(() => slots.forEach((slot) => { slot.nextSibling?.remove(); slot.remove(); }), 700);
    return { x: (left + right) / 2, y: (top + bottom) / 2 };
  }

  /** He almost says something: the last spaces stir, then rest again. */
  stir() {
    this.#empty.slice(-4).forEach((slot, i) => move(slot, [{ translate: "0 0" }, { translate: "0 -0.16em" }, { translate: "0 0" }], { lasts: 900, after: i * 70 }));
  }

  /** While he thinks about his letter, a small wave runs over the empty spaces. Returns a way to stop it. */
  think() {
    const slots = this.#empty;
    let at = 0;
    const timer = setInterval(() => move(slots[at++ % slots.length], [{ translate: "0 0" }, { translate: "0 -0.14em" }, { translate: "0 0" }], { lasts: 700 }), 130);
    return () => clearInterval(timer);
  }

  /** His letter, word by word. pace waits before the next word. A tap on the paper shows the rest at once. */
  async write(text, { pace, onWord } = {}) {
    const words = splitWords(text);
    const slots = this.#empty;
    await this.#resize(() => {
      this.sheet.classList.add("written");
      slots.forEach((slot, i) => putWord(slot, { text: words[i] }));
    }, 500);
    let hurry = false;
    const skip = () => { hurry = true; };
    this.sheet.addEventListener("pointerdown", skip, { once: true });
    for (const [i, slot] of slots.entries()) {
      if (!hurry && !pace) await this.#ink(slot);
      slot.classList.add("inked");
      this.#show(slots.length - i - 1);
      onWord?.(slots.length - i - 1);
      if (pace) await pace(i);
      else if (!hurry && !calm()) await wait(RESTS[words[i].at(-1)] ?? 0);
    }
    this.sheet.removeEventListener("pointerdown", skip);
    this.letter.textContent = text;
  }

  #ink(slot) {
    return move(slot.firstChild, [{ clipPath: "inset(-30% 101% -30% -6%)" }, { clipPath: "inset(-30% -8% -30% -6%)" }], { lasts: WRITING_MS, easing: "linear" });
  }

  /** Changes something on the sheet and lets the paper grow or shrink to its new size. */
  async #resize(change, lasts = 260) {
    const before = this.sheet.offsetHeight;
    change();
    const after = this.sheet.offsetHeight;
    if (before !== after) await move(this.sheet, [{ height: `${before}px` }, { height: `${after}px` }], { lasts });
  }
}

function putWord(slot, { text, command }) {
  slot.classList.add("has-word");
  slot.replaceChildren(Object.assign(document.createElement("span"), { className: command ? "ink command" : "ink", textContent: text }));
}

/** A strip of paper with what he said. A command on it can be tapped. */
export function makeStrip(line) {
  const said = parts(line);
  const words = said.filter(({ command }) => !command).map(({ text }) => text).join(" ");
  const command = said.filter((part) => part.command).map(({ text }) => text).join(" ");
  const slip = Object.assign(document.createElement("div"), { className: "slip" });
  slip.append(words, words && command ? " " : "");
  if (command) slip.append(Object.assign(document.createElement("code"), { textContent: command }));
  const strip = Object.assign(document.createElement("div"), { className: "strip" });
  strip.append(slip);
  return strip;
}
