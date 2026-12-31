// One empty signal to one browser: "wake up". No name and no text is in it (public/sw.js knows what to say).
//
// Browsers only accept a signal that is signed. The key for that is made here once and stays on this server.
// The signal goes to the browser's own maker (Google, Mozilla, Apple or Microsoft), who brings it to the browser.

import { createPrivateKey, createPublicKey, generateKeyPairSync, sign } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const ABOUT_US = "https://github.com/phoenix-2203/sixty-words";
/** Only these get a signal. Otherwise somebody could let this server knock at any door. */
const MAKERS = /^(?:fcm\.googleapis\.com|jmt17\.google\.com|[\w.-]+\.push\.services\.mozilla\.com|(?:[\w-]+\.)?push\.apple\.com|[\w.-]+\.notify\.windows\.com)$/u;
const HOURS = 3600;

/** Is this really the address of a browser? */
export function isBrowser(address) {
  if (typeof address !== "string" || address.length > 1000 || !URL.canParse(address)) return false;
  const { protocol, hostname, port, username } = new URL(address);
  return protocol === "https:" && !port && !username && MAKERS.test(hostname);
}

export class Push {
  #key;

  /** file: where the key is kept. It is made if there is none. */
  constructor({ file, fetch = globalThis.fetch, now = Date.now }) {
    Object.assign(this, { fetch, now });
    if (!existsSync(file)) {
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, generateKeyPairSync("ec", { namedCurve: "P-256" }).privateKey.export({ type: "pkcs8", format: "pem" }), { mode: 0o600 });
    }
    this.#key = createPrivateKey(readFileSync(file));
  }

  /** The other half of the key. Every browser that wants a signal from us has to know it. */
  get publicKey() {
    const { x, y } = createPublicKey(this.#key).export({ format: "jwk" });
    return Buffer.concat([Buffer.from([4]), Buffer.from(x, "base64url"), Buffer.from(y, "base64url")]).toString("base64url");
  }

  /**
   * @param {string} address  of the browser
   * @returns {Promise<"sent" | "gone" | "later">}  gone: this browser doesn't want it any more. later: try it again
   */
  async wake(address) {
    if (!isBrowser(address)) return "gone";
    const part = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const claim = `${part({ typ: "JWT", alg: "ES256" })}.${part({ aud: new URL(address).origin, exp: Math.floor(this.now() / 1000) + 12 * HOURS, sub: ABOUT_US })}`;
    const signature = sign("sha256", Buffer.from(claim), { key: this.#key, dsaEncoding: "ieee-p1363" }).toString("base64url");
    try {
      const { status } = await this.fetch(address, {
        method: "POST",
        headers: { Authorization: `vapid t=${claim}.${signature}, k=${this.publicKey}`, TTL: String(12 * HOURS), Urgency: "high" },
        signal: AbortSignal.timeout(10_000),
      });
      return status < 300 ? "sent" : [400, 401, 403, 404, 410].includes(status) ? "gone" : "later";
    } catch {
      return "later";
    }
  }
}
