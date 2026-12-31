// The part of Fly's Sprites API that the app needs.
//
// The token can only read, create, use and delete Sprites whose names start with "friend-".
// It cannot touch the Sprite this server runs on, and it cannot make a Sprite public.

import { randomBytes } from "node:crypto";

const API = "https://api.sprites.dev/v1";
const VERSION = "2026-12-01";

export const PREFIX = "friend-";
/** A new name every time. A deleted name can't be used again straight away. */
export const newName = () => PREFIX + randomBytes(5).toString("hex");

export class SpritesError extends Error {
  constructor(status, message) {
    super(`Sprites API ${status}: ${message}`);
    this.status = status;
  }
}

export class Sprites {
  /** Who says that a computer is really gone. The last page names them. */
  where = "Fly.io";
  #token;
  #fetch;

  constructor({ token, fetch = globalThis.fetch }) {
    this.#token = token;
    this.#fetch = fetch;
  }

  /** A private computer with one CPU, 1 GB of memory and a temporary disk. Resolves when it is running. */
  async create(name) {
    await this.#call("POST", "/sprites", { name, config: { max_cpus: 1, max_ram_gb: 1, ephemeral_disk: true } });
  }

  /** Runs one program without a shell. */
  async run(name, argv, { folder, timeoutMs = 10_000, mostBytes = 20_000 } = {}) {
    const events = await this.#call("POST", `/sprites/${name}/exec`, { argv, dir: folder, stream: false, timeout_ms: timeoutMs, max_output_bytes: mostBytes });
    const end = events.map((event) => (event.data && typeof event.data === "object" ? event.data : event)).findLast((event) => "exit_status" in event);
    if (!end) throw new SpritesError(502, "the command did not finish");
    const output = (end.stdout ?? "") + (end.stderr ?? "");
    // Seen on 30 December 2026: a missing folder comes back as an ordinary failed command with this text.
    if (end.exit_status !== 0 && /^"?session creation failed/.test(output)) throw new SpritesError(502, output);
    return { exit: end.exit_status, output };
  }

  async remove(name) {
    await this.#call("DELETE", `/sprites/${name}`, undefined, [404]);
  }

  /** False only when the API itself answers 404. Any other problem is an error, never "gone". */
  async exists(name) {
    const { status } = await this.#call("GET", `/sprites/${name}`, undefined, [404], true);
    return status !== 404;
  }

  async list() {
    const [page] = await this.#call("GET", `/sprites?prefix=${PREFIX}&max_results=100`);
    return page.sprites.map((sprite) => sprite.name).filter((name) => name.startsWith(PREFIX));
  }

  async #call(method, path, body, alsoFine = [], wantResponse = false) {
    const response = await this.#fetch(API + path, {
      method,
      body: body && JSON.stringify(body),
      headers: { Authorization: `Bearer ${this.#token}`, "Sprites-Api-Version": VERSION, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(40_000),
    });
    const events = parse(await response.text());
    const failed = events.find((event) => event.type === "error" || event.error);
    if (!response.ok && !alsoFine.includes(response.status)) throw new SpritesError(response.status, explain(failed));
    if (response.ok && failed) throw new SpritesError(502, explain(failed));
    return wantResponse ? response : events;
  }
}

/** The API answers with one JSON object, or with one per line. */
function parse(text) {
  try {
    return text.trim() ? [JSON.parse(text)] : [];
  } catch {
    return text.split("\n").filter(Boolean).map((line) => {
      try { return JSON.parse(line); } catch { return {}; }
    });
  }
}

const explain = (event) => String(event?.error?.message ?? event?.error ?? event?.message ?? "no reason given").slice(0, 200);
