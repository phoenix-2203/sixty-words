// Every number and place that may change, together.

import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export const PORT = Number(process.env.PORT ?? 8080);
/** Kept outside the code folder, so a new version never overwrites it. */
export const DATA = process.env.SIXTY_DATA ?? join(homedir(), "sixty-data");
export const TOKEN_FILE = process.env.SIXTY_TOKEN_FILE ?? join(homedir(), ".friend-token");

export const FIRST_ENVELOPE = readFileSync(new URL("../content/first-envelope.txt", import.meta.url), "utf8").trim();

/** Fly's free plan allows 3 Sprites: this server and two friends. */
export const DESKS = 2;
export const QUIET_MINUTES = 10;
export const PLAYS_PER_DAY = 60;
export const PLAYS_PER_BROWSER = 4;
export const PLAYS_PER_ADDRESS = 12; // many people on one mobile network can share one address

/** Which folders the web server may show, and where. The page and the server share the word counter. */
export const folders = (path) => [{ from: path("../public"), at: "/" }, { from: path("../shared"), at: "/shared/" }];
