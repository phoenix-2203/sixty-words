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
if (!(await visitor.goodbye()).proof) throw new Error("he is not gone");

console.log(JSON.stringify({
  about: `A real play from ${new Date().toISOString().slice(0, 10)}, shown in 40 seconds.`,
  events: [
    { at: 0.4, aside: "He had this desk before you. He leaves today." },
    { at: 4.2, said: first.said },
    { at: 9.4, aside: `The visitor answers: ${ANSWER}` },
    { at: 11.8, typed: "ls", screen: desk.output },
    { at: 13.8, typed: "file photo.jpg", screen: kind.output },
    { at: 16.4, said: second.said },
    { at: 20, typed: "tar -xf photo.jpg" },
    { at: 22, letter: opened.letter, lasts: 12 },
    { at: 35.2, aside: "He's gone.", gone: true },
    { at: 40, aside: "He's gone." },
  ],
}, null, 1));
