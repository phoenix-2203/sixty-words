// How many visits there are in a day: in total, for one browser and for one internet address.
// The free credit has to last until 6 January, so this is what keeps the door open for the next person.
//
// Addresses are never written down. Only a short scrambled code is kept, and it is wiped every day.

import { createHash, randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

export class Limits {
  #file;
  #today;
  #day;

  constructor({ file, perDay, perBrowser, perAddress, today = () => new Date().toISOString().slice(0, 10) }) {
    this.#file = file;
    this.#today = today;
    this.perDay = perDay;
    this.perBrowser = perBrowser;
    this.perAddress = perAddress;
    try {
      const day = JSON.parse(readFileSync(file, "utf8"));
      this.#day = Number.isInteger(day.visits) ? day : null;
    } catch {
      this.#day = null;
    }
  }

  get leftToday() {
    return Math.max(0, this.perDay - this.#now().visits);
  }

  /** Counts one visit. Returns why not, if a limit is reached: "day" or "visitor". */
  take(visitor) {
    const day = this.#now();
    if (day.visits >= this.perDay) return "day";
    const keys = this.#keys(visitor);
    if (keys.some(([key, most]) => (day.visitors[key] ?? 0) >= most)) return "visitor";
    this.#add(keys, 1);
    return null;
  }

  /** For a visit that ended before it began, because the computer could not be made. */
  giveBack(visitor) {
    this.#add(this.#keys(visitor), -1);
  }

  #now() {
    const date = this.#today();
    if (this.#day?.date !== date) this.#day = { date, salt: randomBytes(16).toString("hex"), visits: 0, visitors: {} };
    return this.#day;
  }

  #keys({ address, browser }) {
    const code = (text) => createHash("sha256").update(this.#now().salt + text).digest("base64url").slice(0, 12);
    const keys = [[code(`address ${address}`), this.perAddress]];
    if (browser) keys.push([code(`browser ${browser}`), this.perBrowser]);
    return keys;
  }

  #add(keys, n) {
    const day = this.#now();
    day.visits = Math.max(0, day.visits + n);
    for (const [key] of keys) day.visitors[key] = Math.max(0, (day.visitors[key] ?? 0) + n);
    mkdirSync(dirname(this.#file), { recursive: true });
    writeFileSync(`${this.#file}.new`, JSON.stringify(day));
    renameSync(`${this.#file}.new`, this.#file);
  }
}
