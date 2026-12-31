// Records every line of his that never changes, once, in his voice. Runs only on the Sprite called sixty-front:
//   node bin/record.js voice
// A line that is recorded already is not made again, because every new one uses some of the free credit at Deepgram.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import * as LINES from "../friend/lines.js";
import { Visit } from "../friend/visit.js";
import { Voice } from "../server/voice.js";

const folder = process.argv[2];
const all = (value) => (typeof value === "string" ? [value] : Array.isArray(value) ? value.flatMap(all) : Object.values(value).flatMap(all));
const SAID = [LINES.EASY, LINES.WHO, LINES.NOTHING, LINES.ALONE, LINES.OTHER, LINES.WHO_ELSE, Object.values(LINES.SECOND).map(([line]) => line), LINES.WENT, LINES.MORE, LINES.KEEPS_THEM, LINES.TURNS, LINES.REFUSALS, LINES.CANT_THINK, LINES.THEN_TELL_ME, LINES.TOLD_ME, LINES.STAYS];

/** Lines without a name or a number, for a she, a he and a they. */
export const lines = [...new Set(all(SAID).filter((line) => !/\{(?:who|n|gone)\}/iu.test(line)).flatMap((line) => ["she", "he", "they"].map((word) => {
  const visit = new Visit();
  visit.who = { label: "that person", word };
  return visit.fill(line);
})))];

if (folder) {
  mkdirSync(folder, { recursive: true });
  const index = existsSync(`${folder}/lines.json`) ? JSON.parse(readFileSync(`${folder}/lines.json`, "utf8")) : {};
  const voice = new Voice();
  let letters = 0;
  for (const line of lines) {
    if (index[line]) continue;
    const sound = await voice.say(line, voice.ticket(line));
    if (!sound) throw new Error(`no voice for: ${line}`);
    index[line] = `${createHash("sha256").update(line).digest("hex").slice(0, 12)}.mp3`;
    writeFileSync(`${folder}/${index[line]}`, sound);
    writeFileSync(`${folder}/lines.json`, `${JSON.stringify(index, null, 1)}\n`);
    letters += line.length;
  }
  console.log(`${Object.keys(index).length} lines, ${letters} characters made now`);
}
