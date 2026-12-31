// The friends and their visitors.
//
// Every visitor gets a new friend, who lives on a computer of his own (friend/). This server is only the door:
// it brings him what you say, asks Google's AI about it for him, and brings back what he says.
// Between two steps it remembers only which computer it is. When the visit is over, that computer is really deleted.

import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { view } from "../friend/main.js";
import { Visit, clean } from "../friend/visit.js";
import { asksHim, isSerious, mayAskHim, nameIn, notSent, person, personIn } from "./person.js";
import { whoIn } from "../shared/hello.js";
import { newName } from "./sprites.js";

const MINUTE = 60_000;
const AWAY_MS = 1.5 * MINUTE; // the page was closed. A reload comes back well before this
const LONGEST_VISIT_MS = 45 * MINUTE; // at some point even the slowest visitor has to leave the place to others
const REMEMBERED_MS = 5 * MINUTE; // after the end, so that the page can still ask if his computer is really gone
const GIVE_UP_DELETING_MS = 20_000;
const CLOSED_MS = 10 * MINUTE; // after this, the next visitor may try again
const MOST_STEPS = 40; // far more than any visit needs

/** Something the visitor asked for that can't happen now. The page has a sentence for each reason. */
export class Refusal extends Error {
  constructor(reason) {
    super(reason);
    this.reason = reason;
  }
}

export class Visits {
  #seats = new Map();
  /** Names of friends' computers that may exist. A name leaves only after the API has answered 404. */
  #computers = new Set();
  #closedAt = -Infinity;

  /** thoughtMs: nobody waits longer than this for a question. */
  constructor({ sprites, friends, mind, care, limits, awake, places, quietMinutes, thoughtMs = 6_000, now = Date.now, pollMs = 250, random = Math.random }) {
    Object.assign(this, { sprites, friends, mind, care, limits, awake, places, thoughtMs, now, pollMs, random });
    this.quietMs = quietMinutes * MINUTE;
  }

  /** Is there a place for somebody new? */
  get status() {
    const free = Math.max(0, this.places - this.#computers.size);
    if (this.now() - this.#closedAt < CLOSED_MS) return { open: false, free, reason: "closed" };
    if (this.limits.leftToday === 0) return { open: false, free, reason: "day" };
    return free ? { open: true, free } : { open: false, free, reason: "busy" };
  }

  // ---- one visit, from the first words to his letter ----

  /**
   * The first words. His first answer comes from here, because his computer needs some seconds to start.
   * From then on he lives there.
   * @param {object} visitor  their address and browser, for the daily limits only
   * @param {object} first
   * @param {string} first.text
   * @param {string} [first.letter]  from the last friend. It is all that he gets, and it says who to ask about
   * @param {boolean} [first.ai]  false where Google's free AI is not allowed: then he has only his own lines
   */
  async start(visitor, { text, letter, ai = true }) {
    const words = clean(text);
    if (!words) throw new Refusal("empty");
    if (this.now() - this.#closedAt < CLOSED_MS) throw new Refusal("closed");
    if (this.#computers.size >= this.places) throw new Refusal("busy");
    const refused = this.limits.take(visitor);
    if (refused) throw new Refusal(refused);

    const seat = { id: randomUUID(), computer: newName(), ai, steps: 0, began: this.now(), touched: this.now(), awaySince: null, busy: true, home: null, thinking: null, lost: false, deleted: null };
    // Both are there before he has answered. Otherwise a sweep in this second would give his place away.
    this.#computers.add(seat.computer);
    this.#seats.set(seat.id, seat);
    try {
      return await this.#begin(seat, visitor, { words, letter });
    } finally {
      Object.assign(seat, { busy: false, touched: this.now() });
      if (!seat.home) this.#forget(seat); // danger, or something broke: his computer was never made
    }
  }

  async #begin(seat, visitor, { words, letter }) {
    const { ai } = seat;
    const visit = new Visit();
    if (letter) visit.arrivesWith(letter, person(whoIn(letter)));
    visit.hears(words);
    const { talk } = visit;

    const until = this.now() + this.thoughtMs;
    // Somebody who comes back tells him how it went, or begins with something new.
    let { danger, went = "new" } = visit.who ? await this.#hearsBack(words, talk, { ai, until }) : {};
    if (went === "new" && !danger) {
      const found = await this.#read(words, talk, { ai, until });
      danger = found.danger;
      if (!danger) {
        visit.learn(found.about);
        visit.answer({ wantsHimTo: found.wantsHimTo }, this.random);
      }
    } else if (!danger) visit.hearsHowItWent(went);
    if (danger) return { care: danger };

    this.awake.hold();
    seat.home = this.#moveIn(seat, visitor, visit);
    seat.home.catch(() => {}); // the next step finds out
    if (ai && visit.wantsAnother) this.#thinks(seat, talk);
    return { id: seat.id, went: visit.before ? went : undefined, ...view(visit) };
  }

  /** Everything he and they have said, for a page that was loaded again. It comes from his computer. */
  look(id) {
    return this.#step(id, async (seat) => {
      const { lines: talk, ...more } = await this.#does(seat, "look");
      return { talk, ...more };
    });
  }

  /** The visitor's answer, or what they can't tell the person. */
  async tell(id, text) {
    const words = clean(text);
    if (!words) throw new Refusal("empty");
    return this.#step(id, async (seat, until) => {
      const { thinking } = seat; // as it is before he looks at his notes, or questions that arrive in that moment are lost
      const { talk, needs, questions } = await this.#does(seat, "hear", { text: words });
      const [{ danger, ...found }, thought] = await Promise.all([
        this.#read(words, talk, { ai: seat.ai, until, needsName: needs.name }),
        needs.question && seat.ai ? this.#choose(talk, thinking ?? questions, until) : {},
      ]);
      if (danger) return this.#stop(seat, danger);
      const { talk: now, room, ...answer } = await this.#does(seat, "answer", { ...found, thought });
      if (room && seat.ai && !thinking) this.#thinks(seat, now); // the first question about something new
      return answer;
    });
  }

  /** "I'll write it now." */
  write(id) {
    return this.#step(id, (seat) => this.#does(seat, "turn"));
  }

  /** "Write it for me." He never does. */
  refuse(id, who) {
    return this.#step(id, (seat) => this.#does(seat, "refuse", { who: person(who) }));
  }

  /** "I can't tell him." Nobody asks why. */
  cant(id, who) {
    return this.#step(id, (seat) => this.#does(seat, "listen", { who: person(who) }));
  }

  /**
   * The message is written, or they have told him instead. He writes his letter, and his computer is deleted.
   * The message is only read for danger. It is not kept, and he never gets it.
   */
  finish(id, { message, who }) {
    return this.#step(id, async (seat, until) => {
      const { phase } = await this.#does(seat, "look");
      if (phase === "write") {
        const words = clean(message);
        if (!words) throw new Refusal("empty");
        const found = await this.care.check(words, { talk: `THEIR MESSAGE TO THIS PERSON:\n${words}`, ai: seat.ai, timeoutMs: this.#timeUntil(until) });
        if (found === "self" || found === "unsafe") return this.#stop(seat, found);
        if (found === "cruel") return this.#does(seat, "keep");
      }
      const end = await this.#does(seat, "leave", { who: person(who) });
      seat.deleted = this.#clear(seat.computer);
      return { letter: end.letter, phase: "done", who: end.who };
    });
  }

  /** Is his computer really gone? Answers when Fly's API says 404. */
  async proof(id) {
    const seat = this.#seats.get(id);
    if (!seat?.deleted) throw new Refusal("not-now");
    return { proof: await seat.deleted };
  }

  /**
   * For anybody who wants to see it for themselves: what is on his computer, read from there right now.
   * After the end the same question goes to Fly.io, and the answer is that there is no such computer.
   */
  async computer(id) {
    const seat = this.#seats.get(id);
    if (!seat) throw new Refusal("cleared");
    const { computer: name } = seat;
    if (!seat.deleted) return this.#step(id, async () => ({ name, there: true, ...(await this.#does(seat, "show")) }));
    await seat.deleted;
    return { name, there: await this.sprites.exists(name), where: this.sprites.where };
  }

  /** They want to stop here. His notes go at once. */
  leave(id) {
    const seat = this.#seats.get(id);
    if (seat && !seat.deleted && !seat.lost) this.#leave(seat);
  }

  /** The page was closed. If nobody comes back soon, he goes. */
  away(id) {
    const seat = this.#seats.get(id);
    if (seat) seat.awaySince = this.now();
  }

  // ---- keeping the places free ----

  /** Every friend's computer that this server does not know was left behind by a restart. */
  async clearOrphans() {
    for (const name of await this.sprites.list()) if (!this.#computers.has(name)) this.#clear(name);
  }

  async sweep() {
    for (const seat of [...this.#seats.values()]) {
      const quiet = this.now() - seat.touched;
      if (seat.deleted || seat.lost) {
        if (quiet > REMEMBERED_MS) this.#seats.delete(seat.id);
        continue;
      }
      const away = seat.awaySince === null ? 0 : this.now() - seat.awaySince;
      if (!seat.busy && (quiet > this.quietMs || away > AWAY_MS || this.now() - seat.began > LONGEST_VISIT_MS)) this.#leave(seat);
    }
    const inUse = new Set([...this.#seats.values()].filter((seat) => !seat.deleted && !seat.lost).map((seat) => seat.computer));
    await Promise.all([...this.#computers].filter((name) => !inUse.has(name)).map((name) => this.#clear(name)));
    if (this.#computers.size === 0) this.awake.release();
  }

  // ---- inside ----

  /** An AI reads what they typed. First of all: is somebody in danger? At the same time: who is it for, and is it serious? */
  async #read(words, talk, { ai, until, needsName = false }) {
    const timeoutMs = this.#timeUntil(until);
    const [found, about] = await Promise.all([
      this.care.check(words, { talk, ai, timeoutMs }),
      ai ? this.mind.about(talk, { timeoutMs }).catch((error) => console.error("about:", error.message)) : null,
    ]);
    if (found === "self" || found === "unsafe") return { danger: found };
    const { asksHim: asks = false, ...more } = about ?? {};
    // Without an AI nobody can be sure what a text is about, so he makes no jokes.
    return { about: about ? more : { who: needsName ? nameIn(words) : personIn(words), serious: isSerious(words), unsure: true }, wantsHimTo: (asks && mayAskHim(words)) || asksHim(words) };
  }

  /** An AI has at least a second and a half, also if his computer was slow. */
  #timeUntil(until) {
    return Math.max(1_500, until - this.now());
  }

  /** Somebody has come back. How did it go? If nobody knows, he thanks them, except for a question. */
  async #hearsBack(words, talk, { ai, until }) {
    const timeoutMs = this.#timeUntil(until);
    const [found, went] = await Promise.all([
      this.care.check(words, { talk, ai, timeoutMs }),
      ai ? this.mind.went(talk, { timeoutMs }).catch((error) => console.error("went:", error.message)) : null,
    ]);
    if (found === "self" || found === "unsafe") return { danger: found };
    if (went === "unclear") return { went: /\?\W*$|^\W*(?:why|who|what|how|where|are you|do you)\b/iu.test(words) ? went : "heard" };
    return { went: went ?? (notSent(words) ? "unsent" : "heard") };
  }

  #thinks(seat, talk) {
    seat.thinking = this.#prepare(seat, talk);
    seat.thinking.catch(() => {}); // the next step finds out
  }

  /** While they answer his first question, an AI looks for a good second one. It waits on his computer. */
  async #prepare(seat, talk) {
    const [questions, home] = await Promise.all([this.mind.questions(talk), seat.home]);
    await this.friends.does(home, "prepare", { questions });
    seat.thinking = null; // from now on only he has them
    return questions;
  }

  /** The best second question, out of some that are ready or on their way. Never waits long: if he can't think, he says so. */
  #choose(talk, questions, until) {
    const choosing = (async () => ({ question: await this.mind.choose(talk, await questions, { timeoutMs: this.#timeUntil(until) }) }))();
    choosing.catch((error) => console.error("choose:", error.message));
    return Promise.race([choosing, sleep(Math.max(0, until - this.now())).then(() => ({ thinks: false }))]).catch(() => ({ thinks: false }));
  }

  /** Makes his computer and moves him in, with the notes of his first minute. */
  async #moveIn(seat, visitor, visit) {
    try {
      await this.sprites.create(seat.computer);
      if (!this.#seats.has(seat.id)) return void this.#clear(seat.computer); // they left while it was starting
      return await this.friends.moveIn(seat.computer, visit);
    } catch (error) {
      console.error("start:", error.message);
      this.limits.giveBack(visitor);
      // Fly refuses when the free credit is over or the token has ended.
      if ([401, 402, 403].includes(error.status)) this.#closedAt = this.now();
      return this.#lose(seat);
    }
  }

  /** One step of a visit. Two at the same time would mix up his notes, so the second one is refused. */
  async #step(id, action) {
    const seat = this.#seats.get(id);
    if (!seat || seat.deleted) throw new Refusal("cleared");
    if (seat.lost) throw new Refusal("trouble");
    if (seat.busy) throw new Refusal("one-moment");
    if (++seat.steps > MOST_STEPS) throw new Refusal("not-now");
    Object.assign(seat, { busy: true, awaySince: null });
    this.awake.hold();
    try {
      return await action(seat, this.now() + this.thoughtMs);
    } finally {
      Object.assign(seat, { busy: false, touched: this.now() });
    }
  }

  /** He does something on his own computer. */
  async #does(seat, step, data) {
    const home = await seat.home;
    const answer = await this.friends.does(home, step, { ...data, dice: this.random() }).catch((error) => {
      console.error("friend:", error.message);
      return this.#lose(seat);
    });
    if (answer.no) throw new Refusal(answer.no);
    return answer;
  }

  /** His computer doesn't answer, or was never made. He is gone, and the page goes on without him. */
  #lose(seat) {
    seat.lost = true;
    if (this.#computers.has(seat.computer)) this.#clear(seat.computer);
    throw new Refusal("trouble");
  }

  /** Somebody may be in danger. The visit is over at once, and his notes go with his computer. */
  #stop(seat, danger) {
    this.#leave(seat);
    return { care: danger };
  }

  #leave(seat) {
    this.#seats.delete(seat.id);
    if (this.#computers.has(seat.computer)) this.#clear(seat.computer);
  }

  #forget(seat) {
    this.#seats.delete(seat.id);
    this.#computers.delete(seat.computer);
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
        return { where: this.sprites.where, answer: 404, seconds: Math.round((this.now() - start) / 100) / 10, at: new Date(this.now()).toISOString() };
      }
      await sleep(this.pollMs);
    }
    return null;
  }
}
