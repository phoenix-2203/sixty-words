// Three people press Start at the same moment. Two get a desk, the third is told to wait.
// Then both play to the end at the same time, and the third can sit down.

import { http, sitDown, sprites } from "./visitor.js";

const seconds = (from) => Math.round((Date.now() - from) / 100) / 10;
const start = Date.now();
const three = await Promise.all([sitDown(), sitDown(), sitDown()]);
const seated = three.filter((visitor) => !visitor.refused);
console.log("seated:", seated.length, "| the third hears:", three.find((visitor) => visitor.refused)?.refused, "|", seconds(start), "s");
console.log("first page now says:", (await http("GET", "/api/status")).answer);

const play = async (visitor, answer) => {
  const said = [];
  said.push(...(await visitor.ask()).said);
  await visitor.reply(answer);
  await visitor.run("ls");
  await visitor.run("file photo.jpg");
  said.push(...(await visitor.ask()).said);
  await visitor.run("tar -xf photo.jpg");
  const { letter, left } = await visitor.letter();
  const { proof } = await visitor.goodbye();
  return { said, left, words: letter.split(/\s+/).length, answer: proof.answer, seconds: proof.seconds };
};
console.log(await Promise.all(seated.map((visitor, i) => play(visitor, ["My aunt.", ""][i]))));

const next = await sitDown();
console.log("after both left, the third gets:", next.refused ?? "a desk");
await next.run("tar -xf photo.jpg");
await next.letter();
console.log("deleted:", (await next.goodbye()).proof.answer, "| computers left behind:", (await sprites().list()).length);
