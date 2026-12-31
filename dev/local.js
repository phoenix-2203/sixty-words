// Runs the whole app on this machine: no Fly, no AI, no cost.
//   npm run dev                then open http://localhost:8080
//   AI=down npm run dev        the AI does not answer
//   FLY=down npm run dev       no computer can be made

import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "../server/app.js";
import { Awake } from "../server/awake.js";
import { Care } from "../server/care.js";
import * as config from "../server/config.js";
import { Friends } from "../server/friends.js";
import { Limits } from "../server/limits.js";
import { Mind } from "../server/mind.js";
import { Sent } from "../server/sent.js";
import { Visits } from "../server/visits.js";
import { LocalSprites } from "./local-sprites.js";
import { PretendAi } from "./pretend-ai.js";

const slow = Number(process.env.SLOW ?? 1);
const sprites = new LocalSprites({ slow });
if (process.env.FLY === "down") sprites.fail.create = 503;
const gemini = new PretendAi({ slow, down: process.env.AI === "down" });
const models = ["pretend"];

const visits = new Visits({
  sprites,
  friends: new Friends({ sprites }),
  care: new Care({ gemini, models }),
  mind: new Mind({ gemini, models }),
  limits: new Limits({ file: join(mkdtempSync(join(tmpdir(), "sixty-")), "today.json"), perDay: 1000, perBrowser: 1000, perAddress: 1000 }),
  sent: new Sent({ folder: process.env.DATA ?? mkdtempSync(join(tmpdir(), "sixty-")) }),
  awake: new Awake({ call: () => {} }),
  places: Number(process.env.PLACES ?? config.PLACES),
  quietMinutes: Number(process.env.QUIET ?? config.QUIET_MINUTES),
});

const folder = (path) => fileURLToPath(new URL(path, import.meta.url));
createApp({ visits, folders: config.folders(folder) }).listen(config.PORT, "127.0.0.1", () => console.log(`open: http://localhost:${config.PORT}`));
setInterval(() => visits.sweep(), 1000);
process.on("unhandledRejection", (error) => console.error("unexpected:", error?.message));
