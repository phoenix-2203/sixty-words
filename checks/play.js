// Plays visits against the real app, on the real server, with real computers and the real AI.
// Used by the other checks. Every visit counts towards the app's own daily limit.

const BASE = process.env.APP ?? "http://localhost:8080";

/** Each player looks like a new visitor from another address. */
const address = () => Array.from({ length: 4 }, () => 1 + Math.floor(Math.random() * 250)).join(".");

export class Refused extends Error {
  constructor(status, reason) {
    super(`${status} ${reason}`);
    this.reason = reason;
  }
}

export function player() {
  const headers = { "Content-Type": "application/json", "fly-client-ip": address() };
  const call = async (method, path, body) => {
    const start = Date.now();
    const response = await fetch(`${BASE}/api${path}`, { method, headers, body: body && JSON.stringify(body), signal: AbortSignal.timeout(40_000) });
    const answer = await response.json();
    if (!response.ok) throw new Refused(response.status, answer.reason);
    return { ...answer, ms: Date.now() - start };
  };
  let id;
  return {
    start: async (text, more = {}) => { const answer = await call("POST", "/visits", { text, browser: `check-${headers["fly-client-ip"]}`, ...more }); id = answer.id; return answer; },
    look: () => call("GET", `/visits/${id}`),
    tell: (text) => call("POST", `/visits/${id}/tell`, { text }),
    write: () => call("POST", `/visits/${id}/write`, {}),
    refuse: (who) => call("POST", `/visits/${id}/refuse`, { who }),
    cant: () => call("POST", `/visits/${id}/cant`, {}),
    finish: (message, who) => call("POST", `/visits/${id}/finish`, { message, who }),
    proof: () => call("GET", `/visits/${id}/proof`),
  };
}

export const status = async () => (await fetch(`${BASE}/api/status`)).json();
