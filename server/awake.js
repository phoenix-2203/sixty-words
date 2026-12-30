// Keeps this Sprite awake while someone is at a desk. Without this it falls asleep after
// 30 quiet seconds, and a visitor who closed the page would leave a friend's computer behind.

import { execFile } from "node:child_process";

const HOLD_FOR = "15m"; // longer than the quiet time after which a desk is freed
const RENEW_AFTER_MS = 2 * 60_000;

const spriteEnv = (...args) => execFile("sprite-env", ["keep-awake", ...args], { timeout: 10_000 }, (error) => {
  if (error) console.error("keep-awake:", error.message.split("\n")[0]);
});

export class Awake {
  #since = null;

  constructor({ call = spriteEnv, now = Date.now } = {}) {
    this.call = call;
    this.now = now;
  }

  hold() {
    if (this.#since !== null && this.now() - this.#since < RENEW_AFTER_MS) return;
    this.#since = this.now();
    this.call("--for", HOLD_FOR);
  }

  release() {
    if (this.#since === null) return;
    this.#since = null;
    this.call("--release");
  }
}
