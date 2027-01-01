// "Should the next friend ask how it went?" The server and the page both use this file.

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

export const TIMES = {
  minute: { says: "In 1 minute", ms: MINUTE },
  day: { says: "Tomorrow", ms: DAY },
  days: { says: "In 3 days", ms: 3 * DAY },
};

/** The free credit at Fly.io ends on 6 January 2027. After that nobody is there to send anything. */
export const LAST_MOMENT = Date.parse("2027-01-06T08:00:00Z");

/** What can really be promised now. */
export const choices = (now = Date.now()) => Object.keys(TIMES).filter((name) => now + TIMES[name].ms <= LAST_MOMENT);
