// A visitor made of code, for the checks in this folder. They run on the server, against the real game:
//   cd ~/app && node checks/attacks.js

import { randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { TOKEN_FILE } from "../server/config.js";
import { Sprites } from "../server/sprites.js";

const HERE = process.env.SIXTY_URL ?? "http://localhost:8080";

// On the server itself this looks like a new visitor each time. From outside, Fly replaces the address with the real one.
const address = () => Array.from(randomBytes(4)).join(".");

export async function http(method, path, body) {
  const response = await fetch(HERE + path, { method, headers: { "Content-Type": "application/json", "fly-client-ip": address() }, body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body) });
  const text = await response.text();
  let answer = text;
  try { answer = JSON.parse(text); } catch { /* a page, not JSON */ }
  return { status: response.status, answer };
}

/** Sits down at a desk. Every method is one thing a visitor can press. */
export async function sitDown() {
  const { status, answer } = await http("POST", "/api/plays", { browser: randomUUID() });
  if (status !== 200) return { refused: answer.reason };
  const post = async (what, body = {}) => (await http("POST", `/api/plays/${answer.id}/${what}`, body)).answer;
  return {
    id: answer.id,
    view: answer,
    run: (line) => post("run", { line }),
    ask: () => post("ask"),
    reply: (text) => post("reply", { answer: text }),
    letter: async () => (await http("GET", `/api/plays/${answer.id}/letter`)).answer,
    goodbye: () => post("goodbye"),
    envelope: async () => (await http("GET", `/api/plays/${answer.id}/envelope`)).answer,
    leave: (text) => post("envelope", { text }),
  };
}

/** The same narrow access the server has, to look at a friend's computer from outside. */
export const sprites = () => new Sprites({ token: readFileSync(TOKEN_FILE, "utf8").trim() });
