// The visitor's way through the game: the first page, the desk, the letter, the goodbye, the envelope.

import { countWords, SHEET } from "../shared/words.js";
import * as api from "./api.js";
import { Replay } from "./replay.js";
import { Screen } from "./screen.js";
import { Sheet, wait } from "./sheet.js";
import { Voice } from "./voice.js";

const $ = (id) => document.getElementById(id);
const touch = matchMedia("(hover: none)").matches;

const MIDNIGHT = "The desk opens again at midnight UTC.";
const CLOSED = "The desk is closed now, so nobody can sit down. The replay below shows one whole play.";
const SENTENCES = {
  busy: "Both desks are taken right now. Watch the replay for a moment. You can start as soon as one is free.",
  day: `All of today's plays are used up. ${MIDNIGHT} The replay below shows one whole play.`,
  visitor: `That was your last play for today. ${MIDNIGHT}`,
  closed: CLOSED,
  offline: CLOSED,
  trouble: "His computer did not start. Please try again in a minute.",
  cleared: "Your desk was given to the next person, and his computer is deleted.",
  "one-moment": "One moment, please.",
  "no-answer": "His computer did not answer. Please try that again.",
  "still-here": "His computer is not deleted yet. Please press Goodbye once more.",
};

const REFUSED = {
  "too-long": () => "That is too long for this small computer.",
  sign: () => "This computer only reads letters, numbers, dots, dashes and spaces.",
  ls: () => "ls works alone, or as ls -a.",
  "one-name": (line) => `${line.split(" ")[0]} needs one name after it.`,
  "no-file": () => "There is nothing here with that name.",
  tar: (line) => (/^tar( [^\s-]\S*)?$/.test(line) ? "tar needs one more word, so that it knows what to do." : "tar does not know that. It needs what to do, and then a name."),
  program: () => "This computer knows five commands. You can see them below.",
};

const READING_MS = 3_200; // long enough to read the line before the desk
const QUIET_MS = 3_500; // after "He's gone." there is nothing else for a moment

const COMMANDS = ["ls", "ls -a", "file", "cat", "tar"];
const PROGRAMS = new Set(["ls", "file", "cat", "tar"]);

const sheet = new Sheet($("sheet"), { count: (left) => `${left} of his ${SHEET} words left` });
const voice = new Voice($("voice"));
const screen = new Screen($("screen"));
const mySheet = new Sheet($("my-sheet"), { count: (left) => (left < 0 ? `${-left} too many` : `${left} spaces left`) });

let play = null;
let replay = null;
let names = new Set();
let quietTimer, stuckTimer, waitTimer;

// ---- small helpers ----

const parts = [...document.querySelectorAll("[data-part]")];
function show(name) {
  for (const part of parts) part.hidden = part.dataset.part !== name;
  for (const word of document.querySelectorAll(".flying")) word.remove();
  document.body.dataset.part = name;
  scrollTo(0, 0);
  if (name !== "first") parts.find((part) => part.dataset.part === name).querySelector("h2").focus();
}

function say(id, text) {
  $(id).textContent = text ?? "";
  $(id).hidden = !text;
}

const keep = {
  get(key) { try { return sessionStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { value === null ? sessionStorage.removeItem(key) : sessionStorage.setItem(key, value); } catch { /* a private window: a reload just starts again */ } },
};

/** A random number that this browser keeps, only to count plays per day. */
function browserNumber() {
  try {
    const number = localStorage.getItem("browser") ?? crypto.randomUUID();
    localStorage.setItem("browser", number);
    return number;
  } catch {
    return "";
  }
}

/** Does one thing with the server. Buttons wait meanwhile, and a problem gets a plain sentence. */
async function doing(buttons, action) {
  say("trouble");
  for (const button of buttons) button.disabled = true;
  try {
    const answer = await action();
    if (answer?.care) stopKindly();
    return answer?.care ? null : answer;
  } catch (error) {
    if (!error.reason) throw error;
    if (error.reason === "cleared") leave();
    say(play ? "trouble" : "notice", SENTENCES[error.reason] ?? SENTENCES.trouble);
    if (!play) show("first");
    return null;
  } finally {
    for (const button of buttons) button.disabled = false;
  }
}

function leave() {
  play = null;
  keep.set("play", null);
  for (const timer of [quietTimer, stuckTimer]) clearTimeout(timer);
  $("quiet").hidden = true;
}

function stopKindly() {
  leave();
  show("care");
}

// ---- the first page ----

async function first() {
  show("first");
  const state = await api.status().catch(() => ({ open: false, reason: "offline" }));
  ready(state);
}

function ready({ open, reason }) {
  $("start").disabled = !open;
  say("notice", open ? "" : SENTENCES[reason]);
  clearTimeout(waitTimer);
  if (reason === "busy") lookAgain(40);
}

/** Looks every 15 seconds if a desk is free, but not for ever: that would keep the server awake. */
function lookAgain(times) {
  waitTimer = setTimeout(async () => {
    if (play || document.hidden) return lookAgain(times);
    const state = await api.status().catch(() => null);
    if (state && state.reason !== "busy") ready(state);
    else if (times > 1) lookAgain(times - 1);
  }, 15_000);
}

$("start").addEventListener("click", start);

async function start() {
  if (api.isCopy) return void location.assign(`${api.LIVE}/?start`);
  replay?.stop();
  show("before"); // who he is, while his computer is being made
  const [answer] = await Promise.all([doing([$("start")], () => api.start(browserNumber())), wait(READING_MS)]);
  if (!answer) return;
  play = api.play(answer.id);
  keep.set("play", answer.id);
  sitDown(answer);
  update(answer);
  awake();
}

// ---- the desk ----

function sitDown({ left, question }) {
  names = new Set();
  sheet.reset(left);
  voice.clear();
  screen.clear();
  $("line").value = "";
  $("names").hidden = true;
  $("computer").hidden = false;
  $("goodbye-box").hidden = true;
  document.querySelector("#desk h2").textContent = "He left you a parcel. Open it.";
  if (question === "waiting") voice.prepare(["Who helped you once?"]).forEach((word) => word.removeAttribute("data-waiting"));
  listening(question === "waiting");
  screen.answers("This was his computer. It only does what you type.");
  show("desk");
  if (!touch) $("line").focus();
}

function update({ mostAnAskCanCost }) {
  $("cost").textContent = mostAnAskCanCost ? `This can cost up to ${mostAnAskCanCost} of his words.` : "He is keeping his last words for your letter. Now he only points, and that is free.";
}

/** While he waits for an answer, the place to answer takes the place of the button. */
function listening(yes) {
  $("question").hidden = !yes;
  $("ask-box").hidden = yes;
}

function busyButtons() {
  return [...$("computer").querySelectorAll("button"), $("ask")];
}

/** Every time the visitor does something, the quiet clocks start again. */
function awake() {
  clearTimeout(quietTimer);
  clearTimeout(stuckTimer);
  $("quiet").hidden = true;
  if (!play) return;
  quietTimer = setTimeout(() => { $("quiet").hidden = false; $("still-here").focus(); }, 9 * 60_000);
  stuckTimer = setTimeout(almostSpeaks, 25_000);
}

let lastAlmost = 0;
async function almostSpeaks() {
  if (!play || $("ask-box").hidden || $("ask").disabled || Date.now() - lastAlmost < 40_000) return;
  lastAlmost = Date.now();
  sheet.stir();
  await voice.almost();
}

function button(text, action) {
  const made = Object.assign(document.createElement("button"), { type: "button", textContent: text });
  made.addEventListener("click", action);
  return made;
}

/** Tapping builds the line: a command first, then a name. */
function tapCommand(command) {
  $("line").value = command === "ls" || command === "ls -a" ? command : `${command} `;
  if (!touch) $("line").focus();
}

function tapName(name) {
  const line = $("line").value.trim();
  const words = line.split(/\s+/);
  const needsName = /^(file|cat|tar|tar -\w+)$/.test(line) || (words.length > 1 && names.has(words.at(-1)));
  $("line").value = needsName ? `${names.has(words.at(-1)) ? words.slice(0, -1).join(" ") : line} ${name}` : name;
  if (!touch) $("line").focus();
}

$("commands").append(...COMMANDS.map((command) => button(command, () => tapCommand(command))));

function noticeNames(output) {
  for (const name of output.split("\n")) if (/^\.?[a-z]+\.?[a-z]*$/.test(name) && !names.has(name)) names.add(name);
  $("names").replaceChildren(...[...names].map((name) => button(name, () => tapName(name))));
  $("names").hidden = names.size === 0;
}

$("type").addEventListener("submit", async (event) => {
  event.preventDefault();
  // Phones like to start a line with a capital letter. The computer does not.
  const line = $("line").value.trim().replace(/^\S+/, (program) => (PROGRAMS.has(program.toLowerCase()) ? program.toLowerCase() : program));
  if (!line) return;
  awake();
  $("line").value = "";
  screen.typed(line);
  const answer = await doing(busyButtons(), () => play.run(line));
  if (!answer) return;
  if (answer.refused) {
    screen.refuses((REFUSED[answer.refused] ?? REFUSED.program)(line));
    almostSpeaks();
  } else {
    screen.answers(answer.output);
    if (/^ls( -a)?$/.test(line)) noticeNames(answer.output);
  }
  if (answer.phase === "opened") return readLetter(answer);
  if (!touch) $("line").focus();
});

$("ask").addEventListener("click", async () => {
  awake();
  const answer = await doing(busyButtons(), () => play.ask());
  if (!answer) return;
  if (answer.points) {
    voice.aside(`He points at the screen: ${answer.points}`);
    return;
  }
  $("ask").disabled = true;
  await sheet.take(voice.prepare(answer.said));
  $("ask").disabled = false;
  update(answer);
  if (answer.question === "waiting") {
    listening(true);
    if (!touch) $("answer").focus();
  }
});

// Tapping a command that he said writes it into the line.
$("voice").addEventListener("click", ({ target }) => {
  if (target.matches("code")) $("line").value = [...target.parentElement.querySelectorAll("code")].map((word) => word.textContent).join(" ");
});

async function answerHim(text) {
  awake();
  const [yes, no] = [$("question").querySelector("[type=submit]"), $("skip")];
  const answer = await doing([yes, no], () => play.reply(text));
  if (!answer) return;
  listening(false);
  $("answer").value = "";
  voice.aside(text ? "He nods. He is saving his words." : "He nods. That is fine.");
  if (!touch) $("line").focus();
}
$("question").addEventListener("submit", (event) => { event.preventDefault(); answerHim($("answer").value.trim()); });
$("skip").addEventListener("click", () => answerHim(""));

$("still-here").addEventListener("click", async () => {
  awake();
  await doing([], () => play.stay());
});

// ---- the letter and the goodbye ----

async function readLetter({ letter }, pace) {
  $("question").hidden = $("computer").hidden = $("ask-box").hidden = true;
  document.querySelector("#desk h2").textContent = "The parcel is open. This is for you.";
  awake();
  if (!letter) {
    voice.aside("He is writing.");
    const rest = sheet.writing();
    const answer = await doing([], () => play.letter());
    rest();
    if (!answer) return;
    letter = answer.letter;
  }
  voice.clear();
  await sheet.fill(letter, pace);
  $("goodbye-box").hidden = false;
  $("goodbye").focus();
}

$("goodbye").addEventListener("click", async () => {
  awake();
  $("goodbye-note").textContent = "Deleting his computer…";
  const answer = await doing([$("goodbye")], () => play.goodbye());
  $("goodbye-note").textContent = "This deletes his computer. He can't come back.";
  if (answer) ending(answer.proof);
});

/** "He's gone." and nothing else. Then the empty desk, with the envelope. */
async function ending(proof) {
  awake();
  const text = proof
    ? `Proof: his computer was ${proof.name}. We deleted it and asked Fly for it again. Fly answered ${proof.answer}, not found.`
    : "Proof: we deleted his computer and asked Fly for it again. Fly answered 404, not found.";
  for (const place of document.querySelectorAll(".proof")) place.textContent = text;
  $("empty-desk").hidden = true;
  show("gone");
  await wait(QUIET_MS);
  $("empty-desk").hidden = false;
}

// ---- the envelope ----

$("open-envelope").addEventListener("click", async () => {
  awake();
  const answer = await doing([$("open-envelope")], () => play.envelope());
  if (!answer) return;
  $("envelope-text").textContent = answer.text;
  $("by-person").hidden = !answer.byPerson;
  show("envelope");
});

$("my-turn").addEventListener("click", () => {
  awake();
  $("mine").value = "";
  mySheet.mirror("");
  show("write");
});

$("mine").addEventListener("input", () => {
  mySheet.mirror($("mine").value);
  say("mine-problem");
});

const PROBLEMS = { empty: "There are no words in it yet.", "too-long": `Sixty words is all there is. Please take some out.`, link: "Please leave out links and addresses.", full: "There are too many envelopes waiting. Please try again tomorrow." };

$("leave").addEventListener("submit", async (event) => {
  event.preventDefault();
  awake();
  const text = $("mine").value;
  if (countWords(text) > SHEET) return say("mine-problem", PROBLEMS["too-long"]);
  try {
    const answer = await play.leave(text);
    if (answer.care) return stopKindly();
    finish("A person will read it first. If it is chosen, someone who sits here later will find it.");
  } catch (error) {
    say("mine-problem", PROBLEMS[error.reason] ?? SENTENCES[error.reason] ?? SENTENCES.trouble);
  }
});

$("no-thanks").addEventListener("click", () => finish("The desk is ready for the next person."));

function finish(text) {
  leave();
  $("end-text").textContent = text;
  show("end");
}

$("again").addEventListener("click", first);

// ---- beginning ----

addEventListener("pagehide", () => play?.away());
document.addEventListener("keydown", (event) => { if (play && !event.repeat) awake(); });

async function begin() {
  const recording = await fetch("replay.json").then((response) => response.json()).catch(() => null);
  if (recording) replay = new Replay({ place: $("replay-desk"), button: $("replay-button"), recording });

  // After a reload the visitor comes back to the same desk.
  const id = keep.get("play");
  const seat = id && (await api.play(id).look().catch(() => null));
  if (!seat || !["playing", "opened", "leaving", "gone"].includes(seat.phase)) {
    keep.set("play", null);
    await first();
    if (new URLSearchParams(location.search).has("start")) {
      history.replaceState(null, "", location.pathname);
      if (!$("start").disabled) start();
    }
    return;
  }
  replay?.stop();
  play = api.play(id);
  if (seat.phase === "gone") return ending();
  sitDown(seat);
  update(seat);
  awake();
  if (seat.phase !== "playing") return readLetter(seat, seat.letter ? () => {} : undefined);
}

begin();
