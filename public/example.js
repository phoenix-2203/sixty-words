// "Watch one first": a real visit from runs.js that plays by itself in about 30 seconds.
//
// It is saved in the page. No server and no AI is asked, nothing is sent and nothing is copied, so it also
// works when he can't come. It says so the whole time. Only here does the page type into the boxes,
// and only while nobody else can.

import { calm, wait } from "./motion.js";

/**
 * @param {object[]} steps  one visit from runs.js
 * @param {object} page  what app.js lends: desk, ask(part), paper(person), shows(what he noticed, what they typed), adds(), asks(lines, left, question), end(visit), next(who)
 * @param {AbortSignal} signal  "Stop" was pressed
 */
export async function play(steps, { desk, ask, paper, shows, adds, asks, end, next }, signal) {
  const [say, message] = ["say", "message"].map((id) => document.getElementById(id));
  const pause = async (seconds) => { await wait(seconds * 1000); signal.throwIfAborted(); };
  const talked = { first: "", slips: [], his: [] };
  let part = "first";

  async function type(box, text) {
    box.value = "";
    for (const sign of calm() ? [text] : text) {
      box.value += sign;
      box.style.height = "auto";
      box.style.height = `${box.scrollHeight}px`;
      await pause(calm() ? 0.9 : 0.024);
    }
    await pause(0.4);
  }
  async function press(selector) {
    const thing = document.querySelector(selector);
    thing.scrollIntoView({ block: "nearest" });
    thing.classList.add("pressed");
    await pause(0.32);
    thing.classList.remove("pressed");
  }
  /** Long enough to read it. */
  const read = (text) => pause(0.7 + text.split(" ").length * 0.22);

  const DOES = {
    async you(text) {
      await type(say, text);
      await press("#mine .pill");
      talked.first ||= text;
      talked.slips.push(text);
      ask("talk", "");
      desk.slip(text);
      desk.aside("He's reading", "reads");
      await pause(0.6);
    },
    /** Three days later: the next friend begins. */
    async hello(who) {
      next(who);
      await pause(1.6);
    },
    async he(lines, { left, who, asked }) {
      if (who && part !== "write") paper(who);
      part = who ? "write" : part;
      talked.his.push(...lines);
      if (asked) asks(lines, left, asked);
      else desk.speak(lines, left);
      await read(lines.join(" "));
    },
    press: () => press("[data-does=refuse]"),
    async message(text) { await type(message, text); },
    async done(seen) {
      await press("#write > .pill");
      talked.his.push(...seen.lines);
      await shows(seen, talked.slips);
      await read(seen.lines.join(" "));
      if (!seen.missing) return;
      await press("[data-does=add]");
      adds();
      await pause(1);
    },
    async end({ name, letter, seconds }) {
      await press("#take");
      end({ ...talked, message: message.value, name, met: true, letter, gone: { where: "Fly.io", seconds } });
      await pause(5);
    },
    async next(who) {
      next(who);
      await pause(2);
    },
  };

  desk.fresh();
  ask("first", "");
  await pause(0.5);
  for (const step of steps) for (const [what, more] of Object.entries(step)) if (DOES[what]) await DOES[what](more, step);
}
