// Writes down once what the AI finds in the three ready stories. Runs only on the Sprite called sixty-front:
//   node bin/know.js content/known.json          all three, about 15 answers of the AI
//   node bin/know.js content/known.json owe      only one, and the others stay as they are. "later": Femi has answered
// It plays each story with the real code and the real AI, and with computers that are only folders.

import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { LocalSprites } from "../dev/local-sprites.js";
import * as config from "../server/config.js";
import { Friends } from "../server/friends.js";
import { Groq } from "../server/groq.js";
import { keyOf } from "../server/known.js";
import { Limits } from "../server/limits.js";
import { Mind } from "../server/mind.js";
import { Sent } from "../server/sent.js";
import { Visits } from "../server/visits.js";
import { STORIES } from "../shared/stories.js";

const groq = new Groq();
const known = JSON.parse(readFileSync(process.argv[2], "utf8"));
const ai = {
  canAsk: (model) => groq.canAsk(model),
  async ask(question) {
    const answer = await groq.ask(question);
    known[keyOf(question)] = { form: question.form.name, model: question.model, day: new Date().toISOString().slice(0, 10), answer };
    return answer;
  },
};
const folder = mkdtempSync(join(tmpdir(), "know-"));
const sprites = new LocalSprites();
const visits = new Visits({
  sprites, friends: new Friends({ sprites }), mind: new Mind({ ai, readers: config.READERS, guards: config.GUARDS, checkers: config.CHECKERS }),
  limits: new Limits({ file: join(folder, "today.json"), perDay: 100, perBrowser: 100, perAddress: 100 }), sent: new Sent({ file: join(folder, "sent.json") }),
  awake: { hold() {}, release() {} }, places: 10, quietMinutes: 10,
});

for (const [id, story] of Object.entries(STORIES).filter(([name]) => !process.argv[3] || name === process.argv[3])) {
  const said = [];
  let step = await visits.start({ address: "here", browser: "know" }, { text: story.first, test: true });
  const visit = step.id;
  for (const answer of story.answers) {
    said.push(...step.lines ?? []);
    if (step.phase !== "talk") break;
    step = await visits.tell(visit, answer);
  }
  said.push(...step.lines ?? []);
  const seen = await visits.check(visit, { message: story.message, who: step.who?.label ?? "" });
  console.log(id, JSON.stringify({ said, phase: step.phase, who: step.who, care: step.care, seen: seen.list, lines: seen.lines }));
}
if (["later", undefined].includes(process.argv[3])) {
  const { answer, message } = STORIES.owe.later;
  const { id, asked, lines, care } = await visits.start({ address: "here", browser: "know" }, { text: answer, letter: "Ask how Femi is.", answered: true, test: true });
  console.log("later", JSON.stringify({ asked, lines, care, seen: care ? null : await visits.check(id, { message, who: "Femi" }) }));
}
console.log(JSON.stringify(groq.limits));
writeFileSync(process.argv[2], `${JSON.stringify(known, null, 1)}\n`);
process.exit(0);
