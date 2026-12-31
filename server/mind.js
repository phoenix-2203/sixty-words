// What he asks an AI. Small models only: quick, with a large free limit, and good enough for short things.
//
//   went       somebody has come back: how did it go with the last message?
//   about      who the message is for, what kind of thing it is, and if it is serious
//   questions  four short questions that fit exactly this text
//   choose     which of them is the best one now
//
// Code checks every answer. No AI ever writes a word of the visitor's message.

import { setTimeout as sleep } from "node:timers/promises";
import { ABOUT, CHOOSE, QUESTIONS, WENT } from "../content/prompts.js";
import { countWords } from "../shared/words.js";
import { isSerious, person } from "./person.js";

const LONGEST_QUESTION = 8; // words
const KINDS = ["say", "news", "nothing", "alone", "other"];
/** "What would you say if it was easy?" is always his first question. */
const HIS_FIRST = /^what would you (?:say|tell|write)\b/iu;

export class Mind {
  /** models: asked in this order. The next one is asked when one is busy or its free limit is used up. */
  constructor({ gemini, models }) {
    this.gemini = gemini;
    this.models = models;
  }

  /**
   * never: the end of "I've never ...", for example "eaten beans". His no is built around it, but never in a sore story.
   * @returns {Promise<{who, gone, cannot: string[], kind: string, serious: boolean, asksHim: boolean, never: string}>}
   */
  async about(talk, { timeoutMs = 4_500 } = {}) {
    const reply = await this.#ask({ system: ABOUT, text: talk, timeoutMs });
    const found = parse(reply);
    if (!found) throw new Error("an answer that nobody can read"); // the answer itself may hold their words, so it is not in the error
    const names = (list) => (Array.isArray(list) ? list : []).map((name) => String(name).trim()).filter(Boolean);
    const died = names(found.died);
    return {
      who: person(found.who, found.word, talk),
      gone: died.length ? person(died[0]) : null,
      cannot: [...died, ...names(found.cannot)],
      kind: KINDS.includes(found.kind) ? found.kind : "say",
      serious: found.serious !== false || died.length > 0 || isSerious(talk),
      asksHim: found.asks_you_to_write === true,
      never: found.sore === false && mayNever(found.never) && isIn(talk, found.never) ? found.never.trim() : "",
    };
  }

  /** How it went with the last message. @returns {Promise<"good" | "waiting" | "unsent" | "bad" | "new" | "unclear">} */
  async went(talk, { timeoutMs = 4_500 } = {}) {
    const reply = await this.#ask({ system: WENT, text: talk, mostTokens: 800, timeoutMs });
    return reply.toUpperCase().match(/GOOD|WAITING|UNSENT|BAD|NEW|UNCLEAR/u)?.[0].toLowerCase() ?? "unclear";
  }

  /** Up to four questions, the best one first. This takes a few seconds, so it runs while they answer the first one. */
  async questions(talk, { timeoutMs = 20_000 } = {}) {
    const reply = await this.#ask({ system: QUESTIONS, text: talk, thinking: "high", mostTokens: 6000, timeoutMs, patienceMs: 6_000 });
    return reply.split("\n").map((line) => line.replace(/^[-*\d.) ]+/u, "").replace(/^["“]|["”]$/gu, "").trim()).filter((line) => mayAsk(line) && !HIS_FIRST.test(line)).slice(0, 4);
  }

  /** The best one of them now, or null if none of them fits any more. Somebody waits for this one, so it thinks only a little. */
  async choose(talk, questions, { timeoutMs = 5_000 } = {}) {
    if (!questions.length) return null;
    const list = questions.map((question, i) => `${i + 1}. ${question}`).join("\n");
    const reply = await this.#ask({ system: CHOOSE, text: `TYPED\n${talk}\n\nQUESTIONS\n${list}`, timeoutMs });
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

const HURTS = /\b(?:money|cash|debts?|owed?|broke|paid|pay|ashamed|shame|sorry|sad|cried|loved?|felt|failed|passed|lied|lost|hurt|sick|ill|died|dead|killed|hit|fought|fired|alone|you|your|my|mine|me|he|she|him|her|they|them)\b/iu;

/** Two to five plain words that can end the sentence "I've never ...", and nothing that could hurt. */
export const mayNever = (words) => typeof words === "string" && /^[a-z][\p{L}' -]{3,32}$/u.test(words.trim()) && countWords(words) >= 2 && countWords(words) <= 5 && !HURTS.test(words) && !/^been (?:for|on|at|in)\b/u.test(words);

const SMALL = /^(?:a|an|the|to|in|on|at|of|been|had|seen|done|held|eaten|made|used|driven|drunk|washed|fed|ridden|given|owned|worn|played|sung|cooked)$/u;
const NUMBERS = { ten: 10, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };

/** The thing has to be in their own words. An AI sometimes makes one up. */
function isIn(talk, never) {
  const theirs = [...talk.matchAll(/^THEIR [A-Z ]+:\n(.*(?:\n(?!\n).*)*)/gmu)].map(([, words]) => words).join(" ").toLowerCase();
  return never.toLowerCase().split(/\s+/u).filter((word) => !SMALL.test(word)).some((word) => new RegExp(`\\b${word.slice(0, Math.max(3, Math.min(5, word.length - 1)))}|\\b${NUMBERS[word] ?? "nothing like it"}`, "u").test(theirs));
}

/** One line, a few words, and really a question. */
export const mayAsk = (line) => /^\p{Lu}[^\n{}[\]<>]*\?$/u.test(line) && countWords(line) >= 2 && countWords(line) <= LONGEST_QUESTION;

/**
 * One question, and the first good answer. If the first model fails or is slow, the next one is asked as well,
 * because Google's free models sometimes need ten times as long as usual.
 * patienceMs: how long a model may think before the next one is asked too
 */
export async function askOneOf(gemini, models, { timeoutMs, patienceMs = 1_800, ...question }) {
  const until = Date.now() + timeoutMs;
  const answered = new AbortController();
  const free = models.filter((model) => gemini.canAsk(model));
  const asked = [];
  let problem = new Error("every model is resting");
  const ask = async (model) => {
    const { text } = await gemini.ask({ ...question, model, timeoutMs: Math.max(1, until - Date.now()), signal: answered.signal });
    if (!text) throw new Error("Google's filter blocked it");
    return text;
  };
  try {
    for (const [i, model] of free.entries()) {
      asked.push(ask(model));
      asked.at(-1).catch((error) => { problem = error; });
      const isLast = i === free.length - 1;
      const text = await Promise.race([Promise.any(asked).catch(() => null), ...(isLast ? [] : [sleep(patienceMs, null, { ref: false })])]);
      if (text) return text;
    }
    throw problem;
  } finally {
    answered.abort(); // nobody waits for the others any more
  }
}
