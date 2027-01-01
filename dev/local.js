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
import * as config from "../server/config.js";
import { Friends } from "../server/friends.js";
import { Known } from "../server/known.js";
import { Limits } from "../server/limits.js";
import { Mind } from "../server/mind.js";
import { OwnAi } from "../server/own-ai.js";
import { Push } from "../server/push.js";
import { Reminders } from "../server/reminders.js";
import { Sent } from "../server/sent.js";
import { Visits } from "../server/visits.js";
import { Voice, recordings } from "../server/voice.js";
import { LocalSprites } from "./local-sprites.js";
import { PretendAi } from "./pretend-ai.js";

const folder = (path) => fileURLToPath(new URL(path, import.meta.url));
const slow = Number(process.env.SLOW ?? 1);
const sprites = new LocalSprites({ slow });
if (process.env.FLY === "down") sprites.fail.create = 503;
const ai = new PretendAi({ slow, down: process.env.AI === "down" });

const visits = new Visits({
  sprites,
  friends: new Friends({ sprites }),
  mind: new Mind({ ai, readers: ["pretend"], guards: ["pretend"], judges: config.JUDGES, known: new Known(folder("../content/known.json")) }),
  own: new OwnAi(),
  limits: new Limits({ file: join(mkdtempSync(join(tmpdir(), "sixty-")), "today.json"), perDay: 1000, perBrowser: 1000, perAddress: 1000 }),
  sent: new Sent({ file: join(process.env.DATA ?? mkdtempSync(join(tmpdir(), "sixty-")), "sent.json") }),
  awake: new Awake({ call: () => {} }),
  places: Number(process.env.PLACES ?? config.PLACES),
  quietMinutes: Number(process.env.QUIET ?? config.QUIET_MINUTES),
  asks: config.ASKS || process.env.ASKS === "yes",
});

const voice = new Voice({ recorded: recordings(folder("../voice")), find: () => Promise.reject(new Error("only on the Sprite")) });
const data = process.env.DATA ?? mkdtempSync(join(tmpdir(), "sixty-"));
const push = new Push({ file: join(data, "signal-key.pem"), fetch: async () => (console.log("a signal would be sent now"), { status: 201 }) });
const reminders = new Reminders({ file: join(data, "reminders.json"), push, awake: { hold() {} }, alarm: { set() {} } });
createApp({ visits, voice, reminders, folders: config.folders(folder) }).listen(config.PORT, "127.0.0.1", () => console.log(`open: http://localhost:${config.PORT}`));
setInterval(() => visits.sweep(), 1000);
process.on("unhandledRejection", (error) => console.error("unexpected:", error?.message));
