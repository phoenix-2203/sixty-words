// What lies on the desk: his sixty words, what he says, and the slips with what you told him.
// Nothing here makes anybody wait. A line is written in less than a second, and the page can be used at once.

import { SHEET, splitWords } from "./shared/words.js";
import { Light } from "./light.js";
import { calm, move } from "./motion.js";
import { Street } from "./street/street.js";

const EACH_WORD_MS = 55;
const DARKER_MS = 1100;

const $ = (selector) => document.querySelector(selector);
const make = (tag, more = {}) => Object.assign(document.createElement(tag), more);

export class Desk {
  #writing = 0;
  #left = SHEET;

  constructor() {
    this.light = new Light($("#light"), { still: calm() });
    this.street = new Street($("#street"), { still: calm() });
    this.main = $("#desk");
    this.his = $("#his");
  }

  get part() {
    return this.main.dataset.part;
  }

  /** While you write. ready: is this what you want to send? trick: you ask him to write it. Empty: you are still writing. */
  get stage() {
    return this.main.dataset.stage;
  }

  set stage(name) {
    this.main.dataset.stage = name;
    if (!name) this.edited = false;
  }

  /** You have changed the message after he had read it. Then he reads it again before you send it. */
  set edited(is) {
    this.main.toggleAttribute("data-edited", is);
  }

  /** Puts everything on the desk that belongs to this part of the visit, and takes the rest away. */
  show(part) {
    const other = part !== this.part;
    this.main.dataset.part = part;
    if (other) this.stage = "";
    for (const thing of this.main.querySelectorAll("[data-in]")) thing.hidden = !thing.dataset.in.split(" ").includes(part);
    const at = ["first", "talk", "write"].indexOf(part); // tell him, he asks, you write
    for (const [i, step] of [...$("#steps").children].entries()) {
      step.classList.toggle("over", i < at);
      if (i === at) step.setAttribute("aria-current", "step");
      else step.removeAttribute("aria-current");
    }
    this.street.show(part);
    if (other) scrollTo({ top: 0, behavior: "instant" });
  }

  /** A new friend, with all his words. */
  fresh() {
    this.#writing++;
    this.street.begins();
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

  /** How many words he has left. */
  get left() {
    return this.#left;
  }

  #count(left) {
    this.#left = left;
    $("#sheet .count b").textContent = left;
    this.street.words(left);
  }

  /** He says these lines. Every word takes one dot of ink with it, and the room gets a little darker. */
  speak(lines, left, place = this.his) {
    const mine = ++this.#writing;
    const spans = [];
    if (lines.some((line) => /^(?:See\?|Good\.|It's all there)/u.test(line))) this.street.feels("happy", 3200);
    else if (lines.length) this.street.feels("open");
    place.replaceChildren(...lines.map((line) => {
      const row = make("p");
      // Two short sentences: if they need two lines, each gets its own. "Don't tell me." and "Tell Femi."
      const sentences = line.match(/[^.?!]+[.?!]*/gu) ?? [line];
      const short = sentences.length === 2 && sentences.every((one) => splitWords(one).length < 6);
      for (const one of short ? sentences : [line]) {
        const place = short ? make("i") : row;
        for (const word of splitWords(one)) {
          const span = make("span", { textContent: word });
          spans.push(span);
          place.append(span, " ");
        }
        if (short) row.append(place, " ");
      }
      return row;
    }));
    if (place === this.his) place.classList.toggle("two", lines.length > 1);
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
    if (kind === "reads") this.street.feels("reads");
    if (kind === "shakes") this.street.feels("no", 900);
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
