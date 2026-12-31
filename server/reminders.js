// The next friend comes back by himself: one signal to one browser, in a minute, tomorrow or in three days.
//
// What is kept until then: the address of the browser and the time. No name, no text, and nothing that says which
// visit it was. As soon as the signal is sent, or the browser doesn't want it any more, the line is deleted.

import { execFile } from "node:child_process";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { promisify } from "node:util";
import { TIMES, choices } from "../shared/times.js";
import { isBrowser } from "./push.js";

const MINUTE = 60_000;
const SOON = 5 * MINUTE; // for so long this computer simply stays awake
const MOST_TRIES = 5;
const MOST_KEPT = 500;

/** Wakes this computer at a time, although it sleeps. Fly.io calls that an automation. There is only one, for the next reminder. */
export class Alarm {
  constructor({ call = (...args) => promisify(execFile)("sprite-env", ["automation", ...args], { timeout: 15_000 }) } = {}) {
    this.call = call;
    this.last = Promise.resolve();
  }

  /** @param {number | null} at  null if nobody has to be woken */
  set(at) {
    this.last = this.last.then(async () => {
      await this.call("delete", "next-friend").catch(() => {}); // there may be none
      if (at === null) return;
      const time = new Date(Math.ceil(at / MINUTE) * MINUTE);
      const cron = [time.getUTCMinutes(), time.getUTCHours(), time.getUTCDate(), time.getUTCMonth() + 1, "*"].join(" ");
      await this.call("create", "next-friend", "--cron", cron, "--exec", "--timeout", "120", "--after", "sleep_if_woken", "--", "/bin/sh", "-c", "curl -fsS -X POST http://localhost:8080/api/ring");
    }).catch((error) => console.error("alarm:", error.message.split("\n")[0]));
    return this.last;
  }
}

export class Reminders {
  #file;
  #list = [];
  #ringing = false;

  /** push: sends the signal (push.js). awake: keeps this computer awake for the next minutes. alarm: wakes it later */
  constructor({ file, push, awake, alarm, now = Date.now }) {
    Object.assign(this, { push, awake, alarm, now });
    this.#file = file;
    try {
      const kept = JSON.parse(readFileSync(file, "utf8"));
      this.#list = kept.filter(({ address, at }) => isBrowser(address) && Number.isFinite(at)).map(({ address, at, tries = 0 }) => ({ address, at, tries }));
    } catch { /* the first time there is no file */ }
    if (this.#list.length) this.#plan();
  }

  /** Somebody waits for the next minutes, so this computer must not fall asleep. */
  get isSoon() {
    return this.#list.some(({ at }) => at - this.now() < SOON);
  }

  get waiting() {
    return this.#list.length;
  }

  /** @returns {{at: number} | null}  null if this can't be promised */
  add(address, when) {
    if (!isBrowser(address) || !choices(this.now()).includes(when) || this.#list.length >= MOST_KEPT) return null;
    const at = this.now() + TIMES[when].ms;
    this.#list = [...this.#list.filter((one) => one.address !== address), { address, at, tries: 0 }]; // only one for each browser
    this.#plan();
    return { at };
  }

  /** Sends every signal whose time has come. */
  async ring() {
    if (this.#ringing) return;
    this.#ringing = true;
    try {
      const due = this.#list.filter(({ at }) => at <= this.now());
      if (!due.length) return;
      await Promise.all(due.map(async (one) => {
        const how = await this.push.wake(one.address);
        if (how === "later" && one.tries + 1 < MOST_TRIES) Object.assign(one, { tries: one.tries + 1, at: this.now() + MINUTE });
        else this.#list = this.#list.filter((other) => other !== one);
        console.log(`next friend: ${how}`); // no address in the log
      }));
      this.#plan();
    } finally {
      this.#ringing = false;
    }
  }

  #plan() {
    mkdirSync(dirname(this.#file), { recursive: true });
    writeFileSync(`${this.#file}.new`, JSON.stringify(this.#list), { mode: 0o600 });
    renameSync(`${this.#file}.new`, this.#file);
    if (this.isSoon) this.awake.hold();
    clearTimeout(this.timer);
    const next = Math.min(...this.#list.map(({ at }) => at));
    if (!Number.isFinite(next)) return void this.alarm.set(null);
    this.timer = setTimeout(() => this.ring(), Math.min(Math.max(0, next - this.now()), 2 ** 31 - 1));
    this.timer.unref?.();
    const later = this.#list.map(({ at }) => at).filter((at) => at - this.now() >= SOON);
    this.alarm.set(later.length ? Math.min(...later) : null);
  }
}

/** For an iPhone: a file that its calendar understands. There is nothing private in it. */
export function calendar(when, address, now = Date.now()) {
  if (!["day", "days"].includes(when) || !choices(now).includes(when)) return null;
  const stamp = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d+/gu, "");
  const at = now + TIMES[when].ms;
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Sixty Words//EN", "BEGIN:VEVENT", `UID:${at}@sixty-words`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(at)}`, `DTEND:${stamp(at + 15 * MINUTE)}`,
    "SUMMARY:The next AI friend is there", `DESCRIPTION:${address}`, `URL:${address}`, "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:The next AI friend is there", "TRIGGER:PT0S", "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
}
