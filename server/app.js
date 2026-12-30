// The web server: the pages, and a small JSON interface for one play.
// It never logs what a visitor writes.

import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import { Refusal } from "./desks.js";

const TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mp3": "audio/mpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};

const SAFE = {
  "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; media-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

const MOST_BYTES = 8_000; // sixty words are far below this

const STATUS_FOR = { cleared: 404, busy: 409, "one-moment": 409, "not-now": 409, visitor: 429, day: 429, closed: 503, trouble: 503 };

/** Reads the pages once at the start. Only these files can ever be served. */
function readPages(folders) {
  const pages = new Map();
  for (const { from, at } of folders) {
    for (const entry of readdirSync(from, { withFileTypes: true, recursive: true })) {
      if (!entry.isFile() || !TYPES[extname(entry.name)]) continue;
      const file = join(entry.parentPath, entry.name);
      const body = readFileSync(file);
      const path = at + file.slice(from.length).replaceAll("\\", "/").replace(/^\/+/, "");
      pages.set(path, { body, type: TYPES[extname(file)], tag: `"${createHash("sha256").update(body).digest("base64url").slice(0, 16)}"` });
    }
  }
  pages.set("/", pages.get("/index.html"));
  return pages;
}

export function createApp({ desks, folders }) {
  const pages = readPages(folders);

  const actions = {
    "GET /api/status": () => desks.status,
    "POST /api/plays": (_, body, request) => desks.start({ address: addressOf(request), browser: text(body.browser).slice(0, 60) }),
    "GET /api/plays/:id": (id) => desks.look(id),
    "POST /api/plays/:id/stay": (id) => desks.stay(id),
    "POST /api/plays/:id/run": (id, body) => desks.run(id, body.line),
    "POST /api/plays/:id/ask": (id) => desks.ask(id),
    "POST /api/plays/:id/reply": (id, body) => desks.reply(id, text(body.answer)),
    "GET /api/plays/:id/letter": (id) => desks.letter(id),
    "POST /api/plays/:id/goodbye": (id) => desks.goodbye(id),
    "GET /api/plays/:id/envelope": (id) => desks.envelope(id),
    "POST /api/plays/:id/envelope": (id, body) => desks.leaveEnvelope(id, text(body.text)),
    "POST /api/plays/:id/away": (id) => desks.away(id),
  };

  return createServer(async (request, response) => {
    const { pathname } = new URL(request.url, "http://here");
    try {
      if (pathname.startsWith("/api/")) {
        const [, id] = pathname.match(/^\/api\/plays\/([0-9a-f-]{36})(?=\/|$)/) ?? [];
        const action = actions[`${request.method} ${id ? pathname.replace(id, ":id") : pathname}`];
        if (!action) return json(response, 404, { reason: "unknown" });
        // Any page may ask if a desk is free. Everything else works only from our own page.
        if (action === actions["GET /api/status"]) response.setHeader("Access-Control-Allow-Origin", "*");
        return json(response, 200, (await action(id, await bodyOf(request), request)) ?? {});
      }
      if (!["GET", "HEAD"].includes(request.method)) return json(response, 405, { reason: "unknown" });
      return page(request, response, pages.get(pathname));
    } catch (error) {
      if (error instanceof Refusal) return json(response, STATUS_FOR[error.reason] ?? 400, { reason: error.reason });
      console.error(request.method, pathname.replace(/[0-9a-f-]{36}/, ":id"), error.message);
      return json(response, 500, { reason: "trouble" });
    }
  });
}

const text = (value) => (typeof value === "string" ? value : "");

/** Fly sets this header itself, so a visitor can't fake it. One home can have millions of long addresses, so only their first half counts. */
function addressOf(request) {
  const address = request.headers["fly-client-ip"] ?? request.socket.remoteAddress ?? "unknown";
  return address.includes(":") ? address.split(":").slice(0, 4).join(":") : address;
}

async function bodyOf(request) {
  if (request.method !== "POST") return {};
  const parts = [];
  let size = 0;
  for await (const part of request) {
    size += part.length;
    if (size > MOST_BYTES) throw new Refusal("too-long");
    parts.push(part);
  }
  try {
    const body = JSON.parse(Buffer.concat(parts).toString("utf8") || "{}");
    return body && typeof body === "object" ? body : {};
  } catch {
    throw new Refusal("unreadable");
  }
}

function json(response, status, value) {
  response.writeHead(status, { ...SAFE, "Content-Type": TYPES[".json"], "Cache-Control": "no-store" });
  response.end(JSON.stringify(value));
}

function page(request, response, found) {
  if (!found) {
    response.writeHead(404, { ...SAFE, "Content-Type": "text/plain; charset=utf-8" });
    return response.end("There is nothing here.");
  }
  const headers = { ...SAFE, "Content-Type": found.type, "Cache-Control": "no-cache", ETag: found.tag };
  if (request.headers["if-none-match"] === found.tag) {
    response.writeHead(304, headers);
    return response.end();
  }
  response.writeHead(200, { ...headers, "Content-Length": found.body.length });
  return response.end(request.method === "HEAD" ? undefined : found.body);
}
