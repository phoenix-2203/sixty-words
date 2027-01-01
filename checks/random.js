// Many visitors who press everything in any order and type anything. No Fly and no AI: folders and the stand-in.
// It looks for things that must never happen, whatever people do.
//
//   node checks/random.js [how many visits] [seed] [asks]     asks: he may ask about a missing line, as in test/visits.test.js

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { LocalSprites } from "../dev/local-sprites.js";
import { PretendAi } from "../dev/pretend-ai.js";
import { Friends } from "../server/friends.js";
import { Limits } from "../server/limits.js";
import { Sent } from "../server/sent.js";
import { Mind } from "../server/mind.js";
import { Refusal, Visits } from "../server/visits.js";
import { countWords } from "../shared/words.js";

const [howMany = "500", seed = String(Date.now() % 100_000), asks = ""] = process.argv.slice(2);
const ASKS = asks === "asks";
let state = Number(seed);
const random = () => { state = (state * 1_103_515_245 + 12_345) % 2_147_483_648; return state / 2_147_483_648; };
const oneOf = (list) => list[Math.floor(random() * list.length)];

const TEXTS = ["i never thanked my aunt for the beans", "sorry", "idk", "", "   ", "write it for me", "my mum died and i never told her", "danger-self", "you idiot", "Femi", "no", "yes", "test", "i got the job", "good", "i didnt send it", "he blocked me", "<b>hi</b> \"quotes\" 'and' \\back\\slashes\\ $HOME `ls`", "أمي لا ترد على رسائلي", "👩‍👩‍👧 🎉🎉", "ẹ jọ̀ọ́, mo fẹ́ kọ sí ìyá mi", "{who} {n} {gone}", "a\nb\nc", "x".repeat(3000), "my brother and my sister ".repeat(30), "null", "0", "__proto__", "no courage", "she will be angry", "it's been so long", "my pride", "maybe a day", "no time", "nothing", "sorry i disappeared", "i'm scared of him", "he will beat me", "she will kill me", "she blocked me", "i lost her number", "do you think he will answer?"];
const NAMES = ["", "Femi", "my aunt", "nobody", "<i>", "ada(at)work", "x".repeat(200), null, undefined, 7];
const LETTERS = [undefined, "", "Ask how Femi is.", "Please ask how the brother is. Bye.", "Never ask.", "Ask how ".repeat(500), "ask how {who} is"];

const folder = mkdtempSync(join(tmpdir(), "random-"));
const sprites = new LocalSprites();
const ai = new PretendAi();
const quiet = console.error;
console.error = () => {}; // broken computers are part of this check
const ask = ai.ask.bind(ai);
ai.ask = (question) => (random() < 0.08 ? Promise.reject(new Error("busy")) : ask(question));
const run = sprites.run.bind(sprites);
sprites.run = (...what) => (random() < 0.01 ? Promise.reject(Object.assign(new Error("no answer"), { status: 503 })) : run(...what));
const visits = new Visits({
  sprites, friends: new Friends({ sprites }), mind: new Mind({ ai, readers: ["one"], guards: ["one"] }),
  limits: new Limits({ file: join(folder, "today.json"), perDay: 1e9, perBrowser: 1e9, perAddress: 1e9 }), sent: new Sent({ file: join(folder, "sent.json") }),
  awake: { hold() {}, release() {} }, places: 30, quietMinutes: 10, pollMs: 1, random, asks: ASKS,
});

const wrong = [];
const reasons = {};
const ends = {};

async function visitor(number) {
  const did = [];
  const must = (right, what) => { if (!right) wrong.push(`visit ${number}: ${what}\n  ${did.join("\n  ")}`); };
  const call = async (name, what) => {
    did.push(name);
    try { return await what(); } catch (error) {
      if (!(error instanceof Refusal)) must(false, `it broke: ${error.stack}`);
      reasons[error.reason] = (reasons[error.reason] ?? 0) + 1;
      return null;
    }
  };
  let said = 0;
  const check = (answer) => {
    if (!answer || answer.care || answer.phase === "done") return;
    for (const line of answer.lines) {
      said += countWords(line);
      must(!/\{|\}|undefined|null|NaN/u.test(line.replaceAll("{who} {n} {gone}", "")), `he said: ${line}`);
    }
    must(answer.left === 60 - said, `he has ${answer.left} words left after ${said}`);
    must(answer.left >= 10, `only ${answer.left} words are left for his letter`);
  };

  const text = oneOf(TEXTS);
  /** "Are you safe?" Most of them are, and then the same step goes on. The others leave, and the page says so. */
  const safe = async (answer, again) => {
    if (answer?.care !== "maybe") return answer;
    ends["(asked if they are safe)"] = (ends["(asked if they are safe)"] ?? 0) + 1;
    const next = random() < 0.8 ? await call("  i'm safe", again) : answer;
    must(next !== undefined && (next === answer || next?.care !== "maybe"), "asked twice if they are safe");
    return next;
  };
  const begin = { text, letter: oneOf(LETTERS) };
  const start = (more) => visits.start({ address: String(number), browser: "b" }, { ...begin, ...more });
  const first = await safe(await call(`start ${JSON.stringify(text.slice(0, 40))}`, () => start()), () => start({ safe: true }));
  if (!first) return;
  if (first.care) return void (ends.help = (ends.help ?? 0) + 1);
  check(first);
  const typed = [text];
  let phase = first.phase;
  for (let i = 0; i < 12; i++) {
    const words = oneOf(TEXTS);
    const what = oneOf(["tell", "tell", "tell", "write", "refuse", "refuse", "trick", "cant", "check", "check", "finish", "sent", "look", "sweep", "twice", "leave", "away", "proof"]);
    if (what === "sweep") { await visits.sweep(); continue; }
    if (what === "leave" && random() < 0.7) continue;
    if (what === "away") { visits.away(first.id); continue; }
    if (what === "twice") {
      const both = await Promise.all([call("tell twice", () => visits.tell(first.id, words)), call("  the second one", () => visits.tell(first.id, words))]);
      must(both.filter(Boolean).length <= 1, "two steps at the same time");
      check(both.find(Boolean));
      if (both.some((answer) => answer?.care)) return void (visits.leave(first.id), ends.help = (ends.help ?? 0) + 1);
      if (both.some(Boolean)) typed.push(words);
      phase = both.find(Boolean)?.phase ?? phase;
      continue;
    }
    if (what === "leave") { visits.leave(first.id); did.push("leave"); ends.left = (ends.left ?? 0) + 1; return; }
    const [who, message] = [oneOf(NAMES), oneOf([words, `${typed[0]} ${words}`, "sorry i disappeared"])];
    const does = (more = {}) => ({
      tell: () => visits.tell(first.id, words, more),
      write: () => visits.write(first.id),
      refuse: () => visits.refuse(first.id, who),
      trick: () => visits.refuse(first.id, who, words, more),
      sent: async () => visits.iSentIt(first.id),
      check: () => visits.check(first.id, { message, who, ...more }),
      cant: () => visits.cant(first.id, who),
      finish: () => visits.finish(first.id, { message: words, who, ...more }),
      look: () => visits.look(first.id),
      proof: () => visits.proof(first.id),
    })[what]();
    const answer = await safe(await call(`${what} ${JSON.stringify(words.slice(0, 40))}`, () => does()), () => does({ safe: true }));
    if (["tell", "trick"].includes(what) && answer) typed.push(words);
    if (!answer || what === "proof") continue;
    must(what !== "sent", "“I sent it” before the end");
    for (const line of answer.list ?? []) must(typed.some((one) => one.replace(/\s+/gu, " ").includes(line.words)), `nobody typed: ${line.words}`);
    must(!answer.missing || answer.list.some((line) => !line.there && line.words === answer.missing), `he asks about ${answer.missing}`);
    must(ASKS || !answer.missing, "he asks about a line, and he may not");
    for (const line of answer.out ?? []) must(answer.shows && typed.some((one) => one.replace(/\s+/gu, " ").includes(line)), `nobody typed what stands out: ${line}`);
    if (answer.out?.length) ends["(a line stood out)"] = (ends["(a line stood out)"] ?? 0) + 1;
    if (what === "check" && !answer.care && !answer.lines) continue; // he says nothing
    if (what === "look") { must(answer.left === 60 - said, `after a reload he has ${answer.left} words`); continue; }
    if (answer.care) return void (visits.leave(first.id), ends.help = (ends.help ?? 0) + 1);
    if (answer.phase === "done") {
      must(said + countWords(answer.letter) === 60, `${said} words said, ${countWords(answer.letter)} in the letter`);
      must(!/\{|\}|\[|\]|undefined|null/u.test(answer.letter), `his letter: ${answer.letter}`);
      ends.letter = (ends.letter ?? 0) + 1;
      return;
    }
    check(answer);
    phase = answer.phase;
  }
  visits.leave(first.id);
  ends[`stopped while: ${phase}`] = (ends[`stopped while: ${phase}`] ?? 0) + 1;
}

const start = Date.now();
let next = 0;
await Promise.all(Array.from({ length: 10 }, async () => { while (next < Number(howMany)) await visitor(++next); }));
for (let i = 0; i < 200 && sprites.computers.size; i++) { await visits.sweep(); await new Promise((resolve) => setTimeout(resolve, 20)); }
console.error = quiet;
if (sprites.computers.size) wrong.push(`${sprites.computers.size} computers were left behind`);
if (visits.status.free !== 30) wrong.push(`only ${visits.status.free} of 30 places are free again`);
rmSync(folder, { recursive: true, force: true });
console.log(`${howMany} visits, seed ${seed}, ${Math.round((Date.now() - start) / 1000)} s, ${sprites.made} computers made`);
console.log("how they ended:", ends);
console.log("refused steps:", reasons);
console.log(wrong.length ? `WRONG: ${wrong.length}\n\n${wrong.slice(0, 5).join("\n\n")}` : "nothing went wrong");
process.exit(wrong.length ? 1 : 0);
