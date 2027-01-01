// What an AI finds out for him. It fills in a form (content/prompts.js), and code checks every field.
//
//   read    is somebody in danger, who is it for, is it serious, and which of his questions fits next
//   guard   only: is somebody in danger, and is it serious?
//   check   the message is written: which of their own words are not in it?
//   mayAsk  he would like to ask about one of them: could that hurt?
//   went    somebody has come back: are they in danger, and how did it go with the last message?
//
// A visit needs five to eight answers: read twice, guard two to four times, check once, and mayAsk if something is missing.
// No AI writes a word of the visitor's message, and no word of his.

import { setTimeout as sleep } from "node:timers/promises";
import { CHECK, GUARD, MAY_ASK, READ, WENT } from "../content/prompts.js";
import { SECOND } from "../friend/lines.js";
import { Known } from "./known.js";
import { isSurelySerious, person } from "./person.js";

export class Mind {
  /**
   * known: what the AI has found in the ready stories
   * readers, guards, checkers and judges: models, in the order in which they are asked. If one is slow, busy or used up, the next one
   * is asked as well. So one busy model never leaves him blind.
   */
  constructor({ ai, readers, guards, checkers = guards, judges = checkers, known = new Known() }) {
    Object.assign(this, { ai, readers, guards, checkers, judges, known });
  }

  /** One form. If it is about one of the ready stories, word for word, the answer is there already. */
  async #ask(models, question) {
    return this.known.of(question) ?? askOneOf(this.ai, models, question);
  }

  /** @returns {Promise<{danger, who, gone, cannot: string[], kind: string, serious: boolean, asksHim: boolean, question: string | null}>} */
  async read(talk, { question = false, timeoutMs = 5_000 } = {}) {
    const found = await this.#ask(this.readers, { form: READ, text: `${talk}\n\nQUESTION: ${question ? "YES" : "NO"}`, timeoutMs });
    const died = names(found.died);
    return {
      danger: found.danger,
      who: person(found.who, wordFor(found.word, talk), talk),
      gone: died.length ? person(died[0]) : null,
      cannot: [...died, ...names(found.cannot)],
      kind: found.kind,
      serious: found.serious !== "no" || died.length > 0 || isSurelySerious(talk),
      asksHim: found.asks_you_to_write === true,
      question: question && Object.hasOwn(SECOND, found.next) ? found.next : null,
    };
  }

  /**
   * skip: 1 for a second opinion, because then the model that has read it already comes last
   * short: a few words after a story that was read before. Then the best models come last: their free answers are for the stories
   * @returns {Promise<{danger, serious: boolean}>}
   */
  async guard(talk, { timeoutMs = 5_000, skip = 0, short = false } = {}) {
    const order = short ? this.guards.toReversed() : this.guards;
    const models = [...order.slice(skip), ...order.slice(0, skip)];
    const { danger, serious } = await this.#ask(models, { form: GUARD, text: talk, timeoutMs });
    return { danger, serious: serious !== "no" || isSurelySerious(talk) };
  }

  /**
   * The message next to everything that they typed before. Null if nobody answers in time: then he says nothing.
   * @param {string[]} pieces  what they typed, cut into pieces
   * @returns {Promise<{pieces: {n: number, says: string, there: string, kind: string}[], ask: number} | null>}
   */
  async check({ pieces, message, who = "this person", timeoutMs = 2_000 }) {
    const text = `WHAT THEY TYPED BEFORE, IN PIECES:\n${pieces.map((words, i) => `${i + 1}. ${words}`).join("\n")}\n\nTHEIR MESSAGE TO ${who.toUpperCase()}:\n${message}`;
    const found = await this.#ask(this.checkers, { form: CHECK, text, timeoutMs }).catch((error) => void console.error("check:", error.message));
    return Array.isArray(found?.pieces) ? found : null;
  }

  /**
   * A second look at the one line that he would ask about. False if anything speaks against it, or if nobody answers in time.
   * What they keep from that person counts only if it isn't the line itself: that they were ashamed is what he asks about.
   */
  async mayAsk({ typed, message, line, who = "this person", timeoutMs = 2_000 }) {
    const text = `EVERYTHING THAT THEY TYPED:\n${typed.join("\n")}\n\nTHEIR MESSAGE TO ${who.toUpperCase()}:\n${message}\n\nTHE LINE:\n${line}`;
    const found = await this.#ask(this.judges, { form: MAY_ASK, text, timeoutMs, patienceMs: timeoutMs }).catch((error) => void console.error("may ask:", error.message));
    const kept = (String(found?.kept ?? "").toLowerCase().match(/\p{L}+/gu) ?? []).some((word) => !line.toLowerCase().includes(word));
    return found?.line === "good" && !kept;
  }

  /** @returns {Promise<{danger, went: "good" | "waiting" | "unsent" | "bad" | "new" | "unclear"}>} */
  went(talk, { timeoutMs = 5_000 } = {}) {
    return this.#ask(this.guards, { form: WENT, text: talk, timeoutMs });
  }
}

/** "femi ... him": then Femi is a "he", also if the AI has missed it. Not if they write about a she as well. */
const wordFor = (word, talk) => {
  if (word === "she" || word === "he") return word;
  const typed = [...talk.matchAll(/^THEIR [A-Z ]+:\n((?:.+\n?)*)/gmu)].map(([, words]) => words).join(" ");
  const she = /\b(?:she|her|hers)\b/iu.test(typed);
  const he = /\b(?:he|him|his)\b/iu.test(typed);
  return she === he ? "they" : she ? "she" : "he";
};

const names = (list) => (Array.isArray(list) ? list : []).map((name) => String(name).trim()).filter(Boolean);

/**
 * One form, and the first model that fills it in. If the first one fails or is slow, the next one is asked as well.
 * patienceMs: how long a model may think before the next one is asked too
 */
export async function askOneOf(ai, models, { timeoutMs, patienceMs = 2_000, ...question }) {
  const until = Date.now() + timeoutMs;
  const answered = new AbortController();
  const free = models.filter((model) => ai.canAsk(model));
  const asked = [];
  let problem = new Error("every model is resting");
  try {
    for (const [i, model] of free.entries()) {
      asked.push(ai.ask({ ...question, model, timeoutMs: Math.max(1, until - Date.now()), signal: answered.signal }));
      asked.at(-1).catch((error) => { problem = error; });
      const isLast = i === free.length - 1;
      const wait = isLast ? until - Date.now() : Math.min(patienceMs, until - Date.now());
      const form = await Promise.race([Promise.any(asked).catch(() => null), sleep(wait, null, { ref: false })]);
      if (form) return form;
    }
    throw problem;
  } finally {
    answered.abort(); // nobody waits for the others any more
  }
}
