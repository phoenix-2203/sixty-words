// Every number and place that may change, together.

import { homedir } from "node:os";
import { join } from "node:path";

export const PORT = Number(process.env.PORT ?? 8080);
/** Kept outside the code folder, so a new version never overwrites it. */
export const DATA = process.env.SIXTY_DATA ?? join(homedir(), "sixty-data");
export const TOKEN_FILE = process.env.SIXTY_TOKEN_FILE ?? join(homedir(), ".friend-token");

/** Small and quick, and Google gives 500 free answers a day for each. The first one is quicker (measured on 31 December). If it is busy or used up, the other one is asked. */
export const MODELS = ["gemini-3.1-flash-lite", "gemini-3.5-flash-lite"];

/** Fly's free plan allows 3 Sprites: this server and two friends. */
export const PLACES = 2;
export const QUIET_MINUTES = 10;
export const VISITS_PER_DAY = 60;
export const VISITS_PER_BROWSER = 4;
export const VISITS_PER_ADDRESS = 12; // many people on one mobile network can share one address

/** Which folders the web server may show, and where. The page and the server share the word counter. */
export const folders = (path) => [{ from: path("../public"), at: "/" }, { from: path("../shared"), at: "/shared/" }];
