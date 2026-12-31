// Asks Google's Gemini through the Sprites connector.
// The key stays with Fly. This code never sees it, so it cannot leak it.
//
// On the free plan Google may keep what it is asked, and people there may read it. So numbers, mails
// and links are taken out of every text before it leaves this server.

import { execFile } from "node:child_process";
import { promisify } from "node:util";

/** The connector's address, which only works from inside this Sprite. */
export async function findGemini() {
  const { stdout } = await promisify(execFile)("sprite-env", ["connectors", "find", "gemini"], { timeout: 10_000 });
  const address = JSON.parse(stdout).connector?.gateway_base_url;
  if (!address) throw new Error("The Gemini connector is not available on this Sprite");
  return address;
}

const MINUTE = 60_000;

/** Phone and account numbers, dates of birth, mails, links and @names. An amount like 40,000 stays: it has only a few digits. */
export const mask = (text) => text
  .replace(/\S+@\S+\.\S+/gu, "(mail)")
  .replace(/\b(?:https?:\/\/|www\.)\S+|\b[a-z\d-]+(?:\.[a-z\d-]+)*\.(?:com|org|net|ng|ly|io|co|me|app|dev|gg|tv|be|gl|link|page|site|xyz)\/\S*|\b[a-z\d-]{3,}\.(?:com|org|net|ng|io|app|dev)\b/giu, "(link)")
  .replace(/(?<![\p{L}\p{N}])@[\p{L}\p{N}_.]{2,}/gu, "(name)")
  .replace(/\+?\d(?:[\s().-]{0,3}\d){6,}/gu, "(number)");

/** Google starts a new free day at midnight in California: 8:00 UTC in winter. */
export function nextFreeDay(now) {
  const day = new Date(now);
  day.setUTCHours(8, 0, 0, 0);
  return day.getTime() > now ? day.getTime() : day.getTime() + 24 * 60 * MINUTE;
}

export class Gemini {
  #address;
  #find;
  #fetch;
  #now;
  #restUntil = new Map(); // models that are busy or have used up their free limit

  constructor({ find = findGemini, fetch = globalThis.fetch, now = Date.now } = {}) {
    this.#find = find;
    this.#fetch = fetch;
    this.#now = now;
  }

  /** Every failed call also counts towards the free limit, so a model that can't answer is left alone for a while. */
  canAsk(model) {
    return (this.#restUntil.get(model) ?? 0) <= this.#now();
  }

  #rest(model, status, problem) {
    const usedUp = status === 429 && /PerDay/i.test(problem);
    // When only the limit of this minute is used up, Google says when to come back: "retryDelay": "12s".
    const seconds = Number(problem.match(/"retryDelay":\s*"([\d.]+)s"/)?.[1] ?? 60);
    if (usedUp) this.#restUntil.set(model, nextFreeDay(this.#now()));
    else if (status === 429) this.#restUntil.set(model, this.#now() + Math.min(MINUTE, Math.max(1, seconds) * 1000));
    else if (status >= 500) this.#restUntil.set(model, this.#now() + MINUTE);
  }

  /**
   * One question, one answer. Throws if the model is busy, over its limit or too slow.
   * @returns {Promise<{text: string, model: string}>}  text is "" when Google's filter blocked the reply
   */
  async ask({ model, system, text, thinking = "minimal", mostTokens = 1000, timeoutMs = 10_000, signal }) {
    if (!this.canAsk(model)) throw new Error(`${model} is resting`);
    this.#address ??= await this.#find();
    const timeout = AbortSignal.timeout(timeoutMs);
    const response = await this.#fetch(`${this.#address}/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: mask(text) }] }],
        generationConfig: { thinkingConfig: { thinkingLevel: thinking }, maxOutputTokens: mostTokens },
      }),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    if (!response.ok) {
      const problem = await response.text().catch(() => "");
      this.#rest(model, response.status, problem);
      const limit = problem.match(/"quotaId":\s*"([^"]+)"/)?.[1]; // the name of the free limit that is used up
      throw new Error(`${model} answered ${response.status}${limit ? `, ${limit}` : ""}`);
    }
    const reply = await response.json();
    const parts = reply.candidates?.[0]?.content?.parts ?? [];
    return { text: parts.filter((part) => part.text && !part.thought).map((part) => part.text).join("").trim(), model: reply.modelVersion ?? model };
  }
}
