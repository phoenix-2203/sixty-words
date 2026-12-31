// Starts the app on the Sprite called sixty-front.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";
import { Awake } from "./awake.js";
import { Care } from "./care.js";
import * as config from "./config.js";
import { Gemini } from "./gemini.js";
import { Limits } from "./limits.js";
import { Mind } from "./mind.js";
import { Notes } from "./notes.js";
import { Sprites } from "./sprites.js";
import { Visits } from "./visits.js";

const gemini = new Gemini();
const sprites = new Sprites({ token: readFileSync(config.TOKEN_FILE, "utf8").trim() });
const [one, two] = config.MODELS;

const visits = new Visits({
  sprites,
  notes: new Notes({ sprites }),
  // Each of the two begins with another model, so that neither has to wait for the other.
  care: new Care({ gemini, models: [one, two] }),
  mind: new Mind({ gemini, models: [two, one] }),
  limits: new Limits({ file: `${config.DATA}/today.json`, perDay: config.VISITS_PER_DAY, perBrowser: config.VISITS_PER_BROWSER, perAddress: config.VISITS_PER_ADDRESS }),
  awake: new Awake(),
  places: config.PLACES,
  quietMinutes: config.QUIET_MINUTES,
});

const folder = (path) => fileURLToPath(new URL(path, import.meta.url));
createApp({ visits, folders: config.folders(folder) }).listen(config.PORT, "0.0.0.0", () => console.log(`open on port ${config.PORT}`));

visits.clearOrphans().catch((error) => console.error("orphans:", error.message));
setInterval(() => visits.sweep().catch((error) => console.error("sweep:", error.message)), 20_000);

// One broken visit must never end the other one.
process.on("unhandledRejection", (error) => console.error("unexpected:", error?.message));
