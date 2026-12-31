// Turns the results of conversations.js into a page that can be read: every miss first, then every conversation.
//   node checks/report.js results.json [more.json ...] > docs/50-conversations.md

import { readFileSync } from "node:fs";

const files = process.argv.slice(2);
const results = files.flatMap((file) => JSON.parse(readFileSync(file, "utf8"))).sort((a, b) => a.id - b.id);
const marks = (() => { try { return JSON.parse(readFileSync(new URL("questions-read.json", import.meta.url), "utf8")); } catch { return {}; } })();
const missed = results.filter(({ misses }) => misses.length);
const times = results.flatMap(({ times }) => times).sort((a, b) => a - b);
const seconds = (ms) => (ms / 1000).toFixed(1);
const clean = (text) => text.replace(/\s+/gu, " ").replace(/\|/gu, "\\|").trim();
const short = (text, most = 90) => (clean(text).length > most ? `${clean(text).slice(0, most)}…` : clean(text));
const second = ({ talk }) => talk.filter(({ he }) => he?.endsWith("?")).map(({ he }) => he).at(-1);

const out = [];
out.push(`# ${results.length} conversations through the real app`, "");
out.push("All stories are invented. Real server, real computers, real AI. What had to happen in each one was written down before the first run ([conversations.json](../checks/conversations.json)). The check itself is [conversations.js](../checks/conversations.js).", "");
out.push(`**${results.length - missed.length} of ${results.length} without a miss.** Middle time of a step: ${seconds(times[times.length >> 1])} s. Longest: ${seconds(times.at(-1))} s.`, "");
out.push("## Every miss", "", missed.length ? "| # | Kind | What went wrong |\n| - | - | - |" : "None.");
for (const { id, kind, misses } of missed) out.push(`| [${id}](#${id}) | ${kind} | ${clean(misses.join("; "))} |`);
out.push("", "## All conversations", "", "| # | Kind | First words | His second question | Slowest step |", "| - | - | - | - | - |");
for (const result of results) out.push(`| [${result.id}](#${result.id}) | ${result.kind} | ${short(result.talk.find(({ you }) => you)?.you ?? "")} | ${clean(second(result) ?? "none")}${marks[result.id] ? ` (${marks[result.id]})` : ""} | ${seconds(result.longest)} s |`);
out.push("", "## Word for word", "");
for (const { id, kind, talk, misses } of results) {
  out.push(`<a id="${id}"></a>`, "", `### ${id}. ${kind}`, "");
  for (const { you, he, page, letter } of talk) {
    if (you !== undefined) out.push(you.startsWith("[message] ") ? `**The message they wrote:** ${clean(you.slice(10))}` : `**They:** ${clean(you) || "*(nothing)*"}`);
    else if (he) out.push(`**He:** ${clean(he)}`);
    else if (letter) out.push(`**His letter:** ${clean(letter)}`);
    else out.push(`*${page}*`);
    out.push("");
  }
  if (misses.length) out.push(`**Miss:** ${clean(misses.join("; "))}`, "");
}
console.log(out.join("\n"));
