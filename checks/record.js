// Plays one real game and writes it down for the 40-second replay on the first page:
//   node checks/record.js > public/replay.json

import { sitDown } from "./visitor.js";

const ANSWER = "My aunt. She paid my school fees.";
const visitor = await sitDown();
if (visitor.refused) throw new Error(visitor.refused);

const first = await visitor.ask();
await visitor.reply(ANSWER);
const desk = await visitor.run("ls");
const kind = await visitor.run("file photo.jpg");
const second = await visitor.ask();
await visitor.run("tar -xf photo.jpg");
const opened = await visitor.letter();
const { proof } = await visitor.goodbye();

console.log(JSON.stringify({
  about: `A real play from ${new Date().toISOString().slice(0, 10)}, shown in 40 seconds.`,
  events: [
    { at: 1, said: first.said },
    { at: 6.5, aside: `The visitor answers: ${ANSWER}` },
    { at: 9, typed: "ls", screen: desk.output },
    { at: 11.5, typed: "file photo.jpg", screen: kind.output },
    { at: 15, said: second.said },
    { at: 19, typed: "tar -xf photo.jpg" },
    { at: 21.5, letter: opened.letter, lasts: 12.5 },
    { at: 35.5, aside: `Goodbye. His computer is deleted. Fly answers ${proof.answer}: it does not exist.` },
    { at: 40, aside: `Goodbye. His computer is deleted. Fly answers ${proof.answer}: it does not exist.` },
  ],
}, null, 1));
