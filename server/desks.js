// The two desks. Seats a visitor, gives them a friend with a computer of his own,
// and makes sure that every one of those computers is really deleted in the end.

import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { FOLDER, NEXT_COMMAND, setupCommand, tidy } from "./desk.js";
import { problemWith } from "./envelopes.js";
import { readLine } from "./gate.js";
import { Play } from "./play.js";
import { newName } from "./sprites.js";

const MINUTE = 60_000;
const AWAY_MS = 1.5 * MINUTE; // the page was closed. A reload comes back well before this
const LONGEST_PLAY_MS = 45 * MINUTE; // even someone who never rests has to leave the desk to others at some point
const REMEMBERED_MS = 30 * MINUTE; // after the ending, so there is time to write an envelope
const GIVE_UP_DELETING_MS = 20_000;
const CLOSED_MS = 10 * MINUTE; // after this, the next visitor may try again
const THINKING_MS = 6_000; // someone who knows the last step often asks him once more. A letter begun before that would be wasted

/** Something the visitor asked for that can't happen now. The page has a sentence for each reason. */
export class Refusal extends Error {
  constructor(reason) {
    super(reason);
    this.reason = reason;
  }
}

export class Desks {
  #seats = new Map();
  /** Names of friends' computers that may exist. A name leaves only after the API has answered 404. */
  #computers = new Set();
  #closedAt = -Infinity;

  constructor({ sprites, hints, letters, care, limits, envelopes, awake, desks, quietMinutes, now = Date.now, pollMs = 250 }) {
    Object.assign(this, { sprites, hints, letters, care, limits, envelopes, awake, desks, now, pollMs });
    this.quietMs = quietMinutes * MINUTE;
  }

  /** What the first page needs to know. */
  get status() {
    const free = Math.max(0, this.desks - this.#computers.size);
    if (this.now() - this.#closedAt < CLOSED_MS) return { open: false, free, reason: "closed" };
    if (this.limits.leftToday === 0) return { open: false, free, reason: "day" };
    return free ? { open: true, free } : { open: false, free, reason: "busy" };
  }

  // ---- one play, from Start to the envelope ----

  async start(visitor) {
    if (this.#computers.size >= this.desks) throw new Refusal("busy");
    const refused = this.limits.take(visitor);
    if (refused) throw new Refusal(refused);

    const seat = { id: randomUUID(), computer: newName(), play: new Play(), began: this.now(), touched: this.now(), awaySince: null, busy: true, typed: "", screen: "", checking: false, draft: this.letters.draft(), soon: null, letter: null, leftEnvelope: false };
    this.#computers.add(seat.computer);
    this.#seats.set(seat.id, seat);
    this.awake.hold();
    try {
      await this.sprites.create(seat.computer);
      await this.#setUp(seat);
    } catch (error) {
      console.error("start:", error.message);
      this.limits.giveBack(visitor);
      this.#seats.delete(seat.id);
      this.#clear(seat.computer);
      // Fly refuses when the free credit is over or the token has ended. Then the page only shows the replay.
      const closed = [401, 402, 403].includes(error.status);
      if (closed) this.#closedAt = this.now();
      throw new Refusal(closed ? "closed" : "trouble");
    }
    seat.busy = false;
    seat.play.phase = "playing";
    return { id: seat.id, ...seat.play.view };
  }

  look(id) {
    return this.#seat(id).play.view;
  }

  /** "I'm here": the ten quiet minutes start again. */
  stay(id) {
    this.#seat(id, ["playing", "opened", "leaving", "gone"]);
  }

  /** Runs one line on the friend's computer, if the gate lets it through. */
  async run(id, line) {
    return this.#oneAtATime(id, ["playing"], async (seat) => {
      if (await this.care.neededForLine(line)) return this.#stop(seat);
      const { argv, refused } = readLine(line, seat.play.files);
      seat.typed = String(line).slice(0, 100);
      if (refused) {
        seat.play.tried(seat.typed);
        seat.screen = "The computer does not know that command.";
        return { refused, ...seat.play.view };
      }
      const { exit, output } = await this.#runOrRepair(seat, argv);
      seat.screen = tidy(output).slice(0, 300);
      if (exit === 0) {
        clearTimeout(seat.soon);
        if (seat.play.ran(argv)) {
          seat.letter = this.#finishLetter(seat);
          seat.letter.catch((error) => console.error("letter:", error.message)); // the page may be closed by now
        } else seat.soon = setTimeout(() => this.#beginLetter(seat), THINKING_MS);
      }
      return { output: tidy(output), ...seat.play.view };
    });
  }

  /** His letter, once the parcel is open. This can take a while, but never much longer than letters.longestWaitMs. */
  async letter(id) {
    const seat = this.#seat(id, ["opened", "leaving", "gone"]);
    if (await seat.letter) return this.#stop(seat);
    return seat.play.view;
  }

  /** Asks him for help. He says a hint, or only points if he has to save his last words. */
  async ask(id) {
    return this.#oneAtATime(id, ["playing"], async (seat) => {
      const { play, typed, screen } = seat;
      clearTimeout(seat.soon);
      if (!play.longestHint) return { points: NEXT_COMMAND[play.step], ...play.view };
      const hint = await this.hints.write({ step: play.step, longest: play.longestHint, typed, screen, said: play.asks });
      const said = play.hear(hint.text);
      this.#beginLetter(seat);
      return { said, ...play.view };
    });
  }

  /** The visitor's answer to his question, or an empty one to skip it. */
  async reply(id, text) {
    const seat = this.#seat(id, ["playing"]);
    seat.play.reply(text);
    if (seat.play.answer) {
      seat.checking = this.care.neededForText(seat.play.answer);
      if (await seat.checking) return this.#stop(seat);
    }
    this.#beginLetter(seat);
    return seat.play.view;
  }

  /** Deletes his computer. Resolves only when the API says that it does not exist any more. */
  async goodbye(id) {
    return this.#oneAtATime(id, ["opened", "leaving"], async (seat) => {
      if (!seat.play.letter) throw new Refusal("one-moment");
      seat.play.phase = "leaving";
      seat.play.forget();
      const proof = await this.#delete(seat.computer).catch((error) => console.error("goodbye:", error.message));
      if (!proof) throw new Refusal("still-here");
      seat.play.phase = "gone";
      return { proof, ...seat.play.view };
    });
  }

  envelope(id) {
    this.#seat(id, ["gone"]);
    return this.envelopes.pick();
  }

  async leaveEnvelope(id, text) {
    return this.#oneAtATime(id, ["gone"], async (seat) => {
      if (seat.leftEnvelope) throw new Refusal("one-envelope");
      const problem = problemWith(String(text ?? ""));
      if (problem) throw new Refusal(problem);
      if (await this.care.neededForText(text)) return this.#stop(seat);
      if (!this.envelopes.leave(text)) throw new Refusal("full");
      seat.leftEnvelope = true;
      return { kept: true };
    });
  }

  /** The page was closed. If nobody comes back soon, the desk is freed. */
  away(id) {
    const seat = this.#seats.get(id);
    if (seat) seat.awaySince = this.now();
  }

  // ---- keeping the desks free ----

  /** Every friend's computer that this server does not know was left behind by a restart. */
  async clearOrphans() {
    for (const name of await this.sprites.list()) if (!this.#computers.has(name)) this.#clear(name);
  }

  async sweep() {
    for (const seat of [...this.#seats.values()]) {
      const quiet = this.now() - seat.touched;
      const away = seat.awaySince === null ? 0 : this.now() - seat.awaySince;
      const over = quiet > this.quietMs || away > AWAY_MS || this.now() - seat.began > LONGEST_PLAY_MS;
      if (seat.play.phase === "gone" ? quiet > REMEMBERED_MS : over && !seat.busy) this.#leave(seat);
    }
    await Promise.all([...this.#computers].filter((name) => !this.#inUse(name)).map((name) => this.#clear(name)));
    if (this.#computers.size === 0) this.awake.release();
  }

  // ---- inside ----

  #seat(id, phases) {
    const seat = this.#seats.get(id);
    if (!seat) throw new Refusal("cleared");
    seat.awaySince = null;
    if (phases) {
      seat.touched = this.now();
      this.awake.hold();
      if (!phases.includes(seat.play.phase)) throw new Refusal("not-now");
    }
    return seat;
  }

  async #oneAtATime(id, phases, action) {
    const seat = this.#seat(id, phases);
    if (seat.busy) throw new Refusal("one-moment");
    seat.busy = true;
    try {
      return await action(seat);
    } finally {
      seat.busy = false;
      seat.touched = this.now();
    }
  }

  /** As soon as they have answered or skipped his question. For everybody else, once they know how to open the parcel. */
  #beginLetter({ play, draft }) {
    const heard = play.question === "answered" || play.question === "skipped";
    if (play.phase === "playing" && (heard || play.step === "open")) draft.begin(play.forTheLetter);
  }

  /** Resolves to true if the game has to stop instead, because of what they answered. */
  async #finishLetter(seat) {
    const letter = seat.draft.finish(seat.play.forTheLetter);
    if (await seat.checking) return true;
    const { text, by } = await letter;
    seat.play.writes(text);
    console.log("letter:", by); // who wrote it, never what it says
    return false;
  }

  #setUp(seat) {
    return this.sprites.run(seat.computer, setupCommand(), { timeoutMs: 20_000 }).then(({ exit, output }) => {
      if (exit !== 0) throw new Error(`the desk could not be set: ${output.slice(0, 200)}`);
    });
  }

  /** A temporary disk can start over while the computer sleeps. Then the desk is set again, and the command too. */
  async #runOrRepair(seat, argv) {
    try {
      return await this.sprites.run(seat.computer, argv, { folder: FOLDER });
    } catch {
      try {
        await this.#setUp(seat);
        return await this.sprites.run(seat.computer, argv, { folder: FOLDER });
      } catch (error) {
        console.error("run:", error.message);
        throw new Refusal("no-answer");
      }
    }
  }

  /** Someone may be in danger. The game is over at once, and what they wrote is forgotten. */
  #stop(seat) {
    seat.play.phase = "stopped";
    this.#leave(seat);
    return { care: true };
  }

  #leave(seat) {
    clearTimeout(seat.soon);
    seat.draft.drop();
    seat.play.forget();
    this.#seats.delete(seat.id);
    if (this.#computers.has(seat.computer)) this.#clear(seat.computer);
  }

  #inUse(name) {
    return [...this.#seats.values()].some((seat) => seat.computer === name);
  }

  /** Deletes without anyone waiting for it. If it fails, the next sweep tries again. */
  #clear(name) {
    this.#computers.add(name);
    return this.#delete(name).catch((error) => console.error("delete:", error.message));
  }

  async #delete(name) {
    const start = this.now();
    await this.sprites.remove(name);
    while (this.now() - start < GIVE_UP_DELETING_MS) {
      if (!(await this.sprites.exists(name))) {
        this.#computers.delete(name);
        return { name, answer: 404, seconds: Math.round((this.now() - start) / 100) / 10, at: new Date(this.now()).toISOString() };
      }
      await sleep(this.pollMs);
    }
    return null;
  }
}
