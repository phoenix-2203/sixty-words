// Plays one recorded play back in 40 seconds. It needs no server, so the first page always works.

import { Screen } from "/screen.js";
import { calm, Sheet, wait } from "/sheet.js";
import { Voice } from "/voice.js";

export class Replay {
  #run = 0;
  #paused = false;

  constructor({ place, button, recording }) {
    const [paper, computer] = [document.createElement("div"), document.createElement("div")];
    const parts = Object.fromEntries(["sheet", "voice", "screen"].map((name) => [name, document.createElement("div")]));
    paper.append(parts.sheet, parts.voice);
    computer.append(parts.screen);
    place.replaceChildren(paper, computer);
    this.sheet = new Sheet(parts.sheet);
    this.voice = new Voice(parts.voice);
    this.screen = new Screen(parts.screen, { label: "The computer's screen in the replay" });
    // Nothing in the replay may interrupt a screen reader. The same story is in its last frame.
    this.voice.ears.removeAttribute("role");
    this.screen.place.setAttribute("aria-live", "off");
    this.button = button;
    this.recording = recording;
    button.addEventListener("click", () => this.#press());
    if (calm()) this.#lastFrame();
    else this.play();
  }

  async play() {
    const run = ++this.#run;
    this.#paused = false;
    this.button.textContent = "Pause";
    this.sheet.reset();
    this.voice.clear();
    this.screen.clear();
    const alive = () => run === this.#run;
    let now = 0;
    const until = async (second) => {
      while (now < second && alive()) {
        await wait(100);
        if (!this.#paused) now += 0.1;
      }
    };
    for (const event of this.recording.events) {
      await until(event.at);
      if (!alive()) return;
      if (event.typed) await this.#type(event.typed, () => until(now + 0.1), alive);
      if (event.screen) this.screen.answers(event.screen);
      if (event.said) await this.sheet.take(this.voice.prepare(event.said));
      if (event.aside) this.voice.aside(event.aside);
      if (event.letter) {
        const each = event.lasts / this.sheet.left;
        const begin = now;
        let word = 0;
        await this.sheet.fill(event.letter, () => until(begin + each * ++word));
      }
    }
    if (alive()) this.button.textContent = "Play again";
  }

  /** Stops for good, for example because the visitor pressed Start. */
  stop() {
    this.#run++;
    this.button.textContent = "Play again";
  }

  async #type(line, tick, alive) {
    const p = this.screen.typed("");
    for (const letter of line) {
      if (!alive()) return;
      p.textContent += letter;
      await tick();
    }
  }

  #press() {
    if (this.button.textContent === "Pause") {
      this.#paused = true;
      this.button.textContent = "Go on";
    } else if (this.button.textContent === "Go on") {
      this.#paused = false;
      this.button.textContent = "Pause";
    } else {
      this.play();
    }
  }

  /** For people who asked their computer for less motion: the end of the play, standing still. */
  #lastFrame() {
    for (const { typed, screen, said, letter, aside } of this.recording.events) {
      if (typed) this.screen.typed(typed);
      if (screen) this.screen.answers(screen);
      if (said) this.sheet.take(this.voice.prepare(said));
      if (aside) this.voice.aside(aside);
      if (letter) this.sheet.fill(letter, () => {});
    }
    this.button.textContent = "Play";
  }
}
