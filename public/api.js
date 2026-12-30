// Talks to the server. A refusal comes back as an error with a reason the page has a sentence for.

// A plain copy of these pages can live on GitHub, so that the replay is still there when the server is not.
// The copy has no server of its own. It asks the real one if a desk is free, and Start opens the real one.
export const LIVE = "https://sixty-front-catao.sprites.app";
export const isCopy = location.hostname.endsWith(".github.io");
const server = isCopy ? LIVE : "";

export class Refused extends Error {
  constructor(reason) {
    super(reason);
    this.reason = reason;
  }
}

async function call(method, path, body, seconds = 30) {
  let response;
  try {
    response = await fetch(`${server}/api${path}`, {
      method,
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(seconds * 1000),
    });
  } catch {
    throw new Refused("offline");
  }
  const answer = await response.json().catch(() => ({ reason: "offline" }));
  if (!response.ok) throw new Refused(answer.reason ?? "trouble");
  return answer;
}

export const status = () => call("GET", "/status", undefined, 8);
export const start = (browser) => call("POST", "/plays", { browser }, 60);

export const play = (id) => ({
  id,
  look: () => call("GET", `/plays/${id}`),
  stay: () => call("POST", `/plays/${id}/stay`, {}),
  run: (line) => call("POST", `/plays/${id}/run`, { line }, 60),
  ask: () => call("POST", `/plays/${id}/ask`, {}),
  reply: (answer) => call("POST", `/plays/${id}/reply`, { answer }),
  letter: () => call("GET", `/plays/${id}/letter`, undefined, 45),
  goodbye: () => call("POST", `/plays/${id}/goodbye`, {}, 60),
  envelope: () => call("GET", `/plays/${id}/envelope`),
  leave: (text) => call("POST", `/plays/${id}/envelope`, { text }),
  away: () => navigator.sendBeacon(`/api/plays/${id}/away`),
});
