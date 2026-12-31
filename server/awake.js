// Keeps this Sprite awake while somebody is here. Without this it falls asleep after
// 30 quiet seconds, and a visitor who closed the page would leave a friend's computer behind.

import { execFile } from "node:child_process";

const HOLD_FOR = "15m"; // longer than the quiet time after which a place is freed
const RENEW_AFTER_MS = 2 * 60_000;

const spriteEnv = (...args) => execFile("sprite-env", ["keep-awake", ...args], { timeout: 10_000 }, (error) => {
  if (error) console.error("keep-awake:", error.message.split("\n")[0]);
});

export class Awake {
  #since = null;

  /** needed: is there still something to do, although nobody is here? */
  constructor({ call = spriteEnv, now = Date.now, needed = () => false } = {}) {
    this.call = call;
    this.now = now;
    this.needed = needed;
  }

  hold() {
    if (this.#since !== null && this.now() - this.#since < RENEW_AFTER_MS) return;
    this.#since = this.now();
    this.call("--for", HOLD_FOR);
  }

  release() {
    if (this.#since === null || this.needed()) return;
    this.#since = null;
    this.call("--release");
  }
}
