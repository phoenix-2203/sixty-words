// His sheet of paper: sixty empty spaces. Words he says leave it from the end.
// What is left at the end is filled by his letter.

import { SHEET, splitWords } from "../shared/words.js";

// Lengths of ordinary words, so that the empty sheet already looks like a letter.
const LENGTHS = [3, 4, 2, 5, 3, 6, 4, 2, 7, 3, 5, 4, 3, 2, 6, 5, 3, 4, 8, 2, 4, 3, 5, 6, 2, 3, 7, 4, 3, 5];

export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export class Sheet {
  /** @param {HTMLElement} place  @param {{count?: (left: number) => string}} options */
  constructor(place, { count = (left) => `${left} words left` } = {}) {
    this.count = count;
    this.counter = Object.assign(document.createElement("p"), { className: "sheet-count" });
    this.words = Object.assign(document.createElement("p"), { className: "sheet-words" });
    this.words.setAttribute("aria-hidden", "true");
    this.spoken = Object.assign(document.createElement("p"), { className: "for-ears" }); // the same words for screen readers
    place.classList.add("sheet");
    place.append(this.counter, this.words, this.spoken);
    this.reset();
  }

  reset(left = SHEET) {
    this.words.parentElement.classList.remove("written");
    this.words.replaceChildren(...Array.from({ length: SHEET }, (_, i) => {
      const slot = document.createElement("span");
      slot.className = "slot";
      slot.style.setProperty("--n", LENGTHS[i % LENGTHS.length]);
      return slot;
    }));
    this.spoken.textContent = "";
    for (const slot of [...this.words.children].slice(left)) slot.classList.add("gone");
    this.#showCount();
  }

  get left() {
    return this.words.querySelectorAll(".slot:not(.gone)").length;
  }

  #showCount() {
    this.counter.textContent = this.count(this.left);
  }

  /** The words leave the last empty spaces, one after another, and fly to where he says them. */
  async take(targets) {
    const slots = [...this.words.querySelectorAll(".slot:not(.gone)")].slice(-targets.length);
    for (const [i, target] of targets.entries()) {
      this.#fly(slots[i], target);
      slots[i].classList.add("gone");
      this.#showCount();
      await wait(calm() ? 0 : 230);
    }
    await wait(calm() ? 0 : 500);
  }

  #fly(slot, target) {
    const hidden = !slot.offsetParent; // the visitor has already gone on, for example from the replay to the desk
    if (calm() || hidden) return void target.removeAttribute("data-waiting");
    const [from, to] = [slot.getBoundingClientRect(), target.getBoundingClientRect()];
    const word = Object.assign(document.createElement("span"), { className: "flying", textContent: target.textContent });
    word.style.left = `${from.left + scrollX}px`;
    word.style.top = `${from.top + scrollY}px`;
    document.body.append(word);
    word.animate([{ transform: "none" }, { transform: `translate(${to.left - from.left}px, ${to.top - from.top}px)` }], { duration: 600, easing: "ease-in-out" }).finished.finally(() => {
      word.remove();
      target.removeAttribute("data-waiting");
    });
  }

  /** He almost says something: the last spaces stir, then rest again. */
  stir() {
    this.#lift([...this.words.querySelectorAll(".slot:not(.gone)")].slice(-4));
  }

  /** While he writes, a small wave runs over the empty spaces. Returns a way to stop it. */
  writing() {
    const slots = [...this.words.querySelectorAll(".slot:not(.gone)")];
    let at = 0;
    const timer = setInterval(() => this.#lift([slots[at++ % slots.length]]), 140);
    return () => clearInterval(timer);
  }

  #lift(slots) {
    if (calm()) return;
    for (const slot of slots) slot.animate([{ transform: "none" }, { transform: "translateY(-5px)" }, { transform: "none" }], { duration: 900, easing: "ease-in-out" });
  }

  /** The letter appears word by word in the spaces that are left. pace waits a little before the next word. */
  async fill(letter, pace = () => wait(calm() ? 0 : 190)) {
    const slots = [...this.words.querySelectorAll(".slot:not(.gone)")];
    for (const [i, word] of splitWords(letter).entries()) {
      slots[i].classList.add("told");
      slots[i].textContent = word;
    }
    this.spoken.textContent = letter;
    this.words.parentElement.classList.add("written");
    this.counter.textContent = `His last ${slots.length} words`;
    for (const slot of slots) {
      slot.classList.add("inked");
      await pace();
    }
  }

  /** For the visitor's own words, while they type. */
  mirror(text) {
    this.words.parentElement.classList.add("written");
    const typed = splitWords(text);
    [...this.words.children].forEach((slot, i) => {
      const has = i < typed.length;
      slot.classList.toggle("told", has);
      slot.classList.toggle("inked", has);
      slot.textContent = has ? typed[i] : "";
    });
    this.counter.textContent = this.count(SHEET - typed.length);
  }
}
