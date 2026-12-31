// Plays the three ready stories on the real page's server and writes down what really happened (public/runs.js).
//   node bin/runs.js https://sixty-front-catao.sprites.app

import { writeFileSync } from "node:fs";
import { addTo } from "../shared/add.js";
import { whoIn } from "../shared/hello.js";
import { STORIES } from "../shared/stories.js";

const address = process.argv[2];
const file = new URL("../public/runs.js", import.meta.url);
const call = async (path, body) => {
  const answer = await fetch(`${address}/api${path}`, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {});
  if (!answer.ok) throw new Error(`${path.replace(/[\da-f-]{36}/u, ":id")} answered ${answer.status}: ${await answer.text()}`);
  return answer.json();
};

const runs = {};
/** From the message to the last page. */
async function ends(id, steps, visit, message, who) {
  steps.push({ message });
  const { list, lines = [], left = steps.findLast((step) => step.he).left, missing = "" } = await call(`${visit}/check`, { message, who });
  steps.push({ done: { list, lines, left, missing } });
  const end = await call(`${visit}/finish`, { message: missing ? addTo(message, missing) : message, who });
  const { proof } = await call(`${visit}/proof`);
  if (!proof) throw new Error(`${id}: nobody has confirmed that his computer is gone`);
  steps.push({ end: { name: end.who?.label ?? who, letter: end.letter, seconds: proof.seconds } }, { next: end.who ?? whoIn(end.letter) });
  runs[id] = steps;
  console.log(id, "seen:", list.length, "missing:", missing || "-", "gone after", proof.seconds, "s");
}

for (const [id, story] of Object.entries(STORIES)) {
  const steps = [];
  const he = ({ lines, left, phase, who }) => steps.push({ he: lines, left, ...(phase === "write" && { who }) });
  const you = (text) => steps.push({ you: text });
  you(story.first);
  let answer = await call("/visits", { text: story.first, letter: "", browser: "runs", test: true });
  const visit = `/visits/${answer.id}`;
  he(answer);
  for (const text of story.answers) {
    if (answer.phase !== "talk") break;
    you(text);
    he(answer = await call(`${visit}/tell`, { text }));
  }
  if (answer.phase !== "write") throw new Error(`${id}: he is still talking`);
  const who = answer.who?.label ?? "";
  for (let i = 0; i < { owe: 1, thanks: 0, write: 3 }[id]; i++) {
    steps.push({ press: "refuse" });
    he(await call(`${visit}/refuse`, { who, text: "" }));
  }
  await ends(id, steps, visit, story.message, who);
}

// Three days later: Femi has answered, and the next friend has the letter from the first visit.
const { later } = STORIES.owe;
const { letter } = runs.owe.find((step) => step.end).end;
const back = await call("/visits", { text: later.answer, letter, answered: true, browser: "runs", test: true });
if (!back.asked) throw new Error("later: he has not noticed the question");
await ends("later", [{ hello: back.who }, { you: later.answer }, { he: back.lines.slice(1), left: back.left, who: back.who, asked: back.asked }], `/visits/${back.id}`, later.message, back.who.label);

const day = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lagos" });
writeFileSync(file, `// Real visits, written down word for word by bin/runs.js: what the example's visitor typed, what he said, how many
// words he had left, and how long it took until his computer was gone. "Watch one first" plays one of them,
// and the ready stories play them if nobody can come.

export const DAY = ${JSON.stringify(day)};
export const RUNS = ${JSON.stringify(runs, null, 1)};
`);
