// What he asks an AI. Small models only: quick, with a large free limit, and good enough for short things.
//
//   about      who the message is for, what kind of thing it is, and if it is serious
//   questions  four short questions that fit exactly this text
//   choose     which of them is the best one now
//
// Code checks every answer. No AI ever writes a word of the visitor's message.

import { ABOUT, CHOOSE, QUESTIONS } from "../content/prompts.js";
import { countWords } from "../shared/words.js";
import { isSerious, person } from "./person.js";

const LONGEST_QUESTION = 8; // words
const KINDS = ["say", "news", "nothing", "alone", "other"];

export class Mind {
  /** models: asked in this order. The next one is asked when one is busy or its free limit is used up. */
  constructor({ gemini, models }) {
    this.gemini = gemini;
    this.models = models;
  }

  /** @returns {Promise<{who, gone, cannot: string[], kind: string, serious: boolean, asksHim: boolean}>} */
  async about(talk, { timeoutMs = 4_500 } = {}) {
    const reply = await this.#ask({ system: ABOUT, text: talk, timeoutMs });
    const found = parse(reply);
    if (!found) throw new Error("an answer that nobody can read"); // the answer itself may hold their words, so it is not in the error
    const names = (list) => (Array.isArray(list) ? list : []).map((name) => String(name).trim()).filter(Boolean);
    const died = names(found.died);
    return {
      who: person(found.who, found.word),
      gone: died.length ? person(died[0]) : null,
      cannot: [...died, ...names(found.cannot)],
      kind: KINDS.includes(found.kind) ? found.kind : "say",
      serious: found.serious !== false || died.length > 0 || isSerious(talk),
      asksHim: found.asks_you_to_write === true,
    };
  }

  /** Up to four questions, the best one first. This takes a few seconds, so it runs while they answer the first one. */
  async questions(talk, { timeoutMs = 20_000 } = {}) {
    const reply = await this.#ask({ system: QUESTIONS, text: talk, thinking: "high", mostTokens: 6000, timeoutMs });
    return reply.split("\n").map((line) => line.replace(/^[-*\d.) ]+/u, "").replace(/^["“]|["”]$/gu, "").trim()).filter(mayAsk).slice(0, 4);
  }

  /** The best one of them now, or null if none of them fits any more. */
  async choose(talk, questions, { timeoutMs = 5_000 } = {}) {
    if (!questions.length) return null;
    const list = questions.map((question, i) => `${i + 1}. ${question}`).join("\n");
    const reply = await this.#ask({ system: CHOOSE, text: `TYPED\n${talk}\n\nQUESTIONS\n${list}`, thinking: "high", mostTokens: 6000, timeoutMs });
    return questions[Number(reply.match(/\d+/u)?.[0] ?? 0) - 1] ?? null;
  }

  /** Asks the first model that answers. Throws if none does. */
  async #ask({ timeoutMs, thinking = "low", mostTokens = 1500, ...question }) {
    return askOneOf(this.gemini, this.models, { ...question, thinking, mostTokens, timeoutMs });
  }
}

function parse(reply) {
  try { return JSON.parse(reply.match(/\{.*\}/su)?.[0] ?? "null"); } catch { return null; }
}

/** One line, a few words, and really a question. */
export const mayAsk = (line) => /^\p{Lu}[^\n{}[\]<>]*\?$/u.test(line) && countWords(line) >= 2 && countWords(line) <= LONGEST_QUESTION;

/** One question to the first model that answers it in time. */
export async function askOneOf(gemini, models, { timeoutMs, ...question }) {
  const until = Date.now() + timeoutMs;
  let problem = new Error("every model is resting");
  for (const model of models) {
    const left = until - Date.now();
    if (left < 300) break;
    if (!gemini.canAsk(model)) continue;
    try {
      const { text } = await gemini.ask({ ...question, model, timeoutMs: left });
      if (text) return text;
      problem = new Error("Google's filter blocked it");
    } catch (error) {
      problem = error;
    }
  }
  throw problem;
}
