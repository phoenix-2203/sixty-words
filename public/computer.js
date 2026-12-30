// His small computer: a screen, a line to type in, and five keys for people who would rather tap.

export const COMMANDS = ["ls", "ls -a", "file", "cat", "tar"];

export class Computer {
  /** tap: called with the text of a key or a name that was pressed */
  constructor(desk, { tap = () => {} } = {}) {
    this.case = desk.querySelector(".computer");
    this.log = desk.querySelector(".log");
    this.line = desk.querySelector(".prompt input");
    this.run = desk.querySelector(".run");
    this.names = new Set();
    this.tap = tap;
    desk.querySelector(".keys").append(...COMMANDS.map((command) => this.#button(command, command === "ls -a" ? "key wide" : "key")));
  }

  clear() {
    this.log.replaceChildren();
    this.names.clear();
    this.line.value = "";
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

  /** The names on the desk. Each can be tapped. */
  shows(names) {
    for (const name of names) this.names.add(name);
    const p = this.#add("", "answer");
    p.replaceChildren(...names.map((name) => this.#button(name, "name")));
    this.#down();
  }

  #button(text, className) {
    const button = Object.assign(document.createElement("button"), { type: "button", className, textContent: text });
    button.addEventListener("click", () => this.tap(text));
    return button;
  }

  #add(text, className) {
    const p = Object.assign(document.createElement("p"), { className, textContent: text });
    this.log.append(p);
    this.#down();
    return p;
  }

  #down() {
    this.log.scrollTop = this.log.scrollHeight;
  }
}
