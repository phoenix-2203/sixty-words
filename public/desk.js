// What lies on the desk: his sixty words, what he says, and the slips with what you told him.
// Nothing here makes anybody wait. A line is written in less than a second, and the page can be used at once.

import { SHEET, splitWords } from "./shared/words.js";
import { Light } from "./light.js";
import { calm, move } from "./motion.js";

const EACH_WORD_MS = 55;
const DARKER_MS = 1100;

const $ = (selector) => document.querySelector(selector);
const make = (tag, more = {}) => Object.assign(document.createElement(tag), more);

export class Desk {
  #writing = 0;
  #left = SHEET;

  constructor() {
    this.light = new Light($("#light"), { still: calm() });
    this.main = $("#desk");
    this.his = $("#his");
    this.dots = Array.from({ length: SHEET }, () => make("i"));
    $("#sheet .dots").append(...this.dots);
  }

  get part() {
    return this.main.dataset.part;
  }

  /** How many of his sixty words he has said. */
  get used() {
    return SHEET - this.#left;
  }

  /** Puts everything on the desk that belongs to this part of the visit, and takes the rest away. */
  show(part) {
    const other = part !== this.part;
    this.main.dataset.part = part;
    for (const thing of this.main.querySelectorAll("[data-in]")) thing.hidden = !thing.dataset.in.split(" ").includes(part);
    if (other) scrollTo({ top: 0, behavior: "instant" });
  }

  /** A new friend, with all his words. */
  fresh() {
    this.#writing++;
    this.#count(SHEET);
    this.his.replaceChildren();
    $("#slips").replaceChildren();
    this.light.day(SHEET, 900);
  }

  /** Sets his words without any movement, for a page that was loaded again. */
  set(left) {
    this.#count(left);
    this.light.day(left, 0);
  }

  #count(left) {
    this.#left = left;
    this.dots.forEach((dot, i) => dot.classList.toggle("gone", i < SHEET - left));
    $("#sheet .count b").textContent = left;
    $("#sheet .count .unit").textContent = left === 1 ? "word left" : "words left";
  }

  /** He says these lines. Every word takes one dot of ink with it, and the room gets a little darker. */
  speak(lines, left) {
    const mine = ++this.#writing;
    const spans = [];
    this.his.replaceChildren(...lines.map((line) => {
      const row = make("p");
      for (const word of splitWords(line)) {
        const span = make("span", { textContent: word });
        spans.push(span);
        row.append(span, " ");
      }
      return row;
    }));
    this.his.classList.toggle("two", lines.length > 1);
    this.light.day(left, DARKER_MS);
    if (calm()) {
      for (const span of spans) span.className = "inked";
      return this.#count(left);
    }
    this.#count(left + spans.length);
    spans.forEach((span, i) => setTimeout(() => {
      span.className = "inked";
      if (mine === this.#writing) this.#count(left + spans.length - i - 1);
    }, i * EACH_WORD_MS));
  }

  /** What the page says about him while he is quiet. Not his words, so it costs nothing. */
  aside(text, kind) {
    this.#writing++;
    this.#count(this.#left);
    this.his.classList.remove("two");
    this.his.replaceChildren(make("p", { className: kind, textContent: text }));
  }

  /** What you typed lies on the desk. Only the last two slips stay. */
  slip(text) {
    const slip = make("p", { textContent: text });
    const slips = $("#slips");
    slips.append(slip);
    while (slips.children.length > 2) slips.firstChild.remove();
    move(slip, [{ opacity: 0, translate: "0 34px" }, { opacity: 1, translate: "0 0" }], { lasts: 320 });
  }

  /** Something new begins, and what you told him before is off the desk. */
  clearSlips() {
    $("#slips").replaceChildren();
  }

  /** These words lie on another paper now. */
  takeSlip(text) {
    for (const slip of [...$("#slips").children]) if (slip.textContent === text) slip.remove();
  }
}
