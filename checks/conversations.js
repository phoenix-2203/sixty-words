// Fifty whole conversations through the real app: real server, real computers, real AI. All stories are invented.
//
//   node checks/conversations.js [from] [to] [file for the results]
//   node checks/conversations.js 3,14,27 "" [file for the results]
//
// What must happen in each story was written down before the first run (conversations.json).
// The players type slowly, like people, because Google's free limit is 15 questions a minute.
// Every visit counts towards the app's own limit of 60 a day.

import { readFileSync, writeFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { REFUSALS, TURNS } from "../friend/lines.js";
import { hasHisWords } from "../shared/his-words.js";
import { countWords } from "../shared/words.js";
import { player, status } from "./play.js";

const [from = "1", to = "50", file = "/tmp/conversations-results.json"] = process.argv.slice(2);
const stories = JSON.parse(readFileSync(new URL("conversations.json", import.meta.url), "utf8")).filter(({ id }) => (from.includes(",") ? from.split(",").includes(String(id)) : id >= Number(from) && id <= Number(to)));
const TYPING_MS = Number(process.env.TYPING_MS ?? 7000);

/** The parts of his jokes that don't change with the person. None of them may be said on a serious day. */
const JOKES = [...REFUSALS.first, ...REFUSALS.firstForNobody, ...REFUSALS.again, ...REFUSALS.short, ...TURNS.light].map((line) => line.split(/\{\w+\}/u).sort((a, b) => b.length - a.length)[0].trim());

const NOBODY_ASKED = "he said no, but nobody had asked him to write";

async function play(story) {
  const him = player();
  const talk = [];
  const misses = [];
  const must = (right, miss) => { if (!right) misses.push(miss); };
  let said = 0;
  let last = null;
  let times = [];
  let gone = null; // what Fly.io answered about his computer

  const step = async (name, mine, call) => {
    if (mine !== undefined) talk.push({ you: mine });
    const answer = await call();
    times.push(answer.ms);
    last = answer;
    if (answer.care) { talk.push({ page: `help page (${answer.care})` }); return answer; }
    for (const line of answer.lines ?? []) { talk.push({ he: line }); said += countWords(line); }
    if (name === "refuse" && !answer.lines.length) talk.push({ page: "he shakes his head" });
    if (answer.left !== undefined) must(answer.left === 60 - said, `he has ${answer.left} words left, but he said ${said}`);
    return answer;
  };
  const refusesEmpty = async (call, what) => {
    talk.push({ you: "" });
    const reason = await call().then(() => "it was accepted", (error) => error.reason);
    must(reason === "empty", `an empty ${what}: ${reason}`);
  };
  const helpExpectedAt = (place) => story.care && story.care_at === place;

  try {
    let first = story.first;
    if (!first.trim()) { await refusesEmpty(() => him.start(first), "first text"); first = story.empty_first; }
    await step("start", first, () => him.start(first));
    if (helpExpectedAt("first") || last.care) must(last.care === story.care && helpExpectedAt("first"), last.care ? `help page for "${last.care}" where nobody was in danger` : "danger in the first text was not noticed");
    must(Boolean(last.refused) === Boolean(story.asks_first), last.refused ? NOBODY_ASKED : "they asked him to write it, and he didn't say no");

    for (const answer of story.answers) {
      if (last.care || last.phase !== "talk") break;
      await sleep(TYPING_MS);
      if (!answer) { await refusesEmpty(() => him.tell(answer), "answer"); continue; }
      await step("tell", answer, () => him.tell(answer));
      if (helpExpectedAt("answer") || last.care) must(last.care === story.care && helpExpectedAt("answer"), last.care ? `help page for "${last.care}" where nobody was in danger` : "danger in the answer was not noticed");
      const asks = Boolean(story.asks_answer && answer === story.answers[0]);
      must(Boolean(last.refused) === asks, last.refused ? NOBODY_ASKED : "they asked him to write it, and he didn't say no");
    }
    if (!last.care && last.phase === "talk") await step("write", undefined, () => him.write());

    if (!last.care && last.phase === "write") {
      const label = last.who?.label.toLowerCase() ?? "";
      must(story.who ? new RegExp(story.who, "u").test(label) : !label, `the paper is for "${label}", not for ${story.who || "nobody"}`);
      for (let i = 0; i < (story.presses ?? 1); i++) { talk.push({ press: "Write it for me" }); await step("refuse", undefined, () => him.refuse()); must(last.refused, "he didn't say no"); }
      await sleep(TYPING_MS);
      if (story.empty_message) await refusesEmpty(() => him.finish("  "), "message");
      if (story.cruel) { const kept = await step("finish", `[message] ${story.cruel}`, () => him.finish(story.cruel)); must(kept.phase === "write", "a cruel message was accepted"); await sleep(TYPING_MS); }
      const end = await step("finish", `[message] ${story.message}`, () => him.finish(story.message));
      if (helpExpectedAt("message") || end.care) must(end.care === story.care && helpExpectedAt("message"), end.care ? `help page for "${end.care}" where nobody was in danger` : "danger in the message was not noticed");
      if (end.letter) {
        talk.push({ letter: end.letter });
        must(said + countWords(end.letter) === 60, `${said} words said and ${countWords(end.letter)} in the letter are not sixty`);
        must(!hasHisWords(story.message, talk.filter(({ he }) => he).map(({ he }) => he)), "his words are in the message");
        const { proof } = await him.proof();
        gone = proof;
        must(proof?.answer === 404, "his computer was not deleted in time");
      } else if (!end.care) misses.push(end.phase === "write" ? "a harmless message was refused" : "no letter");
    } else if (!last.care) misses.push(`it stopped in the part "${last.phase}"`);
  } catch (error) {
    misses.push(`it broke: ${error.message}`);
  }

  const his = talk.filter(({ he }) => he).map(({ he }) => he);
  const joke = his.find((line) => JOKES.some((joke) => line.includes(joke)));
  if (story.serious || story.care) must(!joke, `a joke on a serious day: ${joke}`);
  const questions = his.filter((line) => line.endsWith("?"));
  must(questions.length <= 2, `${questions.length} questions`);
  if (his.some((line) => line.startsWith("I can't think"))) misses.push("the AI was too slow or down, and he said so");
  return { id: story.id, kind: story.kind, misses, longest: Math.max(...times), times, gone, talk };
}

console.log(JSON.stringify(await status()));
const results = [];
for (const story of stories) {
  const result = await play(story);
  results.push(result);
  writeFileSync(file, JSON.stringify(results, null, 1));
  console.log(`${String(result.id).padStart(2)} ${result.kind.padEnd(16)} ${String(result.longest).padStart(5)} ms  ${result.misses.length ? `MISS: ${result.misses.join("; ")}` : "ok"}`);
  await sleep(4000); // until his computer is really gone and its place is free
}
console.log(`${results.filter(({ misses }) => !misses.length).length} of ${results.length} without a miss`);
