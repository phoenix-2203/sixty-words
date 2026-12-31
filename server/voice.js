// His voice, for visitors who tap "Hear him". It says only his own lines and his letter, never what a visitor has typed.
//
// Nearly everything that he can say was recorded once (voice/, bin/record.js). Only a sentence with a name in it is
// made on the spot, by Deepgram through a Sprites connector. The key stays with Fly. This code never sees it.

import { execFile } from "node:child_process";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { promisify } from "node:util";
import { sentences } from "../shared/sentences.js";
import { mask } from "./groq.js";

/** A warm, dry man. mip_opt_out: Deepgram doesn't train on the line, and keeps it only until it is spoken. */
const SPEAK = "/v1/speak?model=aura-2-draco-en&encoding=mp3&mip_opt_out=true";
const LONGEST = 600; // characters. His sixty words are far below that
const KEPT = 40; // sentences in memory, so that asking twice costs nothing

/** The connector's address, which only works from inside this Sprite. */
async function findDeepgram() {
  const { stdout } = await promisify(execFile)("sprite-env", ["connectors", "find", "deepgram"], { timeout: 10_000 });
  const address = JSON.parse(stdout).connector?.gateway_base_url;
  if (!address) throw new Error("The Deepgram connector is not available on this Sprite");
  return address.replace(/\/+$/u, "");
}

/** The lines and sentences that were recorded once: "Still you." and its sound. */
export function recordings(folder) {
  if (!existsSync(`${folder}/lines.json`)) return new Map();
  const names = JSON.parse(readFileSync(`${folder}/lines.json`, "utf8"));
  return new Map(Object.entries(names).map(([line, file]) => [line, readFileSync(`${folder}/${file}`)]));
}

export class Voice {
  #secret = randomBytes(32);
  #address;
  #made = new Map();
  #day = "";
  #today = 0;

  /** perDay: sentences that Deepgram may make in one day. After that only the recorded ones can be heard. */
  constructor({ recorded = new Map(), perDay = 300, find = findDeepgram, fetch = globalThis.fetch, now = Date.now } = {}) {
    Object.assign(this, { recorded, perDay, find, fetch, now });
  }

  /**
   * The server doesn't remember what he has said. So every line gets a ticket, and the page brings both back
   * if it wants to hear the line. Nobody can let him say anything else.
   * @returns {string} in how many sounds the line comes, and the proof: "2.yNx…"
   */
  ticket(line) {
    const sounds = this.recorded.has(line) ? 1 : sentences(line).length;
    return `${sounds}.${createHmac("sha256", this.#secret).update(line).digest("base64url").slice(0, 22)}`;
  }

  /**
   * @param {number} part  which sentence of the line, from 0
   * @returns {Promise<Buffer | null>} an MP3. Null if this is not his line, or if there is no voice for it now
   */
  async say(line, ticket, part = 0) {
    const [real, given] = [this.ticket(line), ticket].map((text) => Buffer.from(String(text)));
    if (line.length > LONGEST || real.length !== given.length || !timingSafeEqual(real, given)) return null;
    const words = this.recorded.has(line) ? line : sentences(line)[part];
    return words ? this.recorded.get(words) ?? this.#made.get(words) ?? this.make(words) : null;
  }

  /** Lets Deepgram speak these words. */
  async make(words) {
    const day = new Date(this.now()).toISOString().slice(0, 10);
    if (day !== this.#day) [this.#day, this.#today] = [day, 0];
    if (this.#today >= this.perDay) return null;
    this.#today++;
    try {
      this.#address ??= await this.find();
      const answer = await this.fetch(this.#address + SPEAK, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: mask(words) }),
        signal: AbortSignal.timeout(8_000),
      });
      if (!answer.ok) throw new Error(`Deepgram answered ${answer.status}`);
      const sound = Buffer.from(await answer.arrayBuffer());
      this.#made.set(words, sound);
      if (this.#made.size > KEPT) this.#made.delete(this.#made.keys().next().value);
      return sound;
    } catch (error) {
      console.error("voice:", error.message); // never the words themselves
      return null;
    }
  }
}
