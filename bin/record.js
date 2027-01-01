// Records everything that he can say without a name in it, once, in his voice. Runs only on the Sprite called sixty-front:
//   node bin/record.js voice
// A line that is recorded already is not made again, because every new one uses some of the free credit at Deepgram.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fit } from "../friend/fit.js";
import { LETTERS } from "../friend/letters.js";
import * as LINES from "../friend/lines.js";
import { KEPT, Visit } from "../friend/visit.js";
import { Voice } from "../server/voice.js";
import { sentences } from "../shared/sentences.js";
import { SHEET } from "../shared/words.js";

const folder = process.argv[2];
const all = (value) => (typeof value === "string" ? [value] : Array.isArray(value) ? value.flatMap(all) : Object.values(value).flatMap(all));
const SAID = [LINES.EASY, LINES.WHO, LINES.NOTHING, LINES.ALONE, LINES.OTHER, LINES.ABOUT_THEM, LINES.WHO_ELSE, LINES.STOPS, LINES.WORST, LINES.THEN, LINES.MIRROR, LINES.HOW_LONG, LINES.ASKED, LINES.ENDS, Object.values(LINES.SECOND).map(([line]) => line), LINES.WENT, LINES.MORE, LINES.KEEPS_THEM, LINES.TURNS, LINES.REFUSALS, LINES.CANT_THINK, LINES.TOLD, LINES.KNOWS, LINES.DO_THEY_KNOW, LINES.ALL_THERE, LINES.THEN_TELL_ME, LINES.TOLD_ME, LINES.STAYS];
const SOMEBODY = "Zzz";
const KINDS = ["she", "he", "they"];
const from = (first, last) => Array.from({ length: last - first + 1 }, (_, i) => first + i);
const SAID_IT_IN = from(3, 12); // words, in what they would say if it was easy
const LEFT = from(10, 49); // what he can have left when he says no for the first time

/** Everything that he can say, for a she, a he and a they. The person is called Zzz here. */
function* everything() {
  for (const word of KINDS) {
    const visit = new Visit();
    visit.who = { label: SOMEBODY, word };
    for (const line of all(SAID)) {
      if (line.includes("{words}")) for (const n of SAID_IT_IN) yield visit.fill(line.replace("{words}", n));
      else if (!line.includes("{n}")) yield visit.fill(line);
      else if (/\{who\}/iu.test(line)) for (const n of LEFT) yield visit.fill(line.replace("{n}", n)); // the other one is rare
    }
    for (const letters of Object.values(LETTERS)) for (const letter of letters) for (const n of from(KEPT, SHEET)) yield* sentences(fit(visit.fill(letter, { toTheNext: letters !== LETTERS.forYou }), n) ?? "");
  }
}

/** A line without a name is one recording. Of a line with a name, all sentences without the name are recorded. */
export const lines = [...new Set([...everything()].flatMap((line) => (line.includes(SOMEBODY) ? sentences(line) : [line])).filter((line) => line && !line.includes(SOMEBODY)))];

if (folder) {
  mkdirSync(folder, { recursive: true });
  const index = existsSync(`${folder}/lines.json`) ? JSON.parse(readFileSync(`${folder}/lines.json`, "utf8")) : {};
  const voice = new Voice({ perDay: 1000 });
  let letters = 0;
  for (const line of lines) {
    if (index[line]) continue;
    const sound = await voice.make(line);
    if (!sound) throw new Error(`no voice for: ${line}`);
    index[line] = `${createHash("sha256").update(line).digest("hex").slice(0, 12)}.mp3`;
    writeFileSync(`${folder}/${index[line]}`, sound);
    writeFileSync(`${folder}/lines.json`, `${JSON.stringify(index, null, 1)}\n`);
    letters += line.length;
  }
  console.log(`${Object.keys(index).length} lines, ${letters} characters made now`);
}
