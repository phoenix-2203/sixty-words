import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { Limits } from "../server/limits.js";

function limits(t, options = {}) {
  const folder = mkdtempSync(join(tmpdir(), "limits-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const file = join(folder, "data", "today.json");
  let date = "2027-01-01";
  const make = () => new Limits({ file, perDay: 5, perBrowser: 2, perAddress: 3, today: () => date, ...options });
  return { make, file, tomorrow: () => { date = "2027-01-02"; } };
}

test("one browser, one address and the whole day each have a limit", (t) => {
  const day = limits(t).make();
  assert.deepEqual(["a", "a", "a"].map((browser) => day.take({ address: "1.1.1.1", browser })), [null, null, "visitor"]);
  assert.deepEqual(["b", "c"].map((browser) => day.take({ address: "1.1.1.1", browser })), [null, "visitor"]);
  assert.deepEqual(["d", "e", "f"].map((browser) => day.take({ address: "2.2.2.2", browser })), [null, null, "day"]);
  assert.equal(day.leftToday, 0);
});

test("a restart does not reset the day, but the next day does", (t) => {
  const { make, tomorrow } = limits(t);
  const visitor = { address: "1.1.1.1", browser: "a" };
  make().take(visitor);
  make().take(visitor);
  assert.equal(make().take(visitor), "visitor");
  tomorrow();
  assert.equal(make().take(visitor), null);
  assert.equal(make().leftToday, 4);
});

test("a play that never started is given back", (t) => {
  const day = limits(t, { perBrowser: 1 }).make();
  const visitor = { address: "1.1.1.1", browser: "a" };
  day.take(visitor);
  day.giveBack(visitor);
  assert.equal(day.take(visitor), null);
});

test("no address is ever written down", (t) => {
  const { make, file } = limits(t);
  make().take({ address: "203.0.113.77", browser: "my-browser" });
  assert.doesNotMatch(readFileSync(file, "utf8"), /203\.0\.113\.77|my-browser/);
});
