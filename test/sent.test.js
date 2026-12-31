import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { Sent } from "../server/sent.js";

function folder(t) {
  const made = mkdtempSync(join(tmpdir(), "sent-"));
  t.after(() => rmSync(made, { recursive: true, force: true }));
  return made;
}

test("one more for each press, and the file holds nothing but the number", (t) => {
  const here = folder(t);
  const file = join(here, "sent.json");
  const sent = new Sent({ file });
  assert.equal(sent.number, 0);
  sent.add();
  sent.add();
  assert.equal(sent.number, 2);
  assert.equal(readFileSync(file, "utf8"), '{"sent":2}');
  assert.deepEqual(readdirSync(here), ["sent.json"]);
  assert.equal(new Sent({ file }).number, 2); // also after a restart
});

test("a broken file never becomes a strange number", (t) => {
  const file = join(folder(t), "sent.json");
  for (const broken of ["", "{}", '{"sent":-3}', '{"sent":"many"}', '{"sent":2.7}']) {
    writeFileSync(file, broken);
    assert.ok([0, 2].includes(new Sent({ file }).number), broken);
  }
});
