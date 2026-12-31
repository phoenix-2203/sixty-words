// The friends and their visitors.
//
// Every visitor gets a new friend with a computer of his own. What they tell him is kept in one file on that
// computer, and nowhere else: between two steps this server remembers only which computer it is.
// When the visit is over, that computer is really deleted, and what they told him is gone.

import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { asksHim, isSerious, nameIn, person, personIn } from "./person.js";
import { newName } from "./sprites.js";
import { Visit, clean } from "./visit.js";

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
  constructor({ sprites, notes, mind, care, limits, awake, places, quietMinutes, thoughtMs = 6_000, now = Date.now, pollMs = 250, random = Math.random }) {
    Object.assign(this, { sprites, notes, mind, care, limits, awake, places, thoughtMs, now, pollMs, random });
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
   * The first words. He answers as soon as he has read them. His computer starts at the same time.
   * @param {object} visitor  their address and browser, for the daily limits only
   * @param {object} first
   * @param {string} first.text
   * @param {{who: string, word: string, letter: string}} [first.next]  the last friend's letter, and who it is about
   * @param {boolean} [first.ai]  false where Google's free AI is not allowed: then he has only his own lines
   */
  async start(visitor, { text, next, ai = true }) {
    const words = clean(text);
    if (!words) throw new Refusal("empty");
    if (this.now() - this.#closedAt < CLOSED_MS) throw new Refusal("closed");
    if (this.#computers.size >= this.places) throw new Refusal("busy");
    const refused = this.limits.take(visitor);
    if (refused) throw new Refusal(refused);

    const seat = { id: randomUUID(), computer: newName(), ai, steps: 0, began: this.now(), touched: this.now(), awaySince: null, busy: false, ready: null, questions: null, lost: false, deleted: null };
    this.#computers.add(seat.computer); // keeps the place, even before the computer is there
    const visit = new Visit();
    if (next) visit.arrivesWith(next.letter, person(next.who, next.word));

    const { danger, wantsHimTo } = await this.#hear(visit, words, ai, this.now() + this.thoughtMs);
    if (danger) {
      this.#computers.delete(seat.computer); // it was never made
      return { care: danger };
    }
    const talk = visit.talk;
    visit.answer({ wantsHimTo }, this.random);

    this.#seats.set(seat.id, seat);
    this.awake.hold();
    seat.ready = this.#setUp(seat, visitor, visit);
    if (ai && visit.wantsAnother) seat.questions = this.#prepare(seat, talk);
    for (const work of [seat.ready, seat.questions]) work?.catch(() => {}); // the next step finds out
    return { id: seat.id, ...view(visit) };
  }

  /** Everything he and they have said, for a page that was loaded again. It comes from his computer. */
  look(id) {
    return this.#step(id, null, (visit) => ({ talk: visit.lines, ...where(visit) }));
  }

  /** The visitor's answer, or what they can't tell the person. */
  tell(id, text) {
    return this.#step(id, ["talk", "listen"], async (visit, seat, until) => {
      const words = clean(text);
      if (!words) throw new Refusal("empty");
      const listens = visit.phase === "listen";
      const before = visit.who?.label;
      const wants = !listens && visit.wantsAnother;
      const [{ danger, wantsHimTo }, thought] = await Promise.all([this.#hear(visit, words, seat.ai, until), wants ? this.#choose(seat, visit, until) : {}]);
      if (danger) return this.#stop(seat, danger);
      if (listens) visit.thanks(this.random);
      else visit.answer({ wantsHimTo, ...(visit.who?.label === before ? thought : {}) }, this.random); // a question about somebody else doesn't fit any more
    });
  }

  /** "I'll write it now." */
  write(id) {
    return this.#step(id, ["talk"], (visit) => void visit.turn(this.random));
  }

  /** "Write it for me." He never does. */
  refuse(id, who) {
    return this.#step(id, ["write"], (visit) => {
      rename(visit, who);
      visit.refuse(this.random);
    });
  }

  /** "I can't tell him." Nobody asks why. */
  cant(id, who) {
    return this.#step(id, ["talk", "write"], (visit) => {
      rename(visit, who);
      visit.listen();
    });
  }

  /**
   * The message is written, or they have told him instead. He writes his letter, and his computer is deleted.
   * The message itself is only read for danger. It is not kept, and he never sees it.
   */
  finish(id, { message, who }) {
    return this.#step(id, ["write", "listen"], async (visit, seat, until) => {
      rename(visit, who);
      const words = clean(message);
      if (visit.phase === "write") {
        if (!words) throw new Refusal("empty");
        const found = await this.care.check(words, { talk: `THEIR MESSAGE TO THIS PERSON:\n${words}`, ai: seat.ai, timeoutMs: this.#timeUntil(until) });
        if (found === "self" || found === "unsafe") return this.#stop(seat, found);
        if (found === "cruel") {
          visit.keepsItHere();
          return void 0;
        }
      }
      const letter = visit.letter(this.random);
      seat.deleted = this.#clear(seat.computer);
      return { letter, phase: "done", who: visit.who, hisWords: visit.hasHisWords(words) };
    });
  }

  /** Is his computer really gone? Answers when Fly's API says 404. */
  async proof(id) {
    const seat = this.#seats.get(id);
    if (!seat?.deleted) throw new Refusal("not-now");
    return { proof: await seat.deleted };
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

  /** Reads what they typed. First of all: is somebody in danger? At the same time: who is it for, and is it serious? */
  async #hear(visit, words, ai, until) {
    const asked = visit.askedForAName;
    visit.hears(words);
    const timeoutMs = this.#timeUntil(until);
    const [found, about] = await Promise.all([
      this.care.check(words, { talk: visit.talk, ai, timeoutMs }),
      ai ? this.mind.about(visit.talk, { timeoutMs }).catch((error) => console.error("about:", error.message)) : null,
    ]);
    if (found === "self" || found === "unsafe") return { danger: found };
    // Without an AI nobody can be sure what a text is about, so he makes no jokes.
    visit.learn(about ?? { who: asked && !visit.who ? nameIn(words) : personIn(words), serious: isSerious(words), unsure: true });
    return { wantsHimTo: about?.asksHim || asksHim(words) };
  }

  /** An AI has at least a second and a half, also if his computer was slow. */
  #timeUntil(until) {
    return Math.max(1_500, until - this.now());
  }

  /** While they answer his first question, an AI looks for a good second one. It waits on his computer. */
  async #prepare(seat, talk) {
    const [questions] = await Promise.all([this.mind.questions(talk), seat.ready]);
    await this.notes.write(seat.computer, "questions", questions);
  }

  /** The best second question. Never waits long: if he can't think, he says so. */
  async #choose(seat, visit, until) {
    if (!seat.ai) return {};
    const choosing = (async () => {
      await seat.questions;
      return { question: await this.mind.choose(visit.talk, (await this.notes.read(seat.computer, "questions")) ?? [], { timeoutMs: this.#timeUntil(until) }) };
    })();
    choosing.catch((error) => console.error("choose:", error.message));
    return Promise.race([choosing, sleep(Math.max(0, until - this.now())).then(() => ({ thinks: false }))]).catch(() => ({ thinks: false }));
  }

  /** Makes his computer and writes the first page of his notes. */
  async #setUp(seat, visitor, visit) {
    try {
      await this.sprites.create(seat.computer);
      await this.notes.write(seat.computer, "visit", visit);
    } catch (error) {
      console.error("start:", error.message);
      this.limits.giveBack(visitor);
      // Fly refuses when the free credit is over or the token has ended.
      if ([401, 402, 403].includes(error.status)) this.#closedAt = this.now();
      this.#lose(seat);
    }
  }

  /** One step: his notes are read from his computer, changed, and written back. Then this server forgets them. */
  async #step(id, phases, action) {
    const seat = this.#seats.get(id);
    if (!seat || seat.deleted) throw new Refusal("cleared");
    if (seat.lost) throw new Refusal("trouble");
    if (seat.busy) throw new Refusal("one-moment");
    if (++seat.steps > MOST_STEPS) throw new Refusal("not-now");
    Object.assign(seat, { busy: true, awaySince: null });
    this.awake.hold();
    try {
      const until = this.now() + this.thoughtMs;
      await seat.ready;
      const visit = Visit.from(await this.#read(seat));
      if (phases && !phases.includes(visit.phase)) throw new Refusal("not-now");
      const { length } = visit.lines;
      const { refused } = visit;
      const end = await action(visit, seat, until);
      if (end) return end;
      await this.notes.write(seat.computer, "visit", visit).catch((error) => this.#lost(seat, error));
      return view(visit, length, refused);
    } finally {
      Object.assign(seat, { busy: false, touched: this.now() });
    }
  }

  async #read(seat) {
    const notes = await this.notes.read(seat.computer, "visit").catch((error) => this.#lost(seat, error));
    return notes ?? this.#lost(seat, new Error("his notes are gone"));
  }

  #lost(seat, error) {
    console.error("notes:", error.message);
    this.#lose(seat);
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
        return { answer: 404, seconds: Math.round((this.now() - start) / 100) / 10, at: new Date(this.now()).toISOString() };
      }
      await sleep(this.pollMs);
    }
    return null;
  }
}

/** What the page needs after a step: his new lines, if one of them is a no, how many words he has left, and what comes next. */
const view = (visit, from = 0, refused = 0) => ({ lines: visit.lines.slice(from).filter(({ he }) => he).map(({ he }) => he), refused: visit.refused > refused, ...where(visit) });
const where = (visit) => ({ left: visit.left, phase: visit.phase, who: visit.who, easy: visit.asksTheEasyOne, unread: visit.unsure });

/** They corrected the name on the paper. */
function rename(visit, name) {
  if (typeof name !== "string" || !name.trim() || name === visit.who?.label) return;
  visit.who = person(name) ?? visit.who;
  visit.serious ||= isSerious(name);
}
