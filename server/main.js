// Starts the app on the Sprite called sixty-front.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";
import { Awake } from "./awake.js";
import * as config from "./config.js";
import { Friends } from "./friends.js";
import { Groq } from "./groq.js";
import { Known } from "./known.js";
import { Limits } from "./limits.js";
import { Mind } from "./mind.js";
import { OwnAi } from "./own-ai.js";
import { Push } from "./push.js";
import { Alarm, Reminders } from "./reminders.js";
import { Sent } from "./sent.js";
import { Sprites } from "./sprites.js";
import { Visits } from "./visits.js";
import { Voice, recordings } from "./voice.js";

const folder = (path) => fileURLToPath(new URL(path, import.meta.url));
const sprites = new Sprites({ token: readFileSync(config.TOKEN_FILE, "utf8").trim() });

const awake = new Awake({ needed: () => reminders.isSoon });
const reminders = new Reminders({ file: `${config.DATA}/reminders.json`, push: new Push({ file: `${config.DATA}/signal-key.pem` }), awake, alarm: new Alarm() });
const ai = new Groq();
const visits = new Visits({
  sprites,
  friends: new Friends({ sprites }),
  mind: new Mind({ ai, readers: config.READERS, guards: config.GUARDS, checkers: config.CHECKERS, judges: config.JUDGES, known: new Known(folder("../content/known.json")) }),
  own: ownAi(),
  limits: new Limits({ file: `${config.DATA}/today.json`, perDay: config.VISITS_PER_DAY, perBrowser: config.VISITS_PER_BROWSER, perAddress: config.VISITS_PER_ADDRESS }),
  sent: new Sent({ file: `${config.DATA}/sent.json` }),
  awake,
  places: config.PLACES,
  quietMinutes: config.QUIET_MINUTES,
  asks: config.ASKS,
});

const voice = new Voice({ recorded: recordings(folder("../voice")), perDay: config.SENTENCES_PER_DAY });
createApp({ visits, voice, reminders, folders: config.folders(folder) }).listen(config.PORT, "0.0.0.0", () => console.log(`open on port ${config.PORT}`));

visits.clearOrphans().catch((error) => console.error("orphans:", error.message));
setInterval(() => {
  visits.sweep().catch((error) => console.error("sweep:", error.message));
  reminders.ring().catch((error) => console.error("ring:", error.message));
}, 20_000);

// One broken visit must never end the other one.
process.on("unhandledRejection", (error) => console.error("unexpected:", error?.message));

// Only for the owner, in the log on this Sprite: how many free answers each AI model still gives today.
let told = "{}";
setInterval(() => {
  const left = JSON.stringify(Object.fromEntries(Object.entries(ai.limits).map(([model, limit]) => [model.split("/").at(-1), limit.left])));
  if (left !== told) console.log(`free AI answers left: ${told = left}`);
}, 30_000).unref();

/** Our own small AI. If its file is broken, a list of words does its work. */
function ownAi() {
  try {
    return new OwnAi();
  } catch (error) {
    console.error("own ai:", error.message);
  }
}
