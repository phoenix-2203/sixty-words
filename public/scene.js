// One desk: his sheet, the strips he tears off it, and his small computer.
// The replay on the first page and the visitor's own desk are made here, from the same parts.

import { Computer } from "./computer.js";
import { calm, move, wait } from "./motion.js";
import { makeStrip, Sheet } from "./sheet.js";

const KEPT_STRIPS = 3;

export class Scene {
  #turn = 0; // grows with everything he says or does, so that an old gesture never covers a new word

  constructor(place, { light, tap, moon = 1 }) {
    place.replaceChildren(document.getElementById("desk-parts").content.cloneNode(true));
    this.place = place;
    this.light = light;
    this.moon = moon;
    this.sheet = new Sheet(place);
    this.computer = new Computer(place, { tap });
    for (const name of ["tray", "said", "aside", "ask", "ask-button", "cost", "answer", "asked", "skip", "bye", "bye-button"]) this[name.replace(/-b/, "B")] = place.querySelector(`.${name}`);
  }

  reset(left) {
    this.#turn++;
    this.sheet.reset(left);
    this.computer.clear();
    this.computer.case.hidden = false;
    this.tray.replaceChildren();
    this.asked.replaceChildren();
    this.said.textContent = this.aside.textContent = "";
    this.bye.hidden = true;
    this.listening(false);
    this.light.day(this.sheet.left);
  }

  /** While he waits for an answer, the place to answer takes the place of the button. */
  listening(yes) {
    this.answer.hidden = !yes;
    this.ask.hidden = yes;
  }

  /** The most his next hint can cost, in words and on the sheet. 0 means that he only points now. */
  price(most) {
    this.sheet.mark(most);
    this.cost.replaceChildren();
    if (most) this.cost.append("He may spend up to ", Object.assign(document.createElement("b"), { textContent: `${most} words` }), ".");
    else this.cost.textContent = "He keeps his last words for your letter. Now he only points, and that is free.";
  }

  /** He says a hint, and the first time also his question. Every word is written on the sheet and torn off it. */
  async say([hint, question]) {
    this.#turn++;
    this.aside.textContent = "";
    this.said.textContent = [hint, question].filter(Boolean).join(" ");
    this.sheet.mark(0);
    const landed = [await this.#tear(hint, this.tray)];
    if (question) {
      this.listening(true);
      this.answer.classList.add("asking"); // the place to answer comes when he has asked
      landed.push(await this.#tear(question, this.asked));
      this.answer.classList.remove("asking");
    }
    await Promise.all(landed.map(({ rest }) => rest));
  }

  /** Resolves as soon as the strip is torn off. "rest" resolves when it lies where it belongs. */
  async #tear(line, place) {
    const slots = await this.sheet.speak(line, (left) => this.light.day(left, 1400));
    const strip = this.#lay(line, place);
    const to = strip.getBoundingClientRect();
    const from = this.sheet.tear(slots);
    const [dx, dy] = [from.x - to.left - to.width / 2, from.y - to.top - to.height / 2];
    return {
      rest: move(strip, [
        { translate: `${dx}px ${dy}px`, rotate: "-0.7deg" },
        { translate: `${dx + 14}px ${dy + 12}px`, rotate: "2.6deg", offset: 0.24, easing: "cubic-bezier(0.5, 0, 0.2, 1)" },
        { translate: "0 0", rotate: getComputedStyle(strip).rotate },
      ], { lasts: 1150, easing: "ease-out" }),
    };
  }

  #lay(line, place) {
    const strip = makeStrip(line);
    place.append(strip);
    const strips = [...place.children];
    strips.slice(0, -KEPT_STRIPS).forEach((old) => old.remove());
    strips.slice(-KEPT_STRIPS).reverse().forEach((one, back) => one.style.setProperty("--back", back));
    return strip;
  }

  /** What he said before a reload, without any movement. */
  remember(question) {
    this.asked.replaceChildren(makeStrip(question));
    this.said.textContent = question;
    this.listening(true);
  }

  /** Something he does without words. It costs him nothing. */
  does(text) {
    this.#turn++;
    this.aside.textContent = this.said.textContent = text;
  }

  async almostSpeaks() {
    this.does("…");
    const turn = this.#turn;
    this.sheet.stir();
    await wait(1400);
    if (turn === this.#turn) this.does("He almost says something. Then he goes quiet.");
  }

  /** The letter fills the sheet, and the sun goes down with it. */
  async write(letter, pace) {
    this.#turn++;
    this.aside.textContent = "";
    this.sheet.mark(0);
    await this.sheet.write(letter, { pace, onWord: (left) => this.light.day(left, 700) });
  }

  /** His computer is really gone now. What stays is the place on the desk where it stood. */
  async leaves() {
    this.light.dusk(2800, this.moon);
    this.place.firstElementChild.classList.add("left-behind");
    const mark = this.place.querySelector(".scene > .mark");
    const fade = (element, after) => move(element, [{ opacity: 1 }, { opacity: 0 }], { lasts: 1100, after }).then(() => { element.style.opacity = 0; });
    mark.style.opacity = 0.62;
    await Promise.all([fade(this.computer.case, 0), ...[this.sheet.sheet.parentElement, this.tray, this.bye].map((element) => fade(element, 500))]);
    if (calm()) return;
    await wait(200);
  }

  /** Undoes leaves(), so that the same desk can be used again. */
  returns() {
    this.place.firstElementChild.classList.remove("left-behind");
    for (const element of [this.computer.case, this.sheet.sheet.parentElement, this.tray, this.bye, this.place.querySelector(".scene > .mark")]) element.style.opacity = "";
  }

  arrives() {
    move(this.sheet.sheet.parentElement, [{ translate: "-6% 5%", rotate: "-4deg", opacity: 0 }, { translate: "0 0", opacity: 1 }], { lasts: 800 });
    move(this.computer.case, [{ translate: "7% 6%", rotate: "3deg", opacity: 0 }, { translate: "0 0", opacity: 1 }], { lasts: 800, after: 160 });
  }
}
