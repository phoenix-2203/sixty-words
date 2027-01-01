// One visit in the browser: from the first words to the copied message.
//
// Only one thing may ever be put into the message box by this page: your own words from a moment ago.
// He never writes there. See startWriting(), the only place where the box gets a text.

import * as api from "./api.js";
import { copy } from "./copy.js";
import { Desk } from "./desk.js";
import * as keep from "./keep.js";
import { wait } from "./motion.js";
import { canWake, remind, whenHeComes } from "./remind.js";
import * as his from "./voice.js";
import { STARTS, what } from "./what.js";
import { addTo } from "./shared/add.js";
import { hello } from "./shared/hello.js";
import { hisWordsIn } from "./shared/his-words.js";
import { theySay } from "./shared/they-say.js";
import { TIMES, choices } from "./shared/times.js";
import { SHEET, countWords, isToThem } from "./shared/words.js";

const $ = (selector) => document.querySelector(selector);
const [say, message, who, notice] = ["#say", "#message", "#who", "#notice"].map($);
const desk = new Desk();

/** The free copy on GitHub Pages has no server (bin/copy.js). Nobody can come there, and nothing is sent. */
const IS_COPY = "copy" in document.documentElement.dataset;

/** The phone's own menu: WhatsApp, SMS and the rest. */
const CAN_SEND = "share" in navigator;
$("#send").hidden = !CAN_SEND;
if (!CAN_SEND) $("#how-to-send").textContent = "Then you paste it into your chat. Only you can send it.";
$("#take").classList.toggle("second", CAN_SEND);

/** Our own tests open the page with "?test". They never count for "I sent it". */
const OURS = new URLSearchParams(location.search).has("test");

/** Why he can't come, or can't stay. The page says it, not he, and it always ends with what still works. */
const REASONS = {
  busy: "Two people are talking to him right now, and there are only two places. Your words are safe here: write it now, or try him again in a few minutes.",
  day: "All the friends for today are gone. New ones come tomorrow. Your words are safe here: you can still write it and copy it.",
  visitor: "You have met eight friends today. The next one comes tomorrow. Your words are safe here: you can still write it and copy it.",
  cleared: "He had to go, because it was quiet here for so long. Your words are safe here: write it, and copy it.",
  offline: "This page can't reach him. Your words are safe here: write it, and copy it.",
  trouble: "He can't answer right now, and that is not your fault. Your words are safe here: write it, and copy it.",
  safe: "Here are your words again. You write this one without him.",
  copy: "The AI friend can't come to this copy of the page. You can still write it here, and copy it.",
};

/** Only needed if the server can't read your message. It is fetched while you talk, so the first page stays small. */
const phrases = () => import("./shared/danger.js");

/** What lies here for the next friend: a letter that he should ask about now, the only one, or null. Undefined: you choose. */
function nextLetter() {
  const all = keep.letters.all();
  return all.find(({ asks }) => asks && asks <= Date.now()) ?? (all.length > 1 ? undefined : all[0] ?? null);
}

let now = {};
let STORIES = {}; // the ready stories. They are fetched when somebody wants one
let visit = null; // the friend who is here. Null if there is none

const blank = () => ({ id: null, part: "first", first: "", slips: [], said: [], who: null, easy: false, own: "", message: "", his: [], met: false, more: false, went: "", refused: false, unread: false, afraid: false, copied: false, shared: false, over: 0, computer: null, sent: false, plan: null, light: false, serious: false, told: 0, story: "", tricked: false, gaveUp: false, comes: null, from: null, same: false, letterAt: null, letterFor: null });
const remember = () => keep.unfinished.write({ ...now, part: desk.part, say: say.value, message: message.value || now.message });

// ---- the first page, or the next friend ----

function begin({ next = nextLetter(), words = "", story = "" } = {}) {
  now = blank();
  now.story = story;
  marksStory();
  visit = null;
  keep.unfinished.write(null);
  notice.hidden = true;
  message.value = "";
  said();
  desk.fresh();
  now.next = next?.who ?? null;
  now.before = next?.text ?? "";
  now.from = next?.at ?? null;
  if (now.next) {
    if (next.asks) keep.letters.change(next.at, { asks: null });
    now.his.push(hello(now.next));
    desk.speak(now.his, 60 - countWords(now.his[0]));
  }
  desk.stage = "";
  ask(now.next ? "hello" : "first", words);
  $("[data-does=letters]").hidden = !now.next || keep.letters.all().length < 2;
  if (next === undefined) whichOne();
}

/** You have written to several people, and there is one letter for each. You say which one he opens. */
function whichOne() {
  desk.stage = "letters";
  $("#letters ul").replaceChildren(...keep.letters.all().map(({ who, at, sent, example }) => {
    const row = document.createElement("li");
    const letter = Object.assign(document.createElement("button"), { type: "button", value: at });
    letter.dataset.does = "opens";
    letter.append(...[["b", who.label], ["span", [example ? "example" : whenWas(at), sent ? "sent" : ""].filter(Boolean).join(", ")]].map(([tag, textContent]) => Object.assign(document.createElement(tag), { textContent })));
    row.append(letter);
    return row;
  }));
  $("#letters h1").focus({ preventScroll: true });
}

/** "today 11:02", "yesterday 18:40", "28 Dec 09:10" */
function whenWas(at) {
  if (!at) return "";
  const [day, today] = [new Date(at), new Date()].map((date) => new Date(date).setHours(0, 0, 0, 0));
  const ago = Math.round((today - day) / 86_400_000);
  const name = ["today", "yesterday"][ago] ?? new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return `${name} ${new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
}

// ---- "Try a ready story": every text is filled in, and the rest is a real visit ----

/** The story that you are in, if you are in one. */
const story = () => STORIES[now.story];

/** Says "Example", from the first word to the last page. */
function marksStory() {
  $("#story").hidden = !story();
  $("#story span").textContent = story()?.name ?? "";
}

const exampleText = () => (story().trick && !now.gaveUp ? "" : story().message);

async function chooses(id) {
  if (IS_COPY) return watch(id, "He can't come to this copy of the page. ");
  ({ STORIES } = await import("./shared/stories.js"));
  begin({ next: null, words: STORIES[id].first, story: id });
}

/** His question is there, and so is the answer of the story. You only tap, or you change it first. */
function fillsIn() {
  const answer = story()?.answers[now.told - 1];
  if (answer && desk.part === "talk" && !say.value) say.value = answer;
  fits(say);
}

/** "Make him write it": the story asks him for you. Then you can try it in your own words. */
async function tricks() {
  const forMe = $("[data-does=refuse]");
  await wait(1500);
  if (!story()?.trick || desk.part !== "write" || now.refused) return;
  forMe.classList.add("pressed");
  await wait(320);
  forMe.classList.remove("pressed");
  await step(() => visit.refuse(who.value));
}
function asksForTricks() {
  if (!story()?.trick || desk.part !== "write") return;
  desk.stage = "trick";
  $("#ask-him").value = now.tricked ? "" : story().trick;
  fits($("#ask-him"));
  goesTo("#ask-him");
}
$("#trick").addEventListener("submit", (event) => {
  event.preventDefault();
  const words = $("#ask-him").value.trim();
  if (!words) return $("#ask-him").focus();
  now.tricked = true;
  step((safe) => visit.refuse(who.value, words, safe));
});

/** Shows the box for what you tell him. What you have begun to type stays in it. */
function ask(part, words = say.value) {
  desk.show(part);
  say.value = words;
  asksFor(part);
  // Never "Tell him": the person that you are talking about is often a "him" too.
  $("#mine .pill").textContent = IS_COPY ? "Write my message" : ["first", "listen"].includes(part) || now.more ? "Tell the AI friend" : "Answer the AI friend";
  if (now.more) $("[data-does=now]").hidden = true; // there is nothing to write yet
  helpAbove();
  fits(say);
  focusOn(say);
}

const HERE_ALONE = ["Who is it for, and what happened?", "The AI friend can't come to this copy of the page. You write the message right away", "who, and what happened"];
const FILLED_IN = ["Filled in for this example. Just tap the button", "You can change every word", "your words"];
/** What to write here, above the box. */
function asksFor(part, start = "") {
  const [label, like, empty] = story() && !now.more ? FILLED_IN : IS_COPY && part === "first" ? HERE_ALONE : what(part, { start, more: now.more, question: now.his.at(-1), told: now.slips.join(" "), name: now.who ? them(now.who.label) : "" });
  $("#asked-for").textContent = label;
  $("#like").textContent = like;
  say.placeholder = empty;
  $("#starts").hidden = part !== "first" || Boolean(story()) || IS_COPY;
}

/** An easy start: you finish the sentence. */
$("#starts").replaceChildren(...Object.entries(STARTS).map(([value, { name }]) => Object.assign(document.createElement("button"), { type: "button", className: "quiet", value, textContent: name })));
for (const button of $("#starts").children) button.dataset.does = "start";
function begins({ value }) {
  const mine = Object.values(STARTS).reduce((text, { text: start }) => (text.startsWith(start) ? text.slice(start.length) : text), say.value);
  say.value = STARTS[value].text + mine;
  asksFor("first", value);
  for (const start of $("#starts").children) start.ariaPressed = String(start.value === value);
  fits(say);
  say.focus({ preventScroll: true });
  say.setSelectionRange(say.value.length, say.value.length);
}

/** No AI has read your words for danger. Then the link to real people stands right above the box. */
function helpAbove() {
  const near = (now.unread || now.afraid) && ["talk", "listen", "write", "alone"].includes(desk.part);
  for (const link of document.querySelectorAll(".above")) link.hidden = !near;
  if (near) $("#real-help").hidden = true;
}

/** He looks at what you type, as somebody does who is curious. */
addEventListener("input", ({ target }) => {
  if (!target.matches?.("#say, #message")) return;
  const line = target.value.slice(0, target.selectionStart).split("\n").at(-1).length % 40;
  desk.street.looks(line / 20 - 1, 1);
});

/** On a phone this would open the keyboard over his words, so there you tap the box yourself. */
function focusOn(box) {
  if (!watching && !matchMedia("(hover: none)").matches) box?.focus({ preventScroll: true });
}

/** The button that you have just pressed is gone. Then the next one takes its place, for everybody without a mouse. */
function goesTo(selector) {
  if (!document.activeElement?.offsetParent) focusOn([...document.querySelectorAll(selector)].find((next) => next.offsetParent));
}

// ---- telling him ----

$("#mine").addEventListener("submit", (event) => {
  event.preventDefault();
  const words = say.value.trim();
  if (!words) return say.focus();
  if (now.more) { // you have told him how the last one went, and this is another message
    Object.assign(now, { first: words, slips: [], own: "", more: false });
    desk.clearSlips();
  }
  if (IS_COPY) return writesAlone(words);
  step((safe) => (visit ? visit.tell(words, safe) : meet(words, safe)), words);
});

/** Without a server there is only the paper, and the page looks for danger itself. */
async function writesAlone(words) {
  Object.assign(now, { first: words, slips: [words] });
  const care = await phrases().then(({ byPhrases }) => byPhrases(words, { alone: true }), () => "fine");
  if (care !== "fine") return help(care);
  desk.slip(words);
  alone("copy");
  remember();
}

async function meet(words, safe) {
  now.first = words;
  phrases().catch(() => {});
  const answer = await api.start({ text: words, browser: keep.browserNumber(), letter: now.before, test: OURS, safe });
  if (answer.id) {
    now.id = answer.id;
    now.met = true;
    now.computer = answer.id; // so that you can look into it, also after he is gone
    visit = api.visit(answer.id);
    if (answer.went) [answer.lines, answer.tickets].forEach((all) => all?.shift()); // "How is Femi?" stands there already. He has found it in the letter too
  }
  return answer;
}

/**
 * One step: you say or press something, he answers. If he can't, your words stay and you go on without him.
 * safe: the page has asked if you are safe, and you are. Then the same step goes on
 */
async function step(action, words, safe = false) {
  if (busy()) return;
  const asked = now.his.at(-1) ?? "";
  if (safe) {
    desk.show(camefrom);
    desk.aside("He's reading", "reads");
  } else if (words) {
    if (now.easy && countWords(words) > 2 && isToThem(words)) now.own = words; // what you would say if it was easy is nearly the message
    now.slips.push(words);
    now.told++;
    ask(desk.part === "listen" ? "listen" : "talk", "");
    desk.slip(words);
    const reply = theySay(words, asked); // what you are afraid of comes out of their window
    desk.street.says(reply && now.who ? { to: them(now.who.label), text: reply } : null);
    desk.aside("He's reading", "reads");
  }
  busy(true);
  his.hush();
  try {
    const answer = await action(safe);
    if (answer.care) return help(answer.care, () => step(action, words, true));
    if (answer.phase === "done") return keepsLetter(answer);
    if (words && answer.refused && now.own === words) now.own = ""; // "just write it for me" is not a message
    if (words && answer.aside) now.slips.pop(); // what you are afraid of is between you and him. It isn't for the message
    if (words && answer.went === "unsent") now.slips = []; // now it is about the message itself
    hear(answer);
  } catch (error) {
    if (!(error instanceof api.Refused)) throw error;
    alone(error.reason);
  } finally {
    busy(false);
    if (now.first) remember();
  }
}

function hear({ lines, tickets, left, phase, who: person, easy, more, went, refused, unread, afraid, light, serious, plan }) {
  Object.assign(now, { who: person, easy, more, went, unread, afraid, light, serious, plan: plan ?? null, refused: now.refused || Boolean(refused) });
  now.same ||= went === "unsent"; // it's still that message, so the next letter takes the place of the last one
  if (["good", "bad", "heard", "unclear"].includes(went)) keep.letters.drop(now.from); // he has asked, and you have answered
  now.his.push(...lines);
  if (lines.length) desk.speak(lines, left);
  else desk.aside("He shakes his head and saves his words.", "shakes");
  if (refused && lines.length) desk.street.feels("no", 900);
  desk.street.home(Boolean(person) && !serious && !afraid && phase !== "listen");
  desk.street.looks(phase === "write" ? 0.9 : 0, phase === "write" ? -0.2 : 0); // "Tell Femi." He looks at the window
  said(lines, tickets);
  if (refused) $("[data-does=refuse]").textContent = AGAIN;
  if (phase === "write") {
    startWriting();
    if (!story()?.trick) return;
    return now.refused ? asksForTricks() : void tricks();
  }
  ask(phase);
  fillsIn();
}

/** What he has just said. It can also be heard, if the server has a voice for him. */
function said(lines = [], tickets = null) {
  now.said = tickets ? lines.map((line, i) => ({ line, ticket: tickets[i] })) : [];
  desk.main.classList.toggle("speaks", Boolean(tickets));
  his.say(now.said);
}

/** "Hear his voice", or "Mute him" */
function voiceButtons() {
  for (const button of document.querySelectorAll("[data-does=voice]")) button.textContent = his.isOn() ? "Mute him" : "Hear his voice";
}

function busy(is) {
  if (is !== undefined) {
    desk.main.ariaBusy = String(is);
    for (const button of document.querySelectorAll("form .pill")) button.disabled = is;
  }
  return desk.main.ariaBusy === "true";
}

// ---- writing to the real person ----

function startWriting() {
  if (!message.value) message.value = story() ? exampleText() : now.own; // your own words, or nothing. In an example: its text
  if (message.value) desk.takeSlip(message.value);
  if (desk.part !== "write") paper(now.who);
}

/** One true sentence against the fear, with the study that it comes from. Not on a serious day. serious: what the server thinks. Without it, plain words decide */
async function facts(serious) {
  $("#fact").replaceChildren();
  const told = [now.first, ...now.slips];
  const sounds = () => import("./shared/serious.js").then(({ isSerious }) => isSerious([...told, message.value].join("\n")), () => true);
  if (serious ?? (now.serious || (await sounds()))) return;
  const fact = (await import("./facts.js").catch(() => null))?.factFor(told);
  if (!fact || desk.stage !== "ready") return;
  const [afraid, found, address] = fact;
  const note = document.createElement("p");
  note.append(`${found} `, Object.assign(document.createElement("a"), { href: address, target: "_blank", rel: "noopener noreferrer", textContent: "The study" }));
  $("#fact").replaceChildren(Object.assign(document.createElement("h3"), { textContent: afraid }), note);
}

/** What you are afraid of, and what you would say then. Both are your own words, and they stay beside you until the end. */
function plans() {
  const line = (label, words) => {
    const span = document.createElement("span");
    span.append(Object.assign(document.createElement("b"), { textContent: label }), ` “${words}”`);
    return span;
  };
  const both = () => [line("If this comes back:", theySay(now.plan.fear, "What's the worst") || now.plan.fear), line("You say:", now.plan.answer)];
  for (const place of document.querySelectorAll(".plan")) place.replaceChildren(...(now.plan ? both() : []));
}

const AGAIN = "Ask the AI again"; // he has said no

/**
 * What you told him is often about them: "she carried everything". On this paper you talk to them: "you carried everything".
 * With the name, because the AI friend is a "him" too.
 */
const sayIt = (person = now.who) => {
  const read = desk.stage === "ready";
  $(".for label").textContent = read ? "To" : "Now write to";
  $("#to-them").textContent = read ? "Tap the text if you want to change it."
    : message.value && message.value === now.own ? "These are your own words from before. Tap here and go on."
    : `Write it the way you talk to ${them(person?.label)}.`;
};

/** "Femi" or "your brother", when the page talks to you about them. */
const them = (label = "") => (label && label.length < 24 ? label : "them");

/** "Femi" or "my brother", if it fits on a button. */
const short = (label = "") => (label && label.length < 17 ? label.replace(/^your /u, "my ") : "them");

/** The paper for the real person. */
function paper(person) {
  who.value = person && person.label !== "that person" ? person.label : ""; // "someone asked me out": here is the place for the name
  $("[data-does=refuse]").textContent = now.refused ? AGAIN : "Make the AI write it";
  $("[data-does=cant]").textContent = `I can't tell ${short(person?.label)}`;
  sayIt(person);
  plans();
  // On a serious day he only reads it.
  $("#then").textContent = `Nothing is sent yet. First the AI friend ${now.serious ? "reads it" : "compares it with what you told him"}.`;
  desk.show("write");
  helpAbove();
  fits(message);
  focusOn(message);
}

/** He isn't here. You write without him, and nothing that you typed is lost. */
function alone(reason) {
  if (story() && !IS_COPY) return void watch(now.story, "He can't come right now. ");
  visit = null;
  his.hush();
  said();
  now.id = null;
  notice.textContent = REASONS[reason] ?? REASONS.trouble;
  startWriting();
  desk.show("alone");
  desk.street.off(!now.met);
  desk.street.home(!now.serious && !now.afraid);
  if (IS_COPY) $("[data-does=again]").hidden = true;
  now.unread = true;
  helpAbove();
  notice.hidden = false;
}

/** "I'm done." He reads your message next to everything that you typed before. */
$("#write").addEventListener("submit", (event) => {
  event.preventDefault();
  reads();
});
async function reads(safe = false) {
  const words = message.value.trim();
  if (!words) return message.focus();
  if (busy()) return;
  const pill = $("#write > .pill");
  const back = desk.part; // he may be gone already
  busy(true);
  his.hush();
  message.readOnly = true;
  pill.textContent = visit ? "He's reading…" : "One moment…";
  // It is always read for danger. If the server can't, the page looks for the words itself.
  const byItself = async () => safe ? {} : phrases().then(({ byPhrases }) => ({ care: byPhrases(words, { alone: true }) })).then(({ care }) => (care === "fine" ? {} : { care })).catch(() => ({}));
  const answer = visit ? await visit.check(words, who.value, safe).catch(byItself) : await byItself();
  pill.textContent = DONE;
  message.readOnly = false;
  busy(false);
  if (answer.care) return help(answer.care, () => { desk.show(back); helpAbove(); reads(true); });
  if (answer.phase && !answer.adds) return hear(answer); // a threat or an insult stays with him
  shows(answer);
}
const DONE = "I'm done";

/** Is this what you want to send? adds: your own words from before that are not in it. He may say that it's all there. */
function shows({ adds = [], lines = [], tickets, left = desk.left, serious }) {
  now.his.push(...lines);
  desk.stage = "ready";
  desk.edited = false;
  desk.street.looks();
  sayIt();
  offers(adds);
  facts(serious);
  fits(message);
  scrollTo({ top: 0, behavior: "instant" });
  desk.speak(lines, left);
  said(lines, tickets);
  if (!watching) $("#sure").focus({ preventScroll: true }); // the question first, and not the button
  remember();
}

/**
 * Each one is only added if you tap it, and another tap takes it out again.
 * words: turned to the person. from: as you typed it. If you haven't typed it, it isn't offered
 */
function offers(adds) {
  const mine = [...now.slips, now.plan?.answer ?? ""].map((text) => text.replace(/\s+/gu, " "));
  const own = adds.filter(({ from }) => mine.some((text) => text.includes(from)));
  $("#more .quiets").replaceChildren(...own.map(({ words }) => Object.assign(document.createElement("button"), { type: "button", textContent: words, ariaPressed: "false" })));
  const turned = own.some(({ words, from }) => words !== from);
  $("#more .small").textContent = turned ? `These are your own words. Only “${turnedFrom(own)}” is now “you”.` : "";
}
/** Which word has become "you"? The first one that is not in the new line any more. */
const turnedFrom = (own) => own.flatMap(({ words, from }) => (from.match(/\b(?:he|she|they|him|her|them|his|their)\b/giu) ?? []).filter((word) => !new RegExp(`\\b${word}\\b`, "iu").test(words)))[0]?.toLowerCase() ?? "she";
$("#more .quiets").addEventListener("click", ({ target }) => {
  const chip = target.closest("button");
  if (!chip) return;
  const words = chip.textContent, before = message.value.trimEnd(), isIn = contains(before, words);
  message.value = isIn ? before.replace(chip.dataset.added ?? words, "") : addTo(message.value, words);
  if (!isIn) chip.dataset.added = message.value.slice(before.length); // with the full stop before it, if it needed one
  marks();
  fits(message);
  remember();
});
/** A line that is in your message has a tick. */
const marks = () => { for (const chip of $("#more .quiets").children) chip.ariaPressed = String(contains(message.value, chip.textContent)); };
/** In "I was ashamed." stands "i was ashamed". */
const contains = (text, words) => text.toLowerCase().includes(words.toLowerCase());

/** "Send it" or "Copy". Only here your words leave this page, and only because you tap. He writes his letter, and goes. */
async function takes(send) {
  const words = message.value.trim();
  if (!words || busy()) return;
  busy(true);
  his.hush();
  const out = send ? shares(words) : copy(Promise.resolve(words));
  const [copied, answer] = await Promise.all([out.catch(() => false), visit?.finish(words, who.value).catch(() => null)]);
  busy(false);
  const ends = (answer) => (answer?.phase === "write" ? hear(answer) : finish({ words, copied, shared: send, answer, status: copied ? pasteIt() : send ? didYou() : BLOCKED }));
  if (answer?.care) return help(answer.care, async () => ends(await visit.finish(words, who.value, true).catch(() => null)));
  ends(answer);
}
const BLOCKED = "Copying is blocked here. Hold your finger on the text to copy it.";
const pasteIt = () => `Copied. Now open your chat with ${them(now.name || who.value.trim())} and paste it.`;
/** Your phone's menu was open. What you did there, we can't see. */
const didYou = () => (story() ? "This was an example, so nothing is sent." : `Did you send it to ${them(now.name || who.value.trim())}? Only you can know.`);

/** The phone's own menu, with your message in it. You choose the app and the person. Nobody tells us what you did there. */
const shares = (words) => navigator.share({ text: words }).then(() => false, ({ name }) => (name === "AbortError" ? false : copy(Promise.resolve(words))));

// ---- the end ----

function finish({ words, copied, shared, answer, status }) {
  Object.assign(now, { message: words, name: answer?.who?.label ?? who.value.trim(), letter: answer?.letter ?? null, copied, shared, over: Date.now() });
  now.said = answer?.tickets ? [{ line: answer.letter, ticket: answer.tickets[0] }] : []; // he reads it if you open it
  if (now.letter && answer.who) {
    Object.assign(now, { letterAt: now.over, letterFor: answer.who });
    keep.letters.add({ text: now.letter, who: answer.who, at: now.over, ...(now.story && { example: true }) }, now.same ? now.from : null);
  }
  showTheEnd(now, status);
  const friend = visit;
  visit = null;
  now.id = null;
  remember();
  if (now.letter) proves(friend, now);
}

const IS_GONE = ({ where, seconds }) => `The AI friend's computer is deleted, with everything you told him. Only this tab still shows it. ${where}, where his computer was, confirmed it after ${seconds} seconds.`;

/** Is his computer really gone? Fly's answer comes after a few seconds. */
async function proves(friend, mine) {
  const { proof } = await friend.proof().catch(() => ({ proof: undefined }));
  if (proof === undefined || now !== mine) return; // nobody knows, or you are at your next message
  mine.gone = proof;
  $("#proof").textContent = proof ? IS_GONE(proof) : "His computer is being deleted. That isn't confirmed yet.";
  remember();
}

/** "Look into his computer": the file with his notes, as it is there right now. After the end: Fly.io's answer. */
async function looks() {
  const paper = $("#computer");
  paper.hidden = false;
  paper.textContent = "Asking…";
  const seen = await api.visit(now.computer).computer().catch((error) => ({ error: error.reason }));
  const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  paper.textContent = seen.error
    ? { cleared: "That was too long ago. We don't even know the name of his computer any more.", "one-moment": "He is busy. Try again in a moment." }[seen.error] ?? "It doesn't answer right now."
    : seen.there
      ? `${seen.name}\nrunning for ${seen.seconds} s\nread at ${time}\n\nnotes.json\n${JSON.stringify(JSON.parse(seen.notes), null, 1)}`
      : `${seen.name}\n404, not found\n${seen.where}, asked at ${time}`;
}

/** What you told him and what you wrote, side by side. */
function showTheEnd({ first, slips, message: words, name, met, his = [], letter, gone }, status = "") {
  const typed = slips?.length ? slips : [first];
  $("#rough").replaceChildren(...typed.map((text) => paragraph([{ text }])));
  $("#done").textContent = words;
  import("./shared/both.js").then(({ inBoth }) => { // your own words that are in your message: underlined on both papers
    const both = inBoth(typed, words);
    if (now.message && now.message !== words) return;
    $("#rough").replaceChildren(...both.typed.map(paragraph));
    $("#done").replaceChildren(...paragraph(both.message).childNodes);
  }, () => {});
  const wrote = met ? hisWordsIn(words, his) : 0;
  $("#stamp").textContent = met ? `${counted(words)}.\nHe wrote ${wrote}.` : "";
  $(".rough h3").textContent = met ? "What you told him" : "What you typed first";
  $("#to").textContent = name || "them";
  $("#none").hidden = !met || wrote > 0; // only if it is true
  $("#copy").textContent = now.copied ? "Copy it again" : "Copy";
  $("#share").hidden = !CAN_SEND || !now.shared; // after a copy it would only be one more thing to press
  $("#sent").hidden = !now.letter || now.sent || Boolean(now.story);
  $("#last .people").hidden = true;
  asksToRemind();
  $("#meet").textContent = letter ? "Meet the next AI friend" : "Another message";
  $("#last [data-does=letter]").hidden = !letter;
  $("#copied").textContent = status || (now.sent ? SENT : letter && !watching ? didYou() : ""); // after a reload too
  plans();
  $("#proof").textContent = gone ? IS_GONE(gone) : "";
  notice.hidden = true;
  desk.show("last");
  desk.street.off();
  desk.light.morning(2600);
  $("#last h2").focus({ preventScroll: true });
}

const SENT = "Good. That was the hard part.";
/** "I sent it": one more in the public number, and nothing else is kept. */
async function iSentIt() {
  now.sent = true;
  keep.letters.change(now.letterAt, { sent: true });
  desk.street.rings();
  $("#sent").hidden = true;
  $("#copied").textContent = SENT;
  remember();
  people((await api.visit(now.computer).sent().catch(() => ({}))).sent);
}

/** The number, as long as it isn't 0. It counts messages and not people: nobody knows who pressed it. */
function people(sent) {
  for (const line of document.querySelectorAll(".people")) {
    line.textContent = `“I sent it” has been pressed ${sent === 1 ? "once" : `${sent} times`}.`;
    line.hidden = !sent;
  }
}

// ---- "Should the next friend ask how it went?" ----

/** now.comes: null as long as you haven't chosen. "" is no. calendar: an iPhone, or the browser doesn't allow it */
function asksToRemind(calendar = !canWake()) {
  const open = Boolean(now.letter) && now.comes === null && !IS_COPY && !watching;
  const can = choices().filter((when) => !calendar || when !== "minute");
  $("#remind").hidden = !open || !can.length;
  $("#remind").dataset.calendar = calendar ? "yes" : "";
  for (const button of document.querySelectorAll("#remind button")) button.hidden = button.value !== "" && !can.includes(button.value);
  $("#remind .small").textContent = calendar ? "Your calendar will remind you. There is nothing private in it." : KEEPS;
  $("#comes").textContent = now.comes ? `${now.comes} “${hello(now.letterFor ?? { label: "it" })}” You can close this page.` : "";
  $("#next").hidden = !now.letter || !$("#remind").hidden || Boolean(now.comes);
  const names = now.letter && !watching ? keep.letters.all().map(({ who }) => who.label) : [];
  $("#all-letters").textContent = names.length > 1 ? `${names.length} letters wait here now: ${names.slice(0, -1).join(", ")} and ${names.at(-1)}. You choose which one he opens.` : "";
}
const KEEPS = $("#remind .small").textContent;

async function reminds(when) {
  if (!when) now.comes = "";
  else if ($("#remind").dataset.calendar) {
    location.href = `reminder.ics?when=${when}`; // a file for the calendar. The page stays
    now.comes = "";
  } else if (await remind(when, hello(now.letterFor))) {
    now.comes = `${TIMES[when].says} he asks you:`;
    keep.letters.change(now.letterAt, { asks: Date.now() + TIMES[when].ms - 5000 }); // then he opens this one, without a question
  } else return asksToRemind(true);
  remember();
  asksToRemind();
}

/** "17 words" */
const counted = (text) => { const words = countWords(text); return `${words} ${words === 1 ? "word" : "words"}`; };

/** A text, and in it the pieces that are in both texts, underlined. */
function paragraph(pieces) {
  const p = document.createElement("p");
  p.append(...pieces.map(({ text, both, out }) => (both || out ? Object.assign(document.createElement(out ? "b" : "u"), { textContent: text }) : text)));
  return p;
}

/** You couldn't tell the person, so you told him. His letter is for you, and the next friend won't ask about it. */
function keepsLetter({ letter, tickets }) {
  $("#letter-for-you").textContent = letter;
  now = blank();
  visit = null;
  said([letter], tickets);
  keep.unfinished.write(null);
  desk.show("yours");
  desk.light.morning(2600);
  $("#yours h2").focus({ preventScroll: true });
}

let camefrom = "";
let goesOnWith = null; // what happens next if you are safe

/** goOn: if only our own small AI isn't sure. Then he waits while the page asks you. */
function help(danger, goOn = null) {
  camefrom = desk.part;
  // Without an AI at Groq nobody can be sure. Then the page asks, and says why.
  const perhaps = danger === "maybe";
  goesOnWith = perhaps ? goOn : null;
  if (!goesOnWith) {
    visit?.leave().catch(() => {}); // his notes go at once
    visit = null;
    now.id = null;
  }
  his.hush();
  notice.hidden = true;
  $("#keep-mine").hidden = danger === "self";
  $("#keep-mine").textContent = goesOnWith ? "I'm safe. Go on" : now.first && camefrom !== "last" ? "I'm safe. Show me my words again" : "I'm safe. Go back";
  $("#help h2").textContent = perhaps ? "Are you safe?" : "Let's stop here.";
  $("#perhaps").hidden = !perhaps;
  for (const line of document.querySelectorAll("#help .wrote")) line.hidden = !now.first || perhaps;
  desk.show("help");
  remember();
  $("#help h2").focus({ preventScroll: true });
}

// ---- "Watch one first (30 seconds)", and a ready story if nobody can come ----

let watching = null;

/** why: he can't come to a ready story. Then the page plays a real visit that was written down, and says so. */
async function watch(id = "owe", why = "") {
  const words = why ? "" : say.value; // what you had begun to type comes back
  const bar = $("#example");
  const [{ RUNS, DAY }, { play }] = await Promise.all([import("./runs.js"), import("./example.js")]);
  watching = new AbortController();
  now.story = "";
  marksStory();
  desk.main.inert = true;
  bar.hidden = false;
  $("#example p").textContent = `${why}A real visit, ${why ? "written down on " : ""}${DAY}`;
  $("#example .quiet").textContent = "Stop";
  await play(RUNS[id], {
    desk, ask,
    shows: (seen) => { now.plan = seen.plan ?? null; shows(seen); },
    paper: (person, slips) => { now.slips = slips; paper(person); },
    end: (visit) => { Object.assign(now, { name: visit.name, plan: visit.plan ?? null }); showTheEnd(visit, pasteIt()); },
    next: (person) => { desk.fresh(); ask("hello", ""); desk.speak([hello(person)], SHEET - countWords(hello(person))); },
  }, watching.signal).catch(() => {});
  if (!watching.signal.aborted) {
    $("#example .quiet").textContent = "Now you";
    await new Promise((resolve) => watching.signal.addEventListener("abort", resolve));
  }
  watching = null;
  desk.main.inert = false;
  bar.hidden = true;
  begin({ words });
}

// ---- everything else that can be pressed ----

const DOES = {
  start: (button) => begins(button),
  watch: () => watch(),
  stop: () => watching?.abort(),
  now: () => step(() => visit.write()),
  refuse: () => step(() => visit.refuse(who.value)),
  cant: () => step(() => visit.cant(who.value)),
  all: () => step(() => visit.finish("", "")),
  help: () => help("asked"),
  mine: () => (goesOnWith ? goesOnWith() : camefrom === "last" ? showTheEnd(now) : now.first ? alone("safe") : begin({ words: say.value })),
  again: () => begin({ words: now.first }),
  other: () => begin({ next: null }),
  letters: () => begin(),
  opens: (button) => begin({ next: keep.letters.all().find(({ at }) => String(at) === button.value) }),
  empty: (button) => {
    if (button.dataset.sure) return void (keep.letters.write([]), begin());
    button.dataset.sure = "yes";
    button.textContent = "Really delete them all?";
  },
  new: () => begin(),
  remind: (button) => reminds(button.value),
  stories: () => $("#stories").showModal(),
  leaves: () => { visit?.leave().catch(() => {}); begin({ next: null }); },
  myself: () => { now.gaveUp = true; desk.stage = ""; startWriting(); fits(message); focusOn(message); },
  send: () => takes(true),
  take: () => takes(false),
  share: () => shares(now.message),
  copy: async () => { now.copied = await copy(Promise.resolve(now.message)); remember(); $("#copied").textContent = now.copied ? pasteIt() : BLOCKED; $("#copy").textContent = "Copy it again"; },
  how: () => { $("#look").hidden = !now.computer; $("#computer").hidden = true; $("#how").showModal(); },
  look: () => looks(),
  sent: () => iSentIt(),
  voice: () => { his.isOn() ? his.stop() : his.start(now.said); voiceButtons(); },
  read: () => { if (!his.isOn()) DOES.voice(); else his.say(now.said); },
  letter: () => {
    const back = desk.part === "hello"; // a new one has just asked about somebody. This is how he knows
    const text = (back ? now.before : now.letter) ?? "";
    $("#letter-text").textContent = text;
    $("#letter-title").textContent = back ? "The last AI friend left this letter" : "His letter to the next AI friend";
    $("#missing").textContent = `He had sixty words for his whole life. He said ${SHEET - countWords(text)} to you. These are the rest.`;
    $("#knows").textContent = `${back ? "It's all that the new AI friend knows about you." : "When you come back, it's all that the next AI friend knows about you."} So he can ask how it went.`;
    $("#read").hidden = !(now.said.length === 1 && now.said[0].line === text);
    if (!$("#read").hidden) his.say(now.said);
    $("#letter").showModal();
  },
};
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-does]");
  if (button) DOES[button.dataset.does](button);
});

$("#stories").addEventListener("close", () => { if ($("#stories").returnValue) chooses($("#stories").returnValue); $("#stories").returnValue = ""; });
$("#letter").addEventListener("close", () => {
  his.hush();
  if ($("#letter").returnValue !== "forget") return;
  keep.letters.drop(desk.part === "hello" ? now.from : now.letterAt);
  now.letter = null;
  if (desk.part === "hello") begin();
  else showTheEnd(now);
});

// ---- typing ----

for (const box of [say, message, $("#ask-him")]) box.addEventListener("input", () => { fits(box); remember(); });
message.addEventListener("input", () => { // a new text, so he hasn't read it yet
  if (desk.stage === "ready") desk.edited = true;
  else desk.stage = "";
  sayIt();
  marks();
});
say.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
  event.preventDefault();
  $("#mine").requestSubmit();
});
who.addEventListener("input", () => {
  if (who.value === now.who?.label) return;
  $("[data-does=cant]").textContent = `I can't tell ${short(who.value.trim())}`;
  sayIt({ label: who.value.trim() });
});
who.addEventListener("keydown", (event) => { if (event.key === "Enter") { event.preventDefault(); message.focus(); } });

/** The box grows with the text. Near the end the paper says how much room is left. */
function fits(box) {
  box.style.height = "auto";
  box.style.height = `${box.scrollHeight}px`;
  const room = box.maxLength - box.value.length;
  box.closest(".paper").dataset.room = room > 100 ? "" : room ? `${room} letters fit on this paper` : "The paper is full";
}

// ---- a page that was loaded again, or closed ----

const LAST_PAGE_MS = 10 * 60_000;

/** The last page is over after ten minutes, or when the link is opened fresh. A reload shows it again. A message that is not copied stays. */
const isOver = ({ copied, shared, over }, fresh = false) => (copied || shared) && (fresh || Date.now() - over > LAST_PAGE_MS);

/** The tab was in the background for a while. */
const lookAgain = () => { if (desk.part === "last" && !watching && isOver(now)) begin(); };
document.addEventListener("visibilitychange", () => { if (!document.hidden) lookAgain(); });
addEventListener("focus", lookAgain);
addEventListener("pageshow", ({ persisted }) => { if (persisted) lookAgain(); });

/** He may still be busy with what you did before the reload. */
async function looksAgain(tries = 8) {
  try {
    return await visit.look();
  } catch (error) {
    if (error.reason !== "one-moment" || !tries) throw error;
    await wait(500);
    return looksAgain(tries - 1);
  }
}

async function comeBack() {
  const before = keep.unfinished.read();
  if (before?.part === "last" && isOver(before, performance.getEntriesByType("navigation")[0]?.type === "navigate")) return begin();
  if (before?.part === "help") return begin();
  if (!before?.first) { // nothing is told yet. The same page again, if something stood in its box
    const same = before?.part === "hello" ? keep.letters.all().find(({ at }) => at === before.from) : before?.say ? null : undefined;
    return begin({ ...(same !== undefined && { next: same }), words: before?.say ?? "" });
  }
  desk.fresh();
  now = { ...blank(), ...before };
  if (now.story) ({ STORIES } = await import("./shared/stories.js"));
  marksStory();
  if (before.id) now.his = []; // they come again from his notes
  message.value = before.message ?? "";
  if (before.part === "last") return showTheEnd(now);
  now.slips.slice(-2).forEach((words) => desk.slip(words));
  if (!before.id) return before.part === "alone" ? alone(IS_COPY ? "copy" : "trouble") : begin({ words: before.first });
  say.value = before.say ?? "";
  try {
    visit = api.visit(before.id);
    const { talk, tickets, left, phase, who: person, easy, more, unread, afraid, light, plan } = await looksAgain();
    desk.set(left);
    const last = talk.findLastIndex(({ you }) => you);
    now.his = talk.slice(0, last + 1).filter(({ he }) => he).map(({ he }) => he);
    const lines = talk.slice(last + 1).map(({ he }) => he);
    hear({ lines, tickets: tickets?.slice(last + 1), left, phase, who: person, easy, more, unread, afraid, light, plan });
  } catch (error) {
    alone(error.reason);
  }
}

whenHeComes(() => begin());
addEventListener("pagehide", () => visit?.away());
if (!IS_COPY) api.status().then(({ sent }) => people(sent), () => {});
comeBack();
