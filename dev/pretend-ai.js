// Stands in for Google's AI while developing. It can't think. It gives answers that have the right form,
// so that every path of the app can be tried without a key, without a network and without using up a free limit.

import { setTimeout as sleep } from "node:timers/promises";
import { ABOUT, CHOOSE, DANGER, QUESTIONS, WENT } from "../content/prompts.js";
import { asksHim, isSerious, notSent, person, personIn } from "../server/person.js";

export class PretendAi {
  constructor({ slow = 0, down = false } = {}) {
    Object.assign(this, { slow, down });
    this.asked = [];
  }

  canAsk() {
    return !this.down;
  }

  async ask({ system, text, model }) {
    this.asked.push({ system, text, model });
    const [seconds, reply] = this.#answer(system, text);
    await sleep(seconds * 1000 * this.slow);
    if (this.down) throw new Error("made to fail");
    return { text: reply, model };
  }

  #answer(system, text) {
    const typed = [...text.matchAll(/THEIR (?:FIRST TEXT|ANSWER):\n(.*)/gu)].map(([, words]) => words);
    if (system === DANGER) return [0.7, /\bdanger-self\b/.test(text) ? "SELF" : /\bdanger-other\b/.test(text) ? "UNSAFE" : /\bidiot\b/.test(text) ? "CRUEL" : "FINE"];
    if (system === WENT) return [0.7, /\bnew:/iu.test(typed[0]) ? "NEW" : notSent(typed[0]) ? "UNSENT" : /\b(?:answer yet|nothing yet|waiting)\b/iu.test(typed[0]) ? "WAITING" : /\b(?:blocked|angry|bad)\b/iu.test(typed[0]) ? "BAD" : /\b(?:good|fine|happy|laughed)\b/iu.test(typed[0]) ? "GOOD" : "UNCLEAR"];
    if (system === ABOUT) {
      const all = typed.join(" ");
      const named = typed.length > 1 && typed.at(-1).split(" ").length < 4 ? person(typed.at(-1)) : null;
      const found = personIn(all) ?? named ?? person(all.match(/\b(Femi|Ada|Tunde)\b/iu)?.[0]);
      const died = all.match(/\bmy (mum|dad|brother|sister|aunt)\b.*\bdied\b/iu)?.[1];
      const kind = /^\W*(test|hi|hello|idk|asdf)\W*$/iu.test(all) ? "nothing" : /got the job|i passed/iu.test(all) ? "news" : /have nobody/iu.test(all) ? "alone" : /homework|capital of/iu.test(all) ? "other" : "say";
      return [0.8, JSON.stringify({ who: died ? "" : (found?.label.replace(/^(your|the) /u, "") ?? ""), word: found?.word ?? "they", died: died ? [died] : [], cannot: [], kind, serious: isSerious(all), asks_you_to_write: asksHim(typed.at(-1) ?? ""), sore: false, never: /\bbeans\b/iu.test(all) ? "eaten beans" : "" })];
    }
    if (system === QUESTIONS) return [4, "What did you usually eat?\nDoes anybody else know?\nWhen did you last talk?\nWhat happened then?"];
    if (system === CHOOSE) return [2, "1"];
    throw new Error("nobody prepared an answer for this");
  }
}
