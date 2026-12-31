import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { Sent } from "../server/sent.js";

function folder(t) {
  const made = mkdtempSync(join(tmpdir(), "sent-"));
  t.after(() => rmSync(made, { recursive: true, force: true }));
  return made;
}

test("before the page is open to everybody, nothing is counted", (t) => {
  const here = folder(t);
  const sent = new Sent({ folder: here });
  assert.deepEqual([sent.add(), sent.add(), sent.number, existsSync(join(here, "sent.json"))], [0, 0, 0, false]);
});

test("one more for each press, and the file holds nothing but the number", (t) => {
  const here = folder(t);
  writeFileSync(join(here, "counting"), "");
  const sent = new Sent({ folder: here });
  sent.add();
  assert.equal(sent.add(), 2);
  assert.equal(readFileSync(join(here, "sent.json"), "utf8"), '{"sent":2}');
  assert.deepEqual(readdirSync(here).sort(), ["counting", "sent.json"]);
  assert.equal(new Sent({ folder: here }).number, 2); // also after a restart
});

test("a broken file never becomes a strange number", (t) => {
  const here = folder(t);
  for (const broken of ["", "{}", '{"sent":-3}', '{"sent":"many"}', '{"sent":2.7}']) {
    writeFileSync(join(here, "sent.json"), broken);
    assert.ok([0, 2].includes(new Sent({ folder: here }).number), broken);
  }
});
