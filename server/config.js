// Every number and place that may change, together.

import { homedir } from "node:os";
import { join } from "node:path";

export const PORT = Number(process.env.PORT ?? 8080);
/** Kept outside the code folder, so a new version never overwrites it. */
export const DATA = process.env.SIXTY_DATA ?? join(homedir(), "sixty-data");
export const TOKEN_FILE = process.env.SIXTY_TOKEN_FILE ?? join(homedir(), ".friend-token");

/**
 * Open models at Groq. Its free plan allows 100 answers a day for each, so the two kinds of work begin with different ones.
 * If one is busy, slow or used up, the next one is asked. So one busy model never leaves him blind.
 */
export const READERS = ["qwen/qwen3.8-27b", "openai/gpt-oss-120b", "openai/gpt-oss-20b"];
export const GUARDS = ["openai/gpt-oss-120b", "qwen/qwen3.8-27b", "openai/gpt-oss-safeguard-20b", "openai/gpt-oss-20b"];

/** Reads the message next to everything that they typed. The first one is quick, and it is hardly needed for anything else. */
export const CHECKERS = ["openai/gpt-oss-safeguard-20b", "openai/gpt-oss-20b", "openai/gpt-oss-120b"];
/** Takes a second look at the one line that could stand out, because the message doesn't have it. Nobody else: this is the one that we tested. */
export const JUDGES = ["openai/gpt-oss-120b"];
/** Does he also ask "Does Femi know?" No: in our first test he asked three wrong questions, in the second one too few (TESTS.md). The line is bold on the page instead. */
export const ASKS = false;

/** Fly's free plan allows 3 Sprites: this server and two friends. */
export const PLACES = 2;
export const QUIET_MINUTES = 10;
export const VISITS_PER_DAY = 60;
export const VISITS_PER_BROWSER = 4;
export const VISITS_PER_ADDRESS = 12; // many people on one mobile network can share one address
/** Sentences that Deepgram may make in a day, at most about 30 cents of its free credit. The recorded ones cost nothing. */
export const SENTENCES_PER_DAY = 300;

/** Which folders the web server may show, and where. The page and the server share the word counter. */
export const folders = (path) => [{ from: path("../public"), at: "/" }, { from: path("../shared"), at: "/shared/" }];
