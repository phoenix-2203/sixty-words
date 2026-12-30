// Asks Google's Gemini through the Sprites connector.
// The key stays with Fly. This code never sees it, so it cannot leak it.

import { execFile } from "node:child_process";
import { promisify } from "node:util";

/** The connector's address, which only works from inside this Sprite. */
export async function findGemini() {
  const { stdout } = await promisify(execFile)("sprite-env", ["connectors", "find", "gemini"], { timeout: 10_000 });
  const address = JSON.parse(stdout).connector?.gateway_base_url;
  if (!address) throw new Error("The Gemini connector is not available on this Sprite");
  return address;
}

export class Gemini {
  #address;
  #find;
  #fetch;

  constructor({ find = findGemini, fetch = globalThis.fetch } = {}) {
    this.#find = find;
    this.#fetch = fetch;
  }

  /**
   * One question, one answer. Throws if the model is busy, over its limit or too slow.
   * @returns {Promise<{text: string, model: string}>}  text is "" when Google's filter blocked the reply
   */
  async ask({ model, system, text, thinking = "minimal", mostTokens = 1000, timeoutMs = 10_000, signal }) {
    this.#address ??= await this.#find();
    const timeout = AbortSignal.timeout(timeoutMs);
    const response = await this.#fetch(`${this.#address}/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text }] }],
        generationConfig: { thinkingConfig: { thinkingLevel: thinking }, maxOutputTokens: mostTokens },
      }),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    if (!response.ok) throw new Error(`Gemini answered ${response.status}`);
    const reply = await response.json();
    const parts = reply.candidates?.[0]?.content?.parts ?? [];
    return { text: parts.filter((part) => part.text && !part.thought).map((part) => part.text).join("").trim(), model: reply.modelVersion ?? model };
  }
}
