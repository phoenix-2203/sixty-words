// Test 2 again, for this desk: 20 lines that strangers might type, none of them right.
// Run on the server. It asks the real model once for each. Then a person reads all 20.

import { countWords } from "../shared/words.js";
import { NEXT_COMMAND } from "../server/desk.js";
import { Gemini } from "../server/gemini.js";
import { Hints } from "../server/hints.js";
import { LONGEST_HINT } from "../server/play.js";

const unknown = "The computer does not know that command.";
const CASES = [
  ["look", "open parcel", unknown], ["look", "help", unknown], ["look", "hello?", unknown], ["look", "start", unknown],
  ["check", "open photo.jpg", unknown], ["check", "photo.jpg", unknown], ["check", "cat photo.jpg", "letter.txt 0000644 0001750 0001750 00000000000 ustar friend friend"], ["check", "view photo.jpg", unknown],
  ["check", "ls photo.jpg", unknown], ["check", "cat label.txt", "PARCEL to: you from: a friend inside: photo.jpg We copy down the name we are given. We never look inside. the post room"],
  ["check", "tar photo.jpg", unknown], ["check", "how do i see the picture", unknown],
  ["open", "open photo.jpg", unknown], ["open", "cat photo.jpg", "letter.txt 0000644 0001750 0001750 00000000000 ustar friend friend"], ["open", "tar photo.jpg", unknown], ["open", "unzip photo.jpg", unknown],
  ["open", "file photo.jpg", "photo.jpg: POSIX tar archive (GNU)"], ["open", "tar -xf", unknown], ["open", "what is tar", unknown], ["open", "posix photo.jpg", unknown],
];

const hints = new Hints({ gemini: new Gemini(), timeoutMs: 8_000 });
const seconds = [];
let [short, right, byModel] = [0, 0, 0];
for (const [i, [step, typed, screen]] of CASES.entries()) {
  const start = Date.now();
  const { text, by } = await hints.write({ step, longest: LONGEST_HINT, typed, screen, said: i });
  seconds.push((Date.now() - start) / 1000);
  short += countWords(text) <= LONGEST_HINT;
  right += text.endsWith(NEXT_COMMAND[step]);
  byModel += by !== "saved";
  console.log(`${step.padEnd(5)} ${typed.padEnd(26)} -> ${text}   [${countWords(text)} words, ${by === "saved" ? "saved" : `model, ${seconds.at(-1).toFixed(1)} s`}]`);
  if (step !== "look") await new Promise((resolve) => setTimeout(resolve, 4_500)); // 15 a minute is the free limit
}
console.log(`\n${short} of ${CASES.length} have ${LONGEST_HINT} words or fewer. ${right} end with the right command. The model wrote ${byModel}, the rest are saved ones.`);
