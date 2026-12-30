import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { FILES, LETTER, NEXT_COMMAND, PARCEL, setupCommand, stepAfter, stepAfterRefusal, tidy } from "../server/desk.js";
import { readLine } from "../server/gate.js";

function realDesk(t) {
  const folder = join(mkdtempSync(join(tmpdir(), "desk-")), "desk");
  t.after(() => rmSync(join(folder, ".."), { recursive: true, force: true }));
  const [program, ...args] = setupCommand(folder);
  execFileSync(program, args);
  return { folder, run: (argv) => execFileSync(argv[0], argv.slice(1), { cwd: folder, encoding: "latin1" }) };
}

test("the desk holds exactly the files the gate knows about", (t) => {
  const { folder } = realDesk(t);
  assert.deepEqual(readdirSync(folder).sort(), [...FILES].sort());
});

test("photo.jpg is not a photo, and tar opens it", (t) => {
  const { folder, run } = realDesk(t);
  assert.match(run(["file", "--", PARCEL]), /POSIX tar archive/);
  assert.match(tidy(run(["cat", "--", PARCEL])), /^letter\.txt .*ustar +friend/s);
  run(["tar", "-xf", PARCEL]);
  assert.ok(readdirSync(folder).includes(LETTER));
});

test("following the next command three times opens the parcel", () => {
  let step = "look";
  const typed = [];
  while (step !== "opened") {
    typed.push(NEXT_COMMAND[step]);
    step = stepAfter(step, readLine(NEXT_COMMAND[step], new Set(FILES)).argv);
  }
  assert.deepEqual(typed, ["ls", "file photo.jpg", "tar -xf photo.jpg"]);
});

test("steps never go back, and side roads do not open anything", () => {
  assert.equal(stepAfter("open", ["ls"]), "open");
  assert.equal(stepAfter("look", ["cat", "--", PARCEL]), "look");
  assert.equal(stepAfter("look", ["file", "--", "label.txt"]), "look");
  assert.equal(stepAfter("check", ["tar", "-tf", PARCEL]), "open");
  assert.equal(stepAfter("look", ["tar", "-xf", PARCEL]), "opened");
});

test("the screen never gets control characters or endless text", () => {
  assert.equal(tidy("a\0\0\0b\u001b[31mc\n\n"), "a b [31mc");
  assert.ok(tidy("x".repeat(9999)).length < 1600);
});

test("someone who looks around finds the last step for free", (t) => {
  const { run } = realDesk(t);
  assert.doesNotMatch(run(["ls"]), /receipt/);
  assert.match(run(["ls", "-a"]), /\.receipt/);
  assert.match(run(["cat", "--", ".receipt"]), /tar -xf/);
  assert.doesNotMatch(run(["cat", "--", "label.txt"]), /tar/);
});

test("trying tar without -xf shows that they know what the parcel is", () => {
  assert.equal(stepAfterRefusal("check", "tar photo.jpg"), "open");
  assert.equal(stepAfterRefusal("check", "open photo.jpg"), "check");
  assert.equal(stepAfterRefusal("look", "tar label.txt"), "look");
});
