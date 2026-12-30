// Plays one recorded play back in 40 seconds. It needs no server, so the first page always works.

import { calm, move, wait } from "./motion.js";
import { Scene } from "./scene.js";

const NAMES = /^\S+(\n\S+)*$/;

export class Replay {
  #run = 0;
  #paused = false;

  /** light is shared with the visitor's own desk, so the replay touches it only while it plays. */
  constructor({ place, button, story, light, recording }) {
    this.playing = false;
    const ifPlaying = (what) => (...args) => { if (this.playing) light[what](...args); };
    this.scene = new Scene(place, { light: { day: ifPlaying("day"), dusk: ifPlaying("dusk") }, moon: 0.3 });
    for (const part of place.querySelectorAll("[role]")) part.removeAttribute("role"); // nothing in here may interrupt a screen reader
    this.button = button;
    this.recording = recording;
    story.textContent = tell(recording.events);
    button.addEventListener("click", () => this.#press());
  }

  /** The first page is shown. The replay starts by itself, but not for people who asked for less motion. */
  open() {
    if (!calm()) return this.play();
    this.playing = true;
    this.#empty();
    this.button.textContent = "Play";
  }

  #empty() {
    this.scene.returns();
    this.scene.reset();
    this.scene.price(12);
  }

  async play() {
    const run = ++this.#run;
    this.playing = true;
    this.#paused = false;
    this.button.textContent = "Pause";
    this.#empty();
    const alive = () => run === this.#run;
    let now = 0; // seconds played, without the pauses
    let seen = performance.now();
    const look = () => {
      const time = performance.now();
      if (!this.#paused) now += (time - seen) / 1000;
      seen = time;
    };
    const until = async (second) => {
      for (look(); now < second && alive(); look()) await wait(this.#paused ? 100 : Math.min(100, (second - now) * 1000));
    };
    for (const event of this.recording.events) {
      await until(event.at);
      if (!alive()) return;
      await this.#show(event, until, alive);
    }
    if (!alive()) return;
    this.#empty();
    this.button.textContent = "Play again";
  }

  async #show({ at, typed, screen, said, aside, letter, lasts, gone }, until, alive) {
    const { scene } = this;
    const { computer } = scene;
    if (gone) await scene.leaves();
    if (aside) {
      scene.does(aside);
      move(scene.aside, [{ opacity: 0 }, { opacity: 1 }], { lasts: 900 });
    }
    if (said) {
      scene.askButton.classList.add("pressed");
      await scene.say(said);
      scene.askButton.classList.remove("pressed");
    }
    if (typed) {
      scene.listening(false);
      const line = computer.typed("");
      for (let n = 1; n <= typed.length && alive(); n++) {
        line.textContent = typed.slice(0, n);
        await until(at + n * 0.07);
      }
      if (screen && typed === "ls" && NAMES.test(screen)) computer.shows(screen.split("\n"));
      else computer.answers(screen);
      if (!letter) scene.price(8);
    }
    if (letter) {
      scene.ask.hidden = true;
      const each = lasts / scene.sheet.left;
      await scene.write(letter, (i) => until(at + each * (i + 1)));
      scene.bye.hidden = false;
    }
  }

  /** Stops for good, because the visitor pressed Start. */
  stop() {
    this.#run++;
    this.playing = false;
    this.button.textContent = "Play again";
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
}

/** The replay in words, for people who can't see it. */
function tell(events) {
  return events.map(({ typed, said, aside, letter }) => {
    if (typed) return `The visitor types ${typed}.`;
    if (said) return `He says: ${said.join(" ")}`;
    if (letter) return `The parcel is open. His letter: ${letter}`;
    return aside ?? "";
  }).join(" ");
}
