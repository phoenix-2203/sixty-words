// The small old computer: what was typed and what it answered.

export class Screen {
  constructor(place, { label = "The computer's screen" } = {}) {
    this.place = place;
    place.classList.add("screen");
    place.setAttribute("role", "log");
    place.setAttribute("aria-label", label);
    place.tabIndex = 0;
  }

  clear() {
    this.place.replaceChildren();
  }

  typed(line) {
    return this.#add(line, "typed");
  }

  answers(text) {
    if (text) this.#add(text, "answer");
  }

  refuses(text) {
    this.#add(text, "refused");
  }

  #add(text, className) {
    const p = Object.assign(document.createElement("p"), { className, textContent: text });
    this.place.append(p);
    this.place.scrollTop = this.place.scrollHeight;
    return p;
  }
}
