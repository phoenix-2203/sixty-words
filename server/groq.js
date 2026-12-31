// Asks an AI at Groq through a Sprites connector.
// The key stays with Fly. This code never sees it, so it cannot leak it.
//
// By contract Groq may not train on these texts, and Zero Data Retention is switched on in the owner's account.
// Even so, numbers, mails and links are taken out of every text before it leaves this server.

import { execFile } from "node:child_process";
import { promisify } from "node:util";

const MINUTE = 60_000;

/** The connector's address, which only works from inside this Sprite. */
export async function findGroq() {
  const { stdout } = await promisify(execFile)("sprite-env", ["connectors", "find", "api.groq.com"], { timeout: 10_000 });
  const address = JSON.parse(stdout).connector?.gateway_base_url;
  if (!address) throw new Error("The Groq connector is not available on this Sprite");
  return address.replace(/\/+$/u, "");
}

/** Phone and account numbers, dates of birth, mails, links and @names. An amount like 40,000 stays: it has only a few digits. */
export const mask = (text) => text
  .replace(/\S+@\S+\.\S+/gu, "(mail)")
  .replace(/\b(?:https?:\/\/|www\.)\S+|\b[a-z\d-]+(?:\.[a-z\d-]+)*\.(?:com|org|net|ng|ly|io|co|me|app|dev|gg|tv|be|gl|link|page|site|xyz)\/\S*|\b[a-z\d-]{3,}\.(?:com|org|net|ng|io|app|dev)\b/giu, "(link)")
  .replace(/(?<![\p{L}\p{N}])@[\p{L}\p{N}_.]{2,}/gu, "(name)")
  .replace(/\+?\d(?:[\s().-]{0,3}\d){6,}/gu, "(number)");

/** "2m59.56s", "850ms" or "12" as milliseconds. */
export const duration = (text) => {
  const parts = [...String(text ?? "").matchAll(/([\d.]+)(ms|s|m|h|d)?/gu)];
  return parts.reduce((sum, [, number, unit = "s"]) => sum + Number(number) * { ms: 1, s: 1000, m: MINUTE, h: 60 * MINUTE, d: 1440 * MINUTE }[unit], 0);
};

/** How much a model may think and write. Qwen answers at once: its free plan allows only 1,000 words of answers in a minute. */
const HOW = (model, effort, most = 200) => (model.startsWith("qwen/") ? { reasoning_effort: "none", max_completion_tokens: most } : { reasoning_effort: effort, include_reasoning: false, max_completion_tokens: 1_000 });

const parse = (text) => { try { return JSON.parse(text); } catch { return null; } };

export class Groq {
  #address;
  #find;
  #fetch;
  #now;
  #restUntil = new Map(); // models that are busy or have used up a free limit
  /** What Groq says about the free limits: { model: { most, left } } for today. */
  limits = {};

  constructor({ find = findGroq, fetch = globalThis.fetch, now = Date.now } = {}) {
    this.#find = find;
    this.#fetch = fetch;
    this.#now = now;
  }

  canAsk(model) {
    return (this.#restUntil.get(model) ?? 0) <= this.#now();
  }

  /**
   * One form, filled in. Throws if the model is busy, over its limit or too slow, or if the form is broken.
   * @param {object} question
   * @param {{name: string, system: string, schema: object}} question.form  what has to be filled in (content/prompts.js)
   * @param {string} question.text  what they typed
   */
  async ask({ model, form, text, effort = "low", timeoutMs = 6_000, signal }) {
    if (!this.canAsk(model)) throw new Error(`${model} is resting`);
    this.#address ??= await this.#find();
    const timeout = AbortSignal.timeout(timeoutMs);
    const response = await this.#fetch(`${this.#address}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages: [{ role: "system", content: form.system }, { role: "user", content: mask(text) }],
        response_format: { type: "json_schema", json_schema: { name: form.name, strict: !model.includes("safeguard"), schema: form.schema } },
        ...HOW(model, effort, form.most),
      }),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    const said = (name) => response.headers.get(name);
    if (said("x-ratelimit-limit-requests")) this.limits[model] = { most: Number(said("x-ratelimit-limit-requests")), left: Number(said("x-ratelimit-remaining-requests")) };
    if (response.status === 400 && form.repair) {
      // The model has answered, but not in the shape of the form. Groq sends that answer back with the error.
      const { error } = await response.json().catch(() => ({}));
      const repaired = form.repair(parse(error?.failed_generation));
      if (repaired) return repaired;
    }
    if (!response.ok) {
      // Groq says how long to wait. An error may repeat what they typed, so only its number gets out.
      if (response.status === 429) this.#restUntil.set(model, this.#now() + Math.max(1000, duration(said("retry-after")) || MINUTE));
      else if (response.status >= 500) this.#restUntil.set(model, this.#now() + MINUTE / 4);
      throw new Error(`${model} answered ${response.status}`);
    }
    const reply = await response.json();
    return JSON.parse(reply.choices?.[0]?.message?.content || "null") ?? Promise.reject(new Error(`${model} left the form empty`));
  }
}
