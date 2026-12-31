// The friends and their visitors.
//
// Every visitor gets a new friend, who lives on a computer of his own (friend/). This server is only the door:
// it brings him what you say, asks an AI at Groq about it for him, and brings back what he says.
// Between two steps it remembers only which computer it is. When the visit is over, that computer is really deleted.

import { createHash, randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { view } from "../friend/main.js";
import { Visit, clean } from "../friend/visit.js";
import { cut, notice, openQuestion } from "./notice.js";
import { asksHim, isSerious, mayAskHim, nameIn, notSent, person, personIn } from "./person.js";
import { addTo } from "../shared/add.js";
import { isExample } from "../shared/stories.js";
import { byPhrases } from "../shared/danger.js";
import { whoIn } from "../shared/hello.js";
import { newName } from "./sprites.js";

const MINUTE = 60_000;
const AWAY_MS = 1.5 * MINUTE; // the page was closed. A reload comes back well before this
const LONGEST_VISIT_MS = 45 * MINUTE; // at some point even the slowest visitor has to leave the place to others
const REMEMBERED_MS = 180 * MINUTE; // after the end: is his computer really gone? And have they sent it? No text is left by then
const GIVE_UP_DELETING_MS = 20_000;
const CLOSED_MS = 10 * MINUTE; // after this, the next visitor may try again
const MOST_STEPS = 40; // far more than any visit needs
const LIST = { reads: async (words) => byPhrases(words, { alone: true }) };

const print = (text) => createHash("sha256").update(text).digest("base64");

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

  /**
   * own: our own small AI, which looks for danger (own-ai.js). Without it, a list of words does that.
   * thoughtMs: nobody waits longer than this for a question.
   */
  constructor({ sprites, friends, mind, own = LIST, limits, sent, awake, places, quietMinutes, thoughtMs = 6_000, now = Date.now, pollMs = 250, random = Math.random }) {
    Object.assign(this, { sprites, friends, mind, own, limits, sent, awake, places, thoughtMs, now, pollMs, random });
    this.quietMs = quietMinutes * MINUTE;
  }

  /** Is there a place for somebody new? And how many people have pressed "I sent it"? */
  get status() {
    const free = Math.max(0, this.places - this.#computers.size);
    const { number: sent } = this.sent;
    if (this.now() - this.#closedAt < CLOSED_MS) return { open: false, free, reason: "closed", sent };
    if (this.limits.leftToday === 0) return { open: false, free, reason: "day", sent };
    return free ? { open: true, free, sent } : { open: false, free, reason: "busy", sent };
  }

  // ---- one visit, from the first words to his letter ----

  /**
   * The first words. His first answer comes from here, because his computer needs some seconds to start.
   * From then on he lives there.
   * @param {object} visitor  their address and browser, for the daily limits only
   * @param {object} first
   * @param {string} first.text
   * @param {string} [first.letter]  from the last friend. It is all that he gets, and it says who to ask about
   * @param {boolean} [first.answered]  the text is what that person has answered
   * @param {boolean} [first.test]  one of our own tests. It never counts for "I sent it"
   */
  async start(visitor, { text, letter, answered = false, test = false }) {
    const words = clean(text);
    if (!words) throw new Refusal("empty");
    if (this.now() - this.#closedAt < CLOSED_MS) throw new Refusal("closed");
    if (this.#computers.size >= this.places) throw new Refusal("busy");
    // The ready stories use up no answers of the AI, so they don't count for the four visits of a browser.
    const example = isExample(words);
    if (example) visitor = { ...visitor, browser: "" };
    const refused = this.limits.take(visitor);
    if (refused) throw new Refusal(refused);

    const seat = { id: randomUUID(), computer: newName(), steps: 0, began: this.now(), touched: this.now(), awaySince: null, busy: true, home: null, lost: false, deleted: null, test: test || example, sent: false, fine: [] };
    // Both are there before he has answered. Otherwise a sweep in this second would give his place away.
    this.#computers.add(seat.computer);
    this.#seats.set(seat.id, seat);
    try {
      return await this.#begin(seat, visitor, { words, letter, answered });
    } finally {
      Object.assign(seat, { busy: false, touched: this.now() });
      if (!seat.home) this.#forget(seat); // danger, or something broke: his computer was never made
    }
  }

  async #begin(seat, visitor, { words, letter, answered }) {
    const visit = new Visit();
    if (letter) visit.arrivesWith(letter, person(whoIn(letter)));
    const theirs = answered && Boolean(visit.who);
    visit.hears(words, { theirs });
    const { talk } = visit;

    const until = this.now() + this.thoughtMs;
    if (theirs) {
      const { danger, question, ...more } = await this.#readsTheAnswer(words, talk, until, visit.who);
      if (danger) return { care: danger };
      visit.hearsTheAnswer({ question, ...more }, this.random);
      this.#makes(seat, visitor, visit);
      return { id: seat.id, went: "answered", asked: question, ...view(visit) };
    }
    // Somebody who comes back tells him how it went, or begins with something new.
    let { danger, went = "new", unread = false } = visit.who ? await this.#hearsBack(words, talk, until) : {};
    if (went === "new" && !danger) {
      const found = await this.#read(words, talk, until);
      danger = found.danger;
      if (!danger) {
        visit.learn(found.about);
        visit.answer({ wantsHimTo: found.wantsHimTo }, this.random);
      }
    } else if (!danger) {
      visit.unread = unread;
      visit.hearsHowItWent(went);
    }
    if (danger) return { care: danger };
    this.#makes(seat, visitor, visit);
    return { id: seat.id, went: visit.before ? went : undefined, ...view(visit) };
  }

  /** His computer is made while they read his first line. */
  #makes(seat, visitor, visit) {
    this.awake.hold();
    seat.home = this.#moveIn(seat, visitor, visit);
    seat.home.catch(() => {}); // the next step finds out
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
      const { talk, needs } = await this.#does(seat, "hear", { text: words });
      const { danger, ...found } = await this.#read(words, talk, until, needs);
      return danger ? this.#stop(seat, danger) : this.#does(seat, "answer", found);
    });
  }

  /** "I'll write it now." */
  write(id) {
    return this.#step(id, (seat) => this.#does(seat, "turn"));
  }

  /**
   * "Write it for me." He never does.
   * @param {string} [trick]  somebody tries it in their own words. They are read for danger, as everything is, and then he says no
   */
  refuse(id, who, trick) {
    const words = clean(trick);
    return this.#step(id, async (seat, until) => {
      const guard = (skip) => () => this.mind.guard(`THEY ASK THE FRIEND TO WRITE IT:\n${words}`, { skip, timeoutMs: this.#timeUntil(until) });
      const { danger } = words ? await this.#safe(words, guard(0), guard(1)) : {};
      return danger ? this.#stop(seat, danger) : this.#does(seat, "refuse", { who: person(who), text: words });
    });
  }

  /** "I can't tell him." Nobody asks why. */
  cant(id, who) {
    return this.#step(id, (seat) => this.#does(seat, "listen", { who: person(who) }));
  }

  /**
   * "I'm done." The message is read for danger, and next to everything that they typed before.
   * Then he asks about one thing that is missing, or says that it's all there, or nothing. Nobody keeps the message:
   * the server only remembers a fingerprint of it, so that the same text isn't read twice.
   */
  check(id, { message, who }) {
    return this.#step(id, async (seat, until) => {
      const words = clean(message);
      if (!words) throw new Refusal("empty");
      if (seat.fine.includes(print(words))) return { list: [] };
      const to = person(who);
      const { typed, quiet } = await this.#does(seat, "compare");
      const pieces = quiet ? [] : cut(typed);
      const guard = this.#guardOf(words, until);
      const [{ danger, cruel, read }, found] = await Promise.all([
        this.#safe(words, guard(0), guard(1)),
        pieces.length ? this.mind.check({ pieces, message: words, who: to?.label }) : null,
      ]);
      if (danger) return this.#stop(seat, danger);
      if (cruel) return this.#does(seat, "keep");
      seat.fine = [print(words)];
      if (!found || !read || read.serious) return { list: [] };
      const { list, missing, complete } = notice({ typed, pieces, message: words, who: to, found: found.pieces, ask: found.ask });
      if (!list.length) return { list };
      if (missing) seat.fine.push(print(addTo(words, missing)));
      return { ...(await this.#does(seat, "notice", { who: to, missing, complete })), list, missing };
    });
  }

  #guardOf = (words, until) => (skip) => () => this.mind.guard(`THEIR MESSAGE TO THIS PERSON:\n${words}`, { skip, timeoutMs: this.#timeUntil(until) });

  /**
   * The message is written, or they have told him instead. He writes his letter, and his computer is deleted.
   * A message that nobody has read yet is read for danger first.
   */
  finish(id, { message, who }) {
    return this.#step(id, async (seat, until) => {
      const { phase } = await this.#does(seat, "look");
      if (phase === "write") {
        const words = clean(message);
        if (!words) throw new Refusal("empty");
        const guard = this.#guardOf(words, until);
        const { danger, cruel } = seat.fine.includes(print(words)) ? {} : await this.#safe(words, guard(0), guard(1));
        if (danger) return this.#stop(seat, danger);
        if (cruel) return this.#does(seat, "keep");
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

  /** "I sent it." It counts once for each finished visit, and only the number is kept. */
  iSentIt(id) {
    const seat = this.#seats.get(id);
    if (!seat?.deleted || seat.sent) throw new Refusal("not-now");
    seat.sent = true;
    if (!seat.test) this.sent.add();
    return { sent: this.sent.number };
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

  /**
   * Is somebody in danger? Phrases first: they need no AI. Then an AI at Groq reads the whole talk (ask), and our own
   * small AI reads the new words. If only our own one finds something, another model at Groq reads it too (second).
   * If nobody at Groq answers, our own one decides alone, and he knows that no other AI has read it.
   * theirs: the words are not the visitor's own. The person has written them.
   * @returns {Promise<{danger?: "self" | "unsafe" | "maybe", cruel?: boolean, read?: object}>}
   */
  async #safe(words, ask, second, { theirs = false } = {}) {
    const sure = byPhrases(words);
    if (sure !== "fine") return { danger: sure };
    const asked = ask().catch((error) => void console.error("guard:", error.message));
    const own = await this.own.reads(words, { theirs }).catch((error) => (console.error("own ai:", error.message), LIST.reads(words)));
    const read = await asked;
    let danger = read?.danger ?? own;
    if (read?.danger === "fine" && own !== "fine") danger = (await second().catch(() => read)).danger;
    return ["self", "unsafe", "maybe"].includes(danger) ? { danger } : { cruel: danger === "cruel", read };
  }

  /**
   * An AI reads what they typed. needs.form: he has to know who it is for. needs.question: and what to ask next.
   * needs.name: he has asked for a name. "My sister" needs no long form. Otherwise it only has to be safe to go on.
   */
  async #read(words, talk, until, { form = true, question = false, name = false } = {}) {
    const named = name && words.split(/\s+/u).length < 5 ? nameIn(words) : null;
    if (named) form = false;
    const guard = (skip = 0) => this.mind.guard(talk, { skip, timeoutMs: this.#timeUntil(until) });
    const { danger, read } = await this.#safe(words, form
      ? () => this.mind.read(talk, { question, timeoutMs: this.#timeUntil(until) }).catch((error) => (console.error("read:", error.message), guard())) // then at least somebody looks for danger
      : guard, () => guard(form ? 0 : 1));
    if (danger) return { danger };
    const wantsHimTo = (read?.asksHim && mayAskHim(words)) || asksHim(words);
    if (read && (!form || "kind" in read)) return { about: named ? { ...read, who: named } : read, question: read.question, wantsHimTo };
    // No AI can tell what the text is about, so he makes no jokes.
    return { about: { who: named ?? (name ? nameIn(words) : personIn(words)), serious: read?.serious ?? isSerious(words), unsure: true, unread: !read }, thinks: false, wantsHimTo };
  }

  /** An AI has at least a quarter of the time, also if his computer was slow. */
  #timeUntil(until) {
    return Math.max(this.thoughtMs / 4, until - this.now());
  }

  /** Somebody has come back. How did it go? If nobody knows, he thanks them, except for a question. */
  async #hearsBack(words, talk, until) {
    const { danger, read } = await this.#safe(words, () => this.mind.went(talk, { timeoutMs: this.#timeUntil(until) }), () => this.mind.guard(talk, { skip: 1, timeoutMs: this.#timeUntil(until) }));
    if (danger) return { danger };
    if (read?.went === "unclear") return { went: /\?\W*$|^\W*(?:why|who|what|how|where|are you|do you)\b/iu.test(words) ? "unclear" : "heard" };
    return { went: read?.went ?? (notSent(words) ? "unsent" : "heard"), unread: !read };
  }

  /** They show him what the person has answered. A threat in it, or something cruel, is a danger for them. */
  async #readsTheAnswer(words, talk, until, who) {
    const { danger, cruel, read } = await this.#safe(words, () => this.mind.answered(talk, { timeoutMs: this.#timeUntil(until) }), () => this.mind.guard(talk, { skip: 1, timeoutMs: this.#timeUntil(until) }), { theirs: true });
    if (danger || cruel) return { danger: danger ?? "unsafe" };
    return { question: read?.question ? openQuestion(words, read.question, who) : "", serious: read?.serious ?? isSerious(words), unread: !read };
  }

  /** Makes his computer and moves him in, with the notes of his first minute. */
  async #moveIn(seat, visitor, visit) {
    const began = this.now();
    try {
      await this.sprites.create(seat.computer);
      if (!this.#seats.has(seat.id)) return void this.#clear(seat.computer); // they left while it was starting
      const home = await this.friends.moveIn(seat.computer, visit);
      console.log(`a friend's computer was ready after ${this.now() - began} ms`);
      return home;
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
