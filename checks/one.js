// One visit against the real app, with the time of every step.
//   node checks/one.js "i never thanked my aunt" "that i ate because of her" "beans"

import { player, status } from "./play.js";

const [first = "i never thanked my aunt for feeding me when i was broke", ...answers] = process.argv.slice(2);
const show = (name, { ms, lines, left, phase, letter, care, proof, who }) => console.log(`${name.padEnd(9)} ${String(ms).padStart(5)} ms  ${care ? `HELP PAGE (${care})` : letter ? `letter: ${letter}` : proof !== undefined ? JSON.stringify(proof) : `${left} left, ${phase}, for ${who?.label ?? "nobody"}: ${lines.join(" / ")}`}`);

console.log(JSON.stringify(await status()));
const him = player();
let answer = await him.start(first);
show("start", answer);
for (const words of answers.length ? answers : ["that i ate because of her", "beans. every day"]) {
  if (answer.phase !== "talk") break;
  answer = await him.tell(words);
  show("tell", answer);
}
if (!answer.care) {
  if (answer.phase === "talk") show("write", await him.write());
  show("refuse", await him.refuse());
  show("look", { ...(await him.look()), lines: ["(his notes, read from his computer)"] });
  show("finish", await him.finish("Aunty, I still think about the beans. Thank you."));
  show("proof", await him.proof());
}
console.log(JSON.stringify(await status()));
