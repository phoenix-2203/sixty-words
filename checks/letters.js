// Asks one model for his letter to a few made-up visitors, and shows everything it wrote.
// Run on the server. A person reads the letters: the code can only count and refuse.
//   node checks/letters.js MODEL THINKING NOTES.txt VISITORS.json [WAIT]
// VISITORS.json: [{ "name", "left", "asked", "answer" }]. WAIT: seconds between two questions.

import { readFileSync } from "node:fs";
import { LETTER_PROMPT, tellWriter } from "../content/letter.js";
import { countWords } from "../shared/words.js";
import { fit, whole } from "../server/fit.js";
import { Gemini } from "../server/gemini.js";
import { asLetter, refusal } from "../server/writers.js";

const [model, thinking, notesFile, visitorsFile, wait = "4"] = process.argv.slice(2);
const notes = readFileSync(notesFile, "utf8").split("\n").map((line) => line.trim()).filter(Boolean);

for (const { name, ...request } of JSON.parse(readFileSync(visitorsFile, "utf8"))) {
  const gemini = new Gemini(); // a new one each time, so that one busy answer does not end the whole check
  const start = Date.now();
  const seconds = () => ((Date.now() - start) / 1000).toFixed(1);
  console.log(`\n== ${name}, ${request.left} words left, answer: ${request.answer ?? "-"}`);
  try {
    const { text } = await gemini.ask({ model, thinking, system: LETTER_PROMPT, text: tellWriter({ ...request, notes }), mostTokens: 8000, timeoutMs: 120_000 });
    const letter = asLetter(text);
    const full = whole(letter);
    console.log(`${model}, ${thinking}, ${seconds()} s. ${refusal(letter, request) ?? "passes the checks"}. ${full ? countWords(full) : "?"} words with every piece.`);
    console.log(letter);
    for (const left of [request.left, request.left - 8, request.left - 16]) console.log(`  ${left}: ${fit(letter, left) ?? "does not fit"}`);
  } catch (error) {
    console.log(`${model}, ${thinking}, ${seconds()} s: ${error.message}`);
  }
  await new Promise((resolve) => setTimeout(resolve, Number(wait) * 1000));
}
