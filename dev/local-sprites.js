// Stands in for Fly while developing and testing, so that it costs nothing.
// Each "computer" is a folder on this machine. The commands and the parcel are real.

import { execFile } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { FOLDER } from "../server/desk.js";
import { SpritesError } from "../server/sprites.js";

export class LocalSprites {
  computers = new Map();
  made = 0;

  constructor({ slow = 0 } = {}) {
    this.slow = slow;
    this.fail = {}; // set fail.create or fail.remove to an HTTP status to see what happens
  }

  async create(name) {
    await this.#wait("create", 2);
    this.computers.set(name, mkdtempSync(join(tmpdir(), "computer-")));
    this.made += 1;
  }

  async run(name, argv, { folder } = {}) {
    await this.#wait("run", 0.4);
    const root = this.computers.get(name);
    if (!root) throw new SpritesError(404, "not found");
    const here = (path) => (path === FOLDER ? join(root, "desk") : path);
    if (folder && !existsSync(here(folder))) throw new SpritesError(502, "no such folder");
    const [program, ...args] = argv.map(here);
    return new Promise((resolve) => {
      execFile(program, args, { cwd: folder ? here(folder) : root, encoding: "latin1", timeout: 5000 }, (error, stdout, stderr) => resolve({ exit: error ? (error.code ?? 1) : 0, output: stdout + stderr }));
    });
  }

  async remove(name) {
    await this.#wait("remove", 0.1);
    const root = this.computers.get(name);
    if (root) setTimeout(() => { rmSync(root, { recursive: true, force: true }); this.computers.delete(name); }, 1500 * this.slow);
  }

  async exists(name) {
    await this.#wait("exists", 0.1);
    return this.computers.has(name);
  }

  async list() {
    return [...this.computers.keys()];
  }

  /** The disk starts over, as a temporary disk may do when its computer goes cold. */
  goCold(name) {
    rmSync(join(this.computers.get(name), "desk"), { recursive: true, force: true });
  }

  async #wait(call, seconds) {
    await sleep(seconds * 1000 * this.slow);
    if (this.fail[call]) throw new SpritesError(this.fail[call], `made to fail: ${call}`);
  }
}
