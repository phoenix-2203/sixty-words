// The owner's private command. It runs on the server's own disk and has no page.
//
//   node bin/envelopes.js                 what is waiting, and what is open
//   node bin/envelopes.js approve NAME    show it to visitors
//   node bin/envelopes.js remove NAME     delete it, waiting or open

import { DATA, FIRST_ENVELOPE } from "../server/config.js";
import { Envelopes } from "../server/envelopes.js";
import { countWords } from "../shared/words.js";

const envelopes = new Envelopes({ folder: `${DATA}/envelopes`, first: FIRST_ENVELOPE });
const [action = "list", name] = process.argv.slice(2);

const show = (title, list) => {
  console.log(`${title}: ${list.length}`);
  for (const { name, text } of list) console.log(`\n  ${name}  (${countWords(text)} words)\n  ${text}`);
  console.log();
};

try {
  if (action === "approve") envelopes.approve(name);
  else if (action === "remove") envelopes.remove(name);
  else if (action !== "list") throw new Error("Use: list, approve NAME or remove NAME");
  if (action !== "list") console.log(`Done: ${action} ${name}\n`);
  show("Waiting for you", envelopes.list("waiting"));
  show("Open to visitors, besides the first one", envelopes.list("open"));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
