// Runs the whole game on this machine: no Fly, no AI, no cost.
//   npm run dev      then open http://localhost:8080

import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "../server/app.js";
import { Awake } from "../server/awake.js";
import { Care } from "../server/care.js";
import * as config from "../server/config.js";
import { Desks } from "../server/desks.js";
import { Envelopes } from "../server/envelopes.js";
import { Hints } from "../server/hints.js";
import { Letters } from "../server/letters.js";
import { Limits } from "../server/limits.js";
import { LocalSprites } from "./local-sprites.js";

const data = mkdtempSync(join(tmpdir(), "sixty-"));
const gemini = { ask: async () => { throw new Error("no model here"); } };
const desks = new Desks({
  sprites: new LocalSprites({ slow: Number(process.env.SLOW ?? 1) }),
  hints: new Hints({ gemini }),
  letters: new Letters(),
  care: new Care({ gemini }),
  limits: new Limits({ file: join(data, "today.json"), perDay: 1000, perBrowser: 1000, perAddress: 1000 }),
  envelopes: new Envelopes({ folder: join(data, "envelopes"), first: config.FIRST_ENVELOPE }),
  awake: new Awake({ call: () => {} }),
  desks: config.DESKS,
  quietMinutes: Number(process.env.QUIET ?? config.QUIET_MINUTES),
});

const folder = (path) => fileURLToPath(new URL(path, import.meta.url));
createApp({ desks, folders: config.folders(folder) }).listen(config.PORT, "127.0.0.1", () => console.log(`open: http://localhost:${config.PORT}`));
setInterval(() => desks.sweep(), 1000);
