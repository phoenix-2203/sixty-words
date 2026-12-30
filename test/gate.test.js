import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { everythingAllowed, readLine } from "../server/gate.js";

const data = JSON.parse(readFileSync(new URL("./attacks.json", import.meta.url), "utf8"));
const files = new Set(data.files);
const unpack = (line) => (Array.isArray(line) ? line.map((part) => (Array.isArray(part) ? part[0].repeat(part[1]) : part)).join("") : line);

test("all 122 attacks are refused", () => {
  const lines = Object.values(data.attacks).flat().map(unpack);
  assert.equal(new Set(lines).size, 122);
  const through = lines.filter((line) => readLine(line, files).argv);
  assert.deepEqual(through, []);
});

test("the 11 normal commands work", () => {
  assert.equal(data.mustWork.length, 11);
  for (const line of data.mustWork) assert.ok(readLine(line, files).argv, line);
});

test("300,000 random lines never get past the short list", () => {
  const pieces = ["ls", "cat", "file", "tar", "-a", "-xf", "-tf", "xf", "-xvf", "-C", "-P", "-I", "--to-command=sh", "--checkpoint-action=exec=sh",
    "note.txt", ".parcel", "link.txt", "-n", "..", "../secret.txt", "/etc/passwd", "~", ";", "|", "&&", "$(id)", "`id`", ">", "<", "*", " ", "  ", "\n",
    "\t", "\0", "'", "\"", "\\", "sh", "sudo", "-", "--", "\u00a0", "A".repeat(90)];
  const short = new Set(everythingAllowed(files).map((argv) => argv.join("\0")));
  let seed = 60;
  const random = (n) => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return (seed >> 8) % n; };
  let allowed = 0;
  for (let i = 0; i < 300_000; i++) {
    let line = "";
    for (let j = random(5); j >= 0; j--) line += pieces[random(pieces.length)] + (random(2) ? " " : "");
    const { argv } = readLine(line, files);
    if (argv) {
      allowed++;
      assert.ok(short.has(argv.join("\0")), JSON.stringify(line));
    }
  }
  assert.ok(allowed > 1000, `only ${allowed} lines were allowed, so this proves little`);
});

test("only text is accepted, and only files that exist", () => {
  for (const odd of [undefined, null, 7, ["ls"], { toString: () => "ls" }]) assert.ok(readLine(odd, files).refused);
  assert.equal(readLine("cat link.txt", files).refused, "no-file");
  assert.equal(readLine("file photo.jpg", new Set(["photo.jpg"])).argv.join(" "), "file -- photo.jpg");
});
