// Everything he says is written out here, so nobody needs sound.

import { splitWords } from "../shared/words.js";
import { wait } from "./sheet.js";

const COMMAND = /(?:ls -a|ls|file \S+|cat \S+|tar -\w+ \S+)$/;

export class Voice {
  #turn = 0; // grows with everything he says or does, so that an old gesture never covers a new word

  constructor(place) {
    this.place = place;
    place.classList.add("voice");
    this.lines = document.createElement("div");
    this.lines.setAttribute("aria-hidden", "true");
    this.ears = Object.assign(document.createElement("p"), { className: "for-ears" });
    this.ears.setAttribute("role", "status");
    place.append(this.lines, this.ears);
  }

  clear() {
    this.#turn++;
    this.lines.replaceChildren();
    this.ears.textContent = "";
  }

  /** Prepares his lines word by word. The sheet then sends each word here. Returns the places to fly to. */
  prepare(said) {
    this.#turn++;
    this.lines.replaceChildren(...said.map((line) => {
      const p = document.createElement("p");
      const command = line.match(COMMAND)?.[0];
      const start = command ? splitWords(line).length - splitWords(command).length : Infinity;
      splitWords(line).forEach((word, i) => {
        const span = document.createElement(i >= start ? "code" : "span");
        span.textContent = word;
        span.dataset.waiting = "";
        p.append(span, " ");
      });
      return p;
    }));
    this.ears.textContent = said.join(" ");
    return [...this.lines.querySelectorAll("[data-waiting]")];
  }

  /** Something he does without words. It costs him nothing. */
  aside(text) {
    this.#turn++;
    const p = Object.assign(document.createElement("p"), { className: "aside", textContent: text });
    this.lines.replaceChildren(p);
    this.ears.textContent = text;
  }

  async almost() {
    this.aside("…");
    const turn = this.#turn;
    await wait(1400);
    if (turn === this.#turn) this.aside("He almost says something. Then he goes quiet.");
  }
}
