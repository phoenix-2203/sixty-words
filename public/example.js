// "Watch one first": one ready visit that plays by itself in about 30 seconds.
//
// It is saved in the page. No server and no AI is asked, nothing is sent and nothing is copied, so it also
// works when he can't come. It says "Example" the whole time. Only here does the page type into the boxes,
// and only while nobody else can.

import { hello } from "./shared/hello.js";
import { SHEET, countWords } from "./shared/words.js";
import { calm, wait } from "./motion.js";

const FEMI = { label: "Femi", word: "he" };
const STORY = {
  first: "i owe femi 40k and i keep avoiding him",
  question: "What would you say if it was easy?",
  answer: "sorry i disappeared. i was ashamed",
  turn: "Don't tell me. Tell Femi.",
  no: "I have 36 words left. Femi would know they were mine.",
  message: "Femi, I'm sorry I disappeared. I was ashamed about the 40k. Can I pay you 10k a month?",
};

/**
 * @param {object} page  what app.js lends: desk, ask(part), paper(person), end(visit)
 * @param {AbortSignal} signal  "Stop" was pressed
 * @param {(text: string) => void} label  what the little bar says
 */
export async function play({ desk, ask, paper, end }, signal, label) {
  const [say, message] = ["say", "message"].map((id) => document.getElementById(id));
  const button = (form) => document.querySelector(`#${form} .pill`);
  const pause = async (seconds) => { await wait(seconds * 1000); signal.throwIfAborted(); };
  let left = SHEET;
  const speaks = (line) => { left -= countWords(line); desk.speak([line], left); };

  async function type(box, text) {
    box.value = "";
    for (const sign of calm() ? [text] : text) {
      box.value += sign;
      box.style.height = "auto";
      box.style.height = `${box.scrollHeight}px`;
      await pause(calm() ? 0.9 : 0.027);
    }
    await pause(0.5);
  }
  async function press(thing) {
    thing.classList.add("pressed");
    await pause(0.32);
    thing.classList.remove("pressed");
  }

  label("Example");
  desk.fresh();
  ask("first", "");
  await pause(0.6);
  await type(say, STORY.first);
  await press(button("mine"));

  ask("talk", "");
  desk.slip(STORY.first);
  desk.aside("He's reading", "reads");
  await pause(0.7);
  speaks(STORY.question);
  await pause(1.9);
  await type(say, STORY.answer);
  await press(button("mine"));

  desk.slip(STORY.answer);
  paper(FEMI);
  speaks(STORY.turn);
  await pause(2);
  const forMe = document.querySelector("[data-does=refuse]");
  forMe.scrollIntoView({ block: "nearest" });
  await press(forMe);
  speaks(STORY.no);
  await pause(3.8);
  await type(message, STORY.message);
  await pause(0.7);
  await press(button("write"));

  end({ first: STORY.first, message: STORY.message, name: FEMI.label, met: true, letter: "example" });
  await pause(5.2);

  label("Example: the next friend");
  desk.fresh();
  left = SHEET;
  ask("hello", "");
  speaks(hello(FEMI));
  await pause(2);
}
