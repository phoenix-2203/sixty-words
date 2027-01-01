// He lives here. This folder is copied onto the friend's own computer, and this small program runs there,
// once for every step of a visit: it reads his notes, does one thing, writes his notes, and says what he says.
//
// It has no network. The server brings him your words, and what an AI found in them.
// Everything else happens here: he counts his words, he decides what to say, and he writes his letter.

import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { uptime } from "node:os";
import { fileURLToPath } from "node:url";
import { MOST_QUESTIONS, Visit } from "./visit.js";

const here = (name) => fileURLToPath(new URL(name, import.meta.url));
const NOTES = here("notes.json");

/** What he can do, and in which parts of a visit. */
const DOES = {
  /** You told him something. He writes it down and gives back the talk, so that an AI can read it, and what he needs to know. */
  hear: [["talk", "listen"], (visit, { text }) => {
    const talks = visit.phase === "talk";
    const name = talks && visit.askedForAName && !visit.who;
    const needs = { form: talks && (name || visit.questions < MOST_QUESTIONS), question: talks && visit.wantsAnother, name, follows: talks && visit.follows, story: visit.offersMore };
    visit.hears(text);
    return { talk: visit.talk, needs };
  }],
  /** The page has asked if they are safe, and they are. He has written down their words already. */
  talk: [["talk", "listen"], (visit) => ({ talk: visit.talk })],
  /** Now he knows what the AI found, and answers. */
  answer: [["talk", "listen"], (visit, { about, question, thinks, wantsHimTo }, random) => {
    visit.learn(about);
    if (visit.phase === "listen") return void visit.thanks(random);
    // The AI has picked a question about the person that it has found. If the visit is about somebody else, it doesn't fit.
    visit.answer({ wantsHimTo, thinks, question: !about?.who || visit.who?.label === about.who.label ? question : null }, random);
  }],
  turn: [["talk"], (visit, _, random) => void visit.turn(random)],
  refuse: [["write"], (visit, { who, text }, random) => { visit.rename(who); if (text) visit.hears(text, { toHim: true }); visit.refuse(random); }],
  listen: [["talk", "write"], (visit, { who }) => { visit.rename(who); visit.listen(); }],
  keep: [["write"], (visit) => void visit.keepsItHere()],
  /** What is needed to read the message next to it. The message itself never comes here. */
  compare: [["write"], (visit) => ({ typed: visit.typed, answer: visit.plan?.answer ?? "", serious: visit.serious, silent: visit.isSilent, looked: visit.looked })],
  notice: [["write"], (visit, { who, complete }) => { visit.rename(who); visit.looksAtIt({ complete }); }],
  /** The end: all the words that he has left. */
  leave: [["write", "listen"], (visit, { who }, random) => { visit.rename(who); return { letter: visit.letter(random), who: visit.who }; }],
  look: [["talk", "write", "listen"], (visit) => ({ lines: visit.lines })],
};

/** What the page needs after a step: his new lines, if one of them is a no, how many words he has left, and what comes next. */
export const view = (visit, from = 0, refused = 0) => ({
  lines: visit.lines.slice(from).filter(({ he }) => he).map(({ he }) => he),
  refused: visit.refused > refused,
  left: visit.left,
  phase: visit.phase,
  who: visit.who,
  easy: visit.asksTheEasyOne,
  more: visit.offersMore,
  unread: visit.unread,
  afraid: visit.afraid,
  light: visit.mayJoke, // on a serious day the page is quiet too
  serious: visit.serious,
  aside: Boolean(visit.lines.findLast(({ you }) => you)?.aside), // what they typed last is between them and him
  plan: visit.plan,
});

const read = (file) => JSON.parse(readFileSync(file, "utf8"));
function write(file, value) {
  writeFileSync(`${file}.new`, JSON.stringify(value));
  renameSync(`${file}.new`, file);
}

function step(name, data) {
  // Somebody wants to see for themselves what is written down here. They get the file as it is.
  if (name === "show") return { notes: readFileSync(NOTES, "utf8"), seconds: Math.round(uptime()) };
  const visit = Visit.from(read(NOTES));
  const [parts, does] = DOES[name];
  if (!parts.includes(visit.phase)) return { no: "not-now", phase: visit.phase };
  const { length } = visit.lines;
  const { refused } = visit;
  const more = does(visit, data, () => data.dice ?? Math.random());
  write(NOTES, visit);
  return { ...view(visit, length, refused), ...more };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [name, ...pieces] = process.argv.slice(2);
  // Only plain ASCII travels between the computers, so every language comes back unchanged.
  const answer = JSON.stringify(step(name, JSON.parse(pieces.join("") || "{}")) ?? {});
  process.stdout.write(answer.replace(/[\u007f-\uffff]/g, (unit) => `\\u${unit.charCodeAt(0).toString(16).padStart(4, "0")}`));
}
