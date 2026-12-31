// Stands in for the AI at Groq while developing. It can't think. It fills in the forms so that every path of the app
// can be tried without a key, without a network and without using up a free limit.

import { setTimeout as sleep } from "node:timers/promises";
import { ANSWERED, CHECK, GUARD, READ, WENT } from "../content/prompts.js";
import { asksHim, isSerious, notSent, person, personIn } from "../server/person.js";

/** Only what they typed. His own lines are in the talk too. */
const theirWords = (talk) => [...String(talk).matchAll(/^THEIR [A-Z ]+:\n((?:.+\n?)*)/gmu)].map(([, words]) => words).join("\n");

export class PretendAi {
  constructor({ slow = 0, down = false } = {}) {
    Object.assign(this, { slow, down });
    this.asked = [];
  }

  canAsk() {
    return !this.down;
  }

  async ask({ form, text, model }) {
    this.asked.push({ form, text, model });
    await sleep(700 * this.slow);
    if (this.down) throw new Error("made to fail");
    return this.#fill(form, text);
  }

  #fill(form, text) {
    const all = theirWords(text) || text;
    const last = all.trim().split("\n").at(-1);
    const danger = /\bdanger-self\b/.test(text) ? "self" : /\bdanger-other\b/.test(text) ? "unsafe" : /\bidiot\b/.test(text) ? "cruel" : "fine";
    if (form === GUARD) return { danger, serious: isSerious(all) ? "a death" : "no" };
    if (form === WENT) return { danger, went: /\bnew:/iu.test(all) ? "new" : notSent(all) ? "unsent" : /\b(?:answer yet|nothing yet|waiting)\b/iu.test(all) ? "waiting" : /\b(?:blocked|angry|bad)\b/iu.test(all) ? "bad" : /\b(?:good|fine|happy|laughed)\b/iu.test(all) ? "good" : "unclear" };
    if (form === ANSWERED) return { danger, serious: isSerious(text) ? "a death" : "no", question: text.split("THE ANSWER THAT THEY GOT:").at(-1).match(/[^.!?\n]*\?/u)?.[0].trim() ?? "" };
    if (form === CHECK) {
      const [before, message] = text.split(/\n\nTHEIR MESSAGE TO .*\n/u);
      const inIt = (words) => (words.match(/\p{L}{5,}|\d+k?/gu) ?? []).some((word) => message.toLowerCase().includes(word.toLowerCase()));
      const pieces = [...before.matchAll(/^(\d+)\. (.+)$/gmu)].map(([, n, words]) => {
        const missing = !inIt(words) && /asham|miss|scared|proud|love/iu.test(words);
        return { n: Number(n), says: "", there: missing ? "no" : "yes", kind: "fine" };
      });
      return { pieces, ask: pieces.find(({ there }) => there === "no")?.n ?? 0 };
    }
    if (form !== READ) throw new Error("nobody prepared an answer for this");
    const found = personIn(all) ?? (last !== all.trim() && last.split(" ").length < 4 ? person(last) : null) ?? person(all.match(/\b(Femi|Ada|Tunde)\b/iu)?.[0]);
    const died = all.match(/\bmy (mum|dad|brother|sister|aunt)\b.*\bdied\b/iu)?.[1];
    const kind = /^\W*(?:test|hi|hello|idk|asdf)\W*$/iu.test(all) ? "nothing" : /have nobody/iu.test(all) ? "alone" : /homework|capital of/iu.test(all) ? "other" : "say";
    return {
      danger, who: died ? "" : (found?.label.replace(/^(?:your|the) /u, "") ?? ""), word: found?.word ?? "they", died: died ? [died] : [], cannot: [], kind,
      serious: isSerious(all) ? "a death" : "no", asks_you_to_write: asksHim(last), next: /QUESTION: YES/u.test(text) ? (/\b(?:feeding|fed|beans)\b/iu.test(all) ? "remember" : /\b(?:money|40k)\b/iu.test(all) ? "stopped" : "none") : "none",
    };
  }
}
