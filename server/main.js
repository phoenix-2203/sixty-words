// Starts the game on the Sprite called sixty-front.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";
import { Awake } from "./awake.js";
import { Care } from "./care.js";
import * as config from "./config.js";
import { Desks } from "./desks.js";
import { Envelopes } from "./envelopes.js";
import { Gemini } from "./gemini.js";
import { Hints } from "./hints.js";
import { Letters } from "./letters.js";
import { Limits } from "./limits.js";
import { Sprites } from "./sprites.js";

const gemini = new Gemini();
const desks = new Desks({
  sprites: new Sprites({ token: readFileSync(config.TOKEN_FILE, "utf8").trim() }),
  hints: new Hints({ gemini }),
  letters: new Letters(),
  care: new Care({ gemini }),
  limits: new Limits({ file: `${config.DATA}/today.json`, perDay: config.PLAYS_PER_DAY, perBrowser: config.PLAYS_PER_BROWSER, perAddress: config.PLAYS_PER_ADDRESS }),
  envelopes: new Envelopes({ folder: `${config.DATA}/envelopes`, first: config.FIRST_ENVELOPE }),
  awake: new Awake(),
  desks: config.DESKS,
  quietMinutes: config.QUIET_MINUTES,
});

const folder = (path) => fileURLToPath(new URL(path, import.meta.url));
createApp({ desks, folders: config.folders(folder) }).listen(config.PORT, "0.0.0.0", () => console.log(`open on port ${config.PORT}`));

desks.clearOrphans().catch((error) => console.error("orphans:", error.message));
setInterval(() => desks.sweep().catch((error) => console.error("sweep:", error.message)), 20_000);

// One broken play must never end the other one.
process.on("unhandledRejection", (error) => console.error("unexpected:", error?.message));
