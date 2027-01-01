// Makes the free copy of the page for GitHub Pages. No server belongs to it, so the AI friend can't come there.
// "Watch one first" works, and so does writing your own message. Nothing that is typed there is sent anywhere.
//
//   node bin/copy.js <new folder>        bin/pages.sh makes it and puts it online

import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const ADDRESS = "https://phoenix-2203.github.io/sixty-words/";
const here = (path) => fileURLToPath(new URL(path, import.meta.url));

export function makeCopy(folder) {
  mkdirSync(folder, { recursive: true });
  cpSync(here("../public"), folder, { recursive: true });
  cpSync(here("../shared"), `${folder}/shared`, { recursive: true });
  let page = readFileSync(`${folder}/index.html`, "utf8");
  const change = (from, to) => {
    if (!page.includes(from)) throw new Error(`index.html has no ${from}`);
    page = page.replace(from, to);
  };
  change('<html lang="en">', '<html lang="en" data-copy>'); // app.js looks for this
  change('<p id="reader" class="small" data-in="first hello">An AI reads this, at the company Groq. It isn\'t stored or used for training. 18+.</p>',
    '<p id="reader" class="small" data-in="first hello">This is a copy. The AI friend can\'t come here, and nothing that you type is sent.</p>');
  change('<h2 id="how-title" tabindex="-1">How it works</h2>',
    '<h2 id="how-title" tabindex="-1">How it works</h2>\n    <p>This is a copy of the page, without the AI friend. This is how the real one works:</p>');
  page = page.replaceAll(/https:\/\/[\w-]+\.sprites\.app\//gu, ADDRESS); // the picture for link previews
  writeFileSync(`${folder}/index.html`, page);
  writeFileSync(`${folder}/.nojekyll`, ""); // GitHub, please take the files as they are
}

if (process.argv[1] === fileURLToPath(import.meta.url)) makeCopy(process.argv[2]);
