// Talks to the server. If something can't happen now, the error has a reason that the page has a sentence for.
// The server never sends a single word for your message: there is no such call.

export class Refused extends Error {
  constructor(reason) {
    super(reason);
    this.reason = reason;
  }
}

async function call(method, path, body, seconds = 12) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(seconds * 1000),
    });
  } catch {
    throw new Refused("offline");
  }
  const answer = await response.json().catch(() => null);
  if (!answer) throw new Refused("offline");
  if (!response.ok) throw new Refused(answer.reason ?? "trouble");
  return answer;
}

/** The first words. A friend answers, and his computer starts. */
export const start = (first) => call("POST", "/visits", first);

/** How many people have pressed "I sent it". */
export const status = () => call("GET", "/status", undefined, 6);

/** The next friend comes back by himself (remind.js). */
export const signalKey = () => call("GET", "/remind", undefined, 6);
export const remind = (address, when) => call("POST", "/remind", { address, when }, 8);

/** Everything that can happen in one visit. safe: the same words again, because the page has asked if you are safe, and you are. */
export const visit = (id) => ({
  id,
  look: () => call("GET", `/visits/${id}`),
  tell: (text, safe) => call("POST", `/visits/${id}/tell`, { text, safe }, 15),
  write: () => call("POST", `/visits/${id}/write`, {}),
  refuse: (who, text, safe) => call("POST", `/visits/${id}/refuse`, { who, text, safe }),
  cant: (who) => call("POST", `/visits/${id}/cant`, { who }),
  check: (message, who, safe) => call("POST", `/visits/${id}/check`, { message, who, safe }, 9),
  finish: (message, who, safe) => call("POST", `/visits/${id}/finish`, { message, who, safe }, 8),
  proof: () => call("GET", `/visits/${id}/proof`, undefined, 30),
  computer: () => call("GET", `/visits/${id}/computer`, undefined, 30),
  sent: () => call("POST", `/visits/${id}/sent`, {}),
  leave: () => call("POST", `/visits/${id}/leave`, {}),
  away: () => navigator.sendBeacon(`/api/visits/${id}/away`),
});
