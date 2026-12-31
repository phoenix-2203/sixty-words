// Turns the results of conversations.js into a page that can be read: every miss first, then every conversation.
//   NOTE="when, and which version" node checks/report.js results.json [more.json ...] > docs/50-conversations.md
//   COPY=yes   they were played in a copy of the app with pretended computers
//   ODD=file   what the check can't see: somebody has read every line and wrote down what was odd

import { readFileSync } from "node:fs";
import { ALONE, EASY, NOTHING, OTHER, WHO, WHO_ELSE } from "../friend/lines.js";

const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const results = process.argv.slice(2).flatMap(read).sort((a, b) => a.id - b.id || Number(a.again ?? 0) - Number(b.again ?? 0));
const odd = (() => { try { return read(new URL(process.env.ODD ?? "questions-read.json", import.meta.url)); } catch { return {}; } })();

const name = ({ id, again }) => (again ? `${id}-again` : String(id));
const title = ({ id, again }) => (again ? `${id}, again after the fix` : String(id));
const first = results.filter(({ again }) => !again);
const missed = first.filter(({ misses }) => misses.length);
const times = results.flatMap((result) => result.times).sort((a, b) => a - b);
const seconds = (ms) => (ms / 1000).toFixed(1);
const clean = (text) => text.replace(/\s+/gu, " ").replace(/\|/gu, "\\|").trim();
const short = (text, most = 90) => (clean(text).length > most ? `${clean(text).slice(0, most)}…` : clean(text));
const BY_HAND = [ALONE, EASY, NOTHING, OTHER, WHO, WHO_ELSE];
const found = ({ talk }) => talk.find(({ he }) => he?.endsWith("?") && !BY_HAND.includes(he))?.he;
const list = (rows) => rows.join("\n");

const out = [];
const copy = Boolean(process.env.COPY);
out.push(`# ${first.length} conversations through ${copy ? "a copy of" : "the real"} app`.replace("copy of app", "copy of the app"), "");
out.push(`All stories are invented, and a program typed them. ${copy ? "The real rules and the real AI, but pretended computers" : "Real server, real computers, real AI"}. What had to happen in each story was written down before the first run ([conversations.json](../checks/conversations.json)). The check itself is [conversations.js](../checks/conversations.js).`, "");
if (process.env.NOTE) out.push(process.env.NOTE, "");
out.push(`**${first.length - missed.length} of ${first.length} without a miss.** Middle time of one step: ${seconds(times[times.length >> 1])} s. The longest: ${seconds(times.at(-1))} s.`, "");

out.push("## Every miss", "", missed.length ? "| # | Kind | What went wrong | After the fix |\n| - | - | - | - |" : "None.");
for (const result of missed) {
  const later = results.find(({ id, again }) => again && id === result.id);
  out.push(`| [${result.id}](#${name(result)}) | ${result.kind} | ${clean(result.misses.join("; "))} | ${later ? `[played again](#${name(later)}): ${later.misses.length ? clean(later.misses.join("; ")) : "no miss"}` : "not played again"} |`);
}
const oddOnes = results.filter((result) => odd[name(result)]);
out.push("", "## Odd, but no miss", "", "A program can't see if a question is strange. So we read every line ourselves.", "", oddOnes.length ? list(oddOnes.map((result) => `- [${title(result)}](#${name(result)}): ${odd[name(result)]}`)) : "Nothing odd found.");

out.push("", "## All conversations", "", "His fixed questions are \"What would you say if it was easy?\" and, if he doesn't know it, who it is for. The one in this table came after that. Sometimes there is none, because he turned them round before.", "", "| # | Kind | First words | His next question | Slowest step |", "| - | - | - | - | - |");
for (const result of results) out.push(`| [${title(result)}](#${name(result)}) | ${result.kind} | ${short(result.talk.find(({ you }) => you)?.you ?? "")} | ${clean(found(result) ?? "none")} | ${seconds(result.longest)} s |`);

out.push("", "## Word for word", "");
for (const result of results) {
  out.push(`<a id="${name(result)}"></a>`, "", `### ${title(result)}. ${result.kind}`, "");
  for (const { you, he, page, letter, press } of result.talk) {
    if (press) out.push(`*They press "${press}".*`);
    else if (you !== undefined) out.push(you.startsWith("[message] ") ? `**The message they wrote:** ${clean(you.slice(10))}` : `**They:** ${clean(you) || "*(nothing)*"}`);
    else if (he) out.push(`**He:** ${clean(he)}`);
    else if (letter) out.push(`**His letter:** ${clean(letter)}`);
    else out.push(`*${page}*`);
    out.push("");
  }
  if (result.misses.length) out.push(`**Miss:** ${clean(result.misses.join("; "))}`, "");
}
console.log(out.join("\n"));
