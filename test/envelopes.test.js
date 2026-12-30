import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { Envelopes, problemWith } from "../server/envelopes.js";

function place(t) {
  const folder = mkdtempSync(join(tmpdir(), "envelopes-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  return folder;
}

test("nothing a visitor writes is shown until the owner approves it", (t) => {
  const envelopes = new Envelopes({ folder: place(t), first: "the first one" });
  envelopes.leave("Hello,\n stranger. ");
  const everyPick = () => new Set(Array.from({ length: 20 }, (_, i) => envelopes.pick(() => i / 20).text));
  assert.deepEqual([...everyPick()], ["the first one"]);
  const [{ name, text }] = envelopes.list("waiting");
  assert.equal(text, "Hello, stranger.");
  envelopes.approve(name);
  assert.deepEqual([...everyPick()].sort(), ["Hello, stranger.", "the first one"]);
  envelopes.remove(name);
  assert.deepEqual([...everyPick()], ["the first one"]);
});

test("visitors read that a real person wrote it only if the owner is sure", (t) => {
  const envelopes = new Envelopes({ folder: place(t), first: "the first one" });
  assert.equal(envelopes.pick().byPerson, true);
  for (const text of ["sure", "unsure"]) envelopes.leave(text);
  for (const { name, text } of envelopes.list("waiting")) envelopes.approve(name, { byPerson: text === "sure" });
  const all = Array.from({ length: 30 }, (_, i) => envelopes.pick(() => i / 30));
  assert.ok(all.filter(({ text }) => text === "sure").every(({ byPerson }) => byPerson));
  assert.ok(all.filter(({ text }) => text === "unsure").every(({ byPerson }) => !byPerson));
  assert.equal(new Set(all.map(({ text }) => text)).size, 3);
});

test("the private command approves and removes, and a strange name does nothing", (t) => {
  const data = place(t);
  const envelopes = new Envelopes({ folder: join(data, "envelopes"), first: "the first one" });
  envelopes.leave("one");
  const [{ name }] = envelopes.list("waiting");
  const command = (...args) => execFileSync("node", [fileURLToPath(new URL("../bin/envelopes.js", import.meta.url)), ...args], { env: { ...process.env, SIXTY_DATA: data }, encoding: "utf8", stdio: "pipe" });
  assert.match(command(), /Waiting for you: 1/);
  assert.throws(() => command("approve", "../../etc/passwd"));
  assert.match(command("approve", name), /Waiting for you: 0[^]*besides the first one: 1/);
  assert.match(command("remove", name), /besides the first one: 0/);
});

test("an envelope holds one to sixty words and no links", () => {
  const words = (n) => Array(n).fill("a").join(" ");
  assert.equal(problemWith(words(60)), null);
  assert.equal(problemWith("Rest. You did enough."), null);
  assert.equal(problemWith(words(61)), "too-long");
  assert.equal(problemWith("x".repeat(601)), "too-long");
  assert.equal(problemWith("  … "), "empty");
  assert.equal(problemWith("see https://example.com"), "link");
  assert.equal(problemWith("write to me@example"), "link");
});
