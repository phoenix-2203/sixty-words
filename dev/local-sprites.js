// Stands in for Fly while developing and testing, so that it costs nothing.
// Each "computer" is a folder on this machine. The notes in it are real files.

import { execFile } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { SpritesError } from "../server/sprites.js";

const HOME = "/home/sprite";

export class LocalSprites {
  where = "This test version (no Fly.io here)";
  computers = new Map();
  made = 0;

  constructor({ slow = 0 } = {}) {
    this.slow = slow;
    this.fail = {}; // set fail.create, fail.run or fail.remove to an HTTP status to see what happens
  }

  async create(name) {
    await this.#wait("create", 1.2);
    this.computers.set(name, mkdtempSync(join(tmpdir(), "computer-")));
    this.made += 1;
  }

  async run(name, argv) {
    await this.#wait("run", 0.2);
    const root = this.computers.get(name);
    if (!root) throw new SpritesError(404, "not found");
    if (argv.some((part) => part.length > 8_100)) throw new SpritesError(502, "Invalid argv."); // like the real one
    const [program, ...args] = argv.map((part) => (part.startsWith(HOME) ? root + part.slice(HOME.length) : part));
    return new Promise((resolve) => {
      execFile(program, args, { cwd: root, timeout: 5000, maxBuffer: 10_000_000 }, (error, stdout, stderr) => resolve({ exit: error ? (error.code ?? 1) : 0, output: stdout + stderr }));
    });
  }

  async remove(name) {
    await this.#wait("remove", 0.1);
    const root = this.computers.get(name);
    if (root) setTimeout(() => { rmSync(root, { recursive: true, force: true }); this.computers.delete(name); }, 1000 * this.slow);
  }

  async exists(name) {
    await this.#wait("exists", 0.1);
    return this.computers.has(name);
  }

  async list() {
    return [...this.computers.keys()];
  }

  async #wait(call, seconds) {
    await sleep(seconds * 1000 * this.slow);
    if (this.fail[call]) throw new SpritesError(this.fail[call], this.fail.why ?? `made to fail: ${call}`);
  }
}
