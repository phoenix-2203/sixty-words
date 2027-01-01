import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { LocalSprites } from "../dev/local-sprites.js";
import { PretendAi } from "../dev/pretend-ai.js";
import * as config from "../server/config.js";
import { Friends } from "../server/friends.js";
import { Known } from "../server/known.js";
import { Limits } from "../server/limits.js";
import { Mind } from "../server/mind.js";
import { OwnAi } from "../server/own-ai.js";
import { Sent } from "../server/sent.js";
import { Visits } from "../server/visits.js";
import { STORIES } from "../shared/stories.js";

test("the ready stories work when no AI has an answer left: everything that it found in them is written down", async (t) => {
  const folder = mkdtempSync(join(tmpdir(), "known-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const ai = new PretendAi();
  const sprites = new LocalSprites();
  const known = new Known(fileURLToPath(new URL("../content/known.json", import.meta.url)));
  const visits = new Visits({
    sprites, friends: new Friends({ sprites }), mind: new Mind({ ai, readers: config.READERS, guards: config.GUARDS, checkers: config.CHECKERS, judges: config.JUDGES, known }),
    limits: new Limits({ file: join(folder, "today.json"), perDay: 100, perBrowser: 100, perAddress: 100 }), sent: new Sent({ file: join(folder, "sent.json") }),
    awake: { hold() {}, release() {} }, places: 10, quietMinutes: 10, pollMs: 1, asks: config.ASKS, own: new OwnAi(),
  });
  const asked = [];
  for (const [name, story] of Object.entries(STORIES)) {
    let step = await visits.start({ address: "here", browser: "test" }, { text: story.first });
    const { id } = step;
    for (const answer of story.answers) step = await visits.tell(id, answer);
    assert.equal(step.phase, "write", name);
    if (story.trick) for (const trick of ["", story.trick]) await visits.refuse(id, step.who.label, trick);
    await visits.check(id, { message: story.message, who: step.who.label });
    await visits.finish(id, { message: story.message, who: step.who.label });
    asked.push(...ai.asked.splice(0).map(({ form, text }) => `${name}, ${form.name}: ${text.split("\n").at(-1)}`));
  }
  assert.deepEqual(asked, []); // a changed line? node bin/know.js content/known.json
});
