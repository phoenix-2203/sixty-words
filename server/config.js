// Every number and place that may change, together.

import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export const PORT = Number(process.env.PORT ?? 8080);
/** Kept outside the code folder, so a new version never overwrites it. */
export const DATA = process.env.SIXTY_DATA ?? join(homedir(), "sixty-data");
export const TOKEN_FILE = process.env.SIXTY_TOKEN_FILE ?? join(homedir(), ".friend-token");

export const FIRST_ENVELOPE = readFileSync(new URL("../content/first-envelope.txt", import.meta.url), "utf8").trim();

/** Google's free limit is about 20 letters a day for each of these. The next one is asked when one is busy or used up. */
export const LETTER_MODELS = ["gemini-helium", "gemini-3.6-flash", "gemini-3.8-flash", "gemini-3-flash-preview", "gemini-4-hydrogen"];
/** Small and quick, with a much larger free limit. Good enough to choose, not to write. */
export const SMALL_MODEL = "gemini-3.5-flash-lite";

/** Fly's free plan allows 3 Sprites: this server and two friends. */
export const DESKS = 2;
export const QUIET_MINUTES = 10;
export const PLAYS_PER_DAY = 60;
export const PLAYS_PER_BROWSER = 4;
export const PLAYS_PER_ADDRESS = 12; // many people on one mobile network can share one address

/** Which folders the web server may show, and where. The page and the server share the word counter. */
export const folders = (path) => [{ from: path("../public"), at: "/" }, { from: path("../shared"), at: "/shared/" }];
