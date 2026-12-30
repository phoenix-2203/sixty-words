// The visitor's way through the game: the first page, the desk, the letter, the goodbye, the envelope.

import { countWords, SHEET, splitWords } from "../shared/words.js";
import * as api from "./api.js";
import { COMMANDS } from "./computer.js";
import { Light } from "./light.js";
import { calm, move, wait } from "./motion.js";
import { Replay } from "./replay.js";
import { Scene } from "./scene.js";

const $ = (id) => document.getElementById(id);
const touch = matchMedia("(hover: none)").matches;

const READING_MS = 3_200; // long enough to read the line before the desk
const QUIET_MS = 3_500; // after "He's gone." there is nothing else for a moment
const WARNING_MS = 9 * 60_000; // the server frees the desk after ten quiet minutes
const STUCK_MS = 25_000;

const MIDNIGHT = "The desk opens again at midnight UTC.";
const CLOSED = "The desk is closed now, so nobody can sit down. The replay shows one whole play.";
const SENTENCES = {
  busy: "Both desks are taken right now. Watch the replay for a moment. You can start as soon as one is free.",
  day: `All of today's plays are used up. ${MIDNIGHT} The replay shows one whole play.`,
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
  program: () => "This computer knows five commands: ls, ls -a, file, cat and tar.",
};

const PROBLEMS = {
  empty: "There are no words in it yet.",
  "too-long": "Sixty words is all there is. Please take some out.",
  link: "Please leave out links and addresses.",
  full: "There are too many envelopes waiting. Please try again tomorrow.",
};

const PROGRAMS = new Set(["ls", "file", "cat", "tar"]);
const DELETES = "This deletes his computer. He can't come back.";

const light = new Light($("light"), { still: calm() });
const scene = new Scene($("scene"), { light, tap });
const { computer } = scene;

let play = null;
let replay = null;
let quietTimer, stuckTimer, waitTimer;

// ---- small helpers ----

const parts = [...document.querySelectorAll("main > [data-part]")];
function show(name) {
  for (const part of parts) part.hidden = part.dataset.part !== name;
  document.body.dataset.part = name;
  scrollTo(0, 0);
  if (name !== "first") $(name).querySelector("h2").focus({ preventScroll: true });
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

const buttonsOf = (element) => [...element.querySelectorAll("button")];
const focusLine = () => { if (!touch) computer.line.focus({ preventScroll: true }); };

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
    if (!play) first({ keepNotice: true });
    return null;
  } finally {
    for (const button of buttons) button.disabled = false;
  }
}

function leave() {
  play = null;
  keep.set("play", null);
  clearTimeout(quietTimer);
  clearTimeout(stuckTimer);
  $("quiet").hidden = true;
}

function stopKindly() {
  leave();
  light.morning();
  show("care");
}

// ---- the first page ----

async function first({ keepNotice = false } = {}) {
  show("first");
  scene.returns();
  if (replay) replay.open();
  else light.day(SHEET);
  const state = await api.status().catch(() => ({ open: false, reason: "offline" }));
  if (!play) ready(state, keepNotice);
}

function ready({ open, reason }, keepNotice = false) {
  $("start").disabled = !open;
  if (!open || !keepNotice) say("notice", open ? "" : SENTENCES[reason]);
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
  light.day(SHEET);
  show("before"); // who he is, while his computer is being made
  move($("before").querySelector("h2"), [{ opacity: 0, translate: "0 0.3em" }, { opacity: 1, translate: "0 0" }], { lasts: 900, after: 150 });
  const [answer] = await Promise.all([doing([$("start")], () => api.start(browserNumber())), wait(READING_MS)]);
  if (!answer) return;
  play = api.play(answer.id);
  keep.set("play", answer.id);
  sitDown(answer);
  scene.arrives();
}

// ---- the desk ----

function sitDown({ left, question, mostAnAskCanCost }) {
  scene.returns();
  scene.reset(left);
  scene.price(mostAnAskCanCost);
  if (question === "waiting") scene.remember("Who helped you once?");
  computer.answers("This was his computer. It only does what you type.");
  document.querySelector(".task").textContent = "He left you a parcel. Open it.";
  show("desk");
  focusLine();
  awake();
}

/** Every time the visitor does something, the quiet clocks start again. */
function awake() {
  clearTimeout(quietTimer);
  clearTimeout(stuckTimer);
  $("quiet").hidden = true;
  if (!play) return;
  quietTimer = setTimeout(() => { $("quiet").hidden = false; $("still-here").focus(); }, WARNING_MS);
  stuckTimer = setTimeout(almostSpeaks, STUCK_MS);
}

let lastAlmost = -Infinity;
async function almostSpeaks() {
  if (!play || scene.ask.hidden || scene.askButton.disabled || document.body.dataset.part !== "desk" || Date.now() - lastAlmost < 40_000) return;
  lastAlmost = Date.now();
  await scene.almostSpeaks();
}

/** Tapping builds the line: a command first, then a name. */
function tap(text) {
  const words = computer.line.value.trim().split(/\s+/).filter(Boolean);
  if (COMMANDS.includes(text)) computer.line.value = text.startsWith("ls") ? text : `${text} `;
  else computer.line.value = [...(computer.names.has(words.at(-1)) ? words.slice(0, -1) : words), text].join(" ");
  focusLine();
}

// Tapping a command that he wrote puts it into the line.
$("scene").addEventListener("click", ({ target }) => {
  if (target.matches(".slip code")) computer.line.value = target.textContent;
});

const deskButtons = () => [...buttonsOf(computer.case), scene.askButton];

computer.case.addEventListener("submit", async (event) => {
  event.preventDefault();
  // Phones like to start a line with a capital letter. The computer does not.
  const line = computer.line.value.trim().replace(/\s+/g, " ").replace(/^\S+/, (program) => (PROGRAMS.has(program.toLowerCase()) ? program.toLowerCase() : program));
  if (!line) return focusLine();
  awake();
  computer.line.value = "";
  computer.typed(line);
  const answer = await doing(deskButtons(), () => play.run(line));
  if (!answer) return;
  if (answer.refused) {
    computer.refuses((REFUSED[answer.refused] ?? REFUSED.program)(line));
    almostSpeaks();
  } else if (/^ls( -a)?$/.test(line)) {
    computer.shows(answer.output.split("\n").filter((name) => !/^\.+$/.test(name)));
  } else {
    computer.answers(answer.output);
  }
  if (answer.phase === "opened") return readLetter(answer);
  focusLine();
});

scene.askButton.addEventListener("click", async () => {
  awake();
  const buttons = deskButtons();
  const answer = await doing(buttons, () => play.ask());
  if (!answer) return;
  if (answer.points) return scene.does(`He points at the screen: ${answer.points}`);
  for (const button of buttons) button.disabled = true; // until his words have left the sheet
  await scene.say(answer.said);
  for (const button of buttons) button.disabled = false;
  scene.price(answer.mostAnAskCanCost);
  if (answer.question === "waiting" && !touch) answerField.focus({ preventScroll: true });
});

const answerField = scene.answer.querySelector("input");

async function answerHim(text) {
  awake();
  const answer = await doing(buttonsOf(scene.answer), () => play.reply(text));
  if (!answer) return;
  scene.listening(false);
  answerField.value = "";
  scene.does(text ? "He nods. He is saving his words." : "He nods. That is fine.");
  focusLine();
}
scene.answer.addEventListener("submit", (event) => { event.preventDefault(); answerHim(answerField.value.trim()); });
scene.skip.addEventListener("click", () => answerHim(""));

$("still-here").addEventListener("click", async () => {
  awake();
  await doing([], () => play.stay());
});

// ---- the letter and the goodbye ----

async function readLetter({ letter }, pace) {
  scene.answer.hidden = scene.ask.hidden = true;
  document.querySelector(".task").textContent = "The parcel is open. This is for you.";
  computer.line.disabled = true;
  for (const button of buttonsOf(computer.case)) button.disabled = true;
  if (!letter) {
    scene.does("He is writing.");
    const rest = scene.sheet.think();
    const answer = await doing([], () => play.letter());
    rest();
    if (!answer) return;
    letter = answer.letter;
  }
  await scene.write(letter, pace);
  scene.bye.hidden = false;
  scene.byeButton.focus({ preventScroll: true });
  awake();
}

scene.byeButton.addEventListener("click", async () => {
  awake();
  const note = scene.bye.querySelector("p");
  note.textContent = "Deleting his computer…";
  const answer = await doing([scene.byeButton], () => play.goodbye());
  note.textContent = DELETES;
  if (!answer) return;
  scene.byeButton.disabled = true;
  await scene.leaves();
  scene.byeButton.disabled = false;
  ending(answer.proof);
});

/** "He's gone." and nothing else. Then the empty desk, with the envelope. */
async function ending(proof) {
  computer.line.disabled = false;
  for (const button of buttonsOf(computer.case)) button.disabled = false;
  const text = proof
    ? `Proof: his computer was ${proof.name}. We deleted it and asked Fly for it again. Fly answered ${proof.answer}, not found.`
    : "Proof: we deleted his computer and asked Fly for it again. Fly answered 404, not found.";
  for (const place of document.querySelectorAll(".proof")) place.textContent = text;
  $("empty-desk").hidden = true;
  light.dusk();
  show("gone");
  move($("gone").querySelector("h2"), [{ opacity: 0 }, { opacity: 1 }], { lasts: 1200 });
  awake();
  await wait(QUIET_MS);
  $("empty-desk").hidden = false;
  move($("open-envelope"), [{ opacity: 0, translate: "-3em 1.5em" }, { opacity: 1, translate: "0 0" }], { lasts: 1200 });
}

// ---- the envelope ----

$("open-envelope").addEventListener("click", async () => {
  awake();
  const answer = await doing([$("open-envelope")], () => play.envelope());
  if (!answer) return;
  $("envelope-text").textContent = answer.text;
  $("by-person").hidden = !answer.byPerson;
  light.morning(3600);
  show("envelope");
  move($("envelope").querySelector(".paper"), [{ opacity: 0, translate: "0 2em", rotate: "-2deg" }, { opacity: 1, translate: "0 0", rotate: "0.5deg" }], { lasts: 1000 });
});

const meter = document.querySelector(".meter");
meter.replaceChildren(...Array.from({ length: SHEET }, () => document.createElement("i")));

function countMine() {
  const used = splitWords($("mine").value).length;
  [...meter.children].forEach((mark, i) => mark.classList.toggle("used", i < used));
  meter.classList.toggle("over", used > SHEET);
  $("mine-left").textContent = used > SHEET ? `${used - SHEET} too many` : `${SHEET - used} words left`;
}

$("my-turn").addEventListener("click", () => {
  awake();
  $("mine").value = "";
  countMine();
  say("mine-problem");
  light.morning(0);
  show("write");
  if (!touch) $("mine").focus({ preventScroll: true });
});

$("mine").addEventListener("input", () => {
  countMine();
  say("mine-problem");
});

$("leave").addEventListener("submit", async (event) => {
  event.preventDefault();
  awake();
  const text = $("mine").value;
  if (countWords(text) > SHEET) return say("mine-problem", PROBLEMS["too-long"]);
  const buttons = buttonsOf($("leave"));
  for (const button of buttons) button.disabled = true;
  try {
    const answer = await play.leave(text);
    if (answer.care) return stopKindly();
    finish("A person will read it first. If it is chosen, someone who sits here later will find it.");
  } catch (error) {
    say("mine-problem", PROBLEMS[error.reason] ?? SENTENCES[error.reason] ?? SENTENCES.trouble);
  } finally {
    for (const button of buttons) button.disabled = false;
  }
});

$("no-thanks").addEventListener("click", () => finish("The desk is ready for the next person."));

function finish(text) {
  leave();
  $("end-text").textContent = text;
  show("end");
}

$("again").addEventListener("click", () => first());

// ---- beginning ----

addEventListener("pagehide", () => play?.away());
document.addEventListener("keydown", (event) => { if (play && !event.repeat) awake(); });

async function begin() {
  // After a reload the visitor comes back to the same desk.
  const id = keep.get("play");
  const seat = id && (await api.play(id).look().catch(() => null));
  if (seat && ["playing", "opened", "leaving", "gone"].includes(seat.phase)) {
    play = api.play(id);
    if (seat.phase === "gone") ending();
    else {
      sitDown(seat);
      if (seat.phase !== "playing") readLetter(seat, seat.letter ? () => {} : undefined);
    }
  } else {
    keep.set("play", null);
  }

  const recording = await fetch("replay.json").then((response) => response.json()).catch(() => null);
  if (recording) replay = new Replay({ place: $("replay-desk"), button: $("replay-button"), story: $("replay-story"), light, recording });
  if (play) return;
  await first();
  if (new URLSearchParams(location.search).has("start")) {
    history.replaceState(null, "", location.pathname);
    if (!$("start").disabled) start();
  }
}

begin();
