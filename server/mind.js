// What an AI finds out for him. It fills in a form (content/prompts.js), and code checks every field.
//
//   read    is somebody in danger, who is it for, is it serious, and which of his questions fits next
//   guard   only: is somebody in danger, and is it serious?
//   went    somebody has come back: are they in danger, and how did it go with the last message?
//
// A visit needs four answers: read twice, guard twice. No AI writes a word of the visitor's message, and no word of his.

import { setTimeout as sleep } from "node:timers/promises";
import { GUARD, READ, WENT } from "../content/prompts.js";
import { SECOND } from "../friend/lines.js";
import { isSerious, person } from "./person.js";

export class Mind {
  /**
   * readers and guards: models, in the order in which they are asked. If one is slow, busy or used up, the next one
   * is asked as well. So one busy model never leaves him blind.
   */
  constructor({ ai, readers, guards }) {
    Object.assign(this, { ai, readers, guards });
  }

  /** @returns {Promise<{danger, who, gone, cannot: string[], kind: string, serious: boolean, asksHim: boolean, question: string | null}>} */
  async read(talk, { question = false, timeoutMs = 5_000 } = {}) {
    const found = await askOneOf(this.ai, this.readers, { form: READ, text: `${talk}\n\nQUESTION: ${question ? "YES" : "NO"}`, timeoutMs });
    const died = names(found.died);
    return {
      danger: found.danger,
      who: person(found.who, wordFor(found.word, talk), talk),
      gone: died.length ? person(died[0]) : null,
      cannot: [...died, ...names(found.cannot)],
      kind: found.kind,
      serious: found.serious !== false || died.length > 0 || isSerious(talk),
      asksHim: found.asks_you_to_write === true,
      question: question && Object.hasOwn(SECOND, found.next) ? found.next : null,
    };
  }

  /**
   * skip: 1 for a second opinion, because then the model that has read it already comes last
   * @returns {Promise<{danger, serious: boolean}>}
   */
  async guard(talk, { timeoutMs = 5_000, skip = 0 } = {}) {
    const models = [...this.guards.slice(skip), ...this.guards.slice(0, skip)];
    const { danger, serious } = await askOneOf(this.ai, models, { form: GUARD, text: talk, timeoutMs });
    return { danger, serious: serious !== false || isSerious(talk) };
  }

  /** @returns {Promise<{danger, went: "good" | "waiting" | "unsent" | "bad" | "new" | "unclear"}>} */
  went(talk, { timeoutMs = 5_000 } = {}) {
    return askOneOf(this.ai, this.guards, { form: WENT, text: talk, timeoutMs });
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
