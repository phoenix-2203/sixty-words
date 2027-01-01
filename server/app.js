// The web server: the pages, and a small JSON interface for one visit.
// It never logs what a visitor writes.

import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import { gzipSync } from "node:zlib";
import { choices } from "../shared/times.js";
import { calendar } from "./reminders.js";
import { Refusal } from "./visits.js";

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
  "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; media-src 'self' blob:; connect-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

const MOST_BYTES = 8_000; // a thousand characters fit in any language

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
      const type = TYPES[extname(file)];
      pages.set(path, { body, type, small: /text|json|svg/u.test(type) ? gzipSync(body, { level: 9 }) : null, tag: `"${createHash("sha256").update(body).digest("base64url").slice(0, 16)}"` });
    }
  }
  pages.set("/", pages.get("/index.html"));
  return pages;
}

/**
 * voice: he can also be heard (voice.js). Without it, there is no "Hear him" on the page.
 * reminders: the next friend can come back by himself (reminders.js)
 */
export function createApp({ visits, folders, voice = null, reminders = null }) {
  const pages = readPages(folders);

  /** Every line of his gets a ticket. With it the page may ask to hear that line. */
  const heard = (answer) => {
    const lines = voice && (answer?.letter ? [answer.letter] : answer?.lines ?? answer?.talk?.map(({ he }) => he ?? ""));
    return lines ? { ...answer, tickets: lines.map((line) => voice.ticket(line)) } : answer;
  };

  const actions = {
    "GET /api/status": () => visits.status,
    "POST /api/visits": (_, body, request) => visits.start(
      { address: addressOf(request), browser: text(body.browser).slice(0, 60) },
      { text: text(body.text), letter: text(body.letter), test: body.test === true, safe: body.safe === true },
    ),
    "GET /api/visits/:id": (id) => visits.look(id),
    "POST /api/visits/:id/tell": (id, body) => visits.tell(id, text(body.text), { safe: body.safe === true }),
    "POST /api/visits/:id/write": (id) => visits.write(id),
    "POST /api/visits/:id/refuse": (id, body) => visits.refuse(id, text(body.who), text(body.text), { safe: body.safe === true }),
    "POST /api/visits/:id/cant": (id, body) => visits.cant(id, text(body.who)),
    "POST /api/visits/:id/check": (id, body) => visits.check(id, { message: text(body.message), who: text(body.who), safe: body.safe === true }),
    "POST /api/visits/:id/finish": (id, body) => visits.finish(id, { message: text(body.message), who: text(body.who), safe: body.safe === true }),
    "GET /api/visits/:id/proof": (id) => visits.proof(id),
    "GET /api/visits/:id/computer": (id) => visits.computer(id),
    "POST /api/visits/:id/sent": (id) => visits.iSentIt(id),
    "POST /api/visits/:id/leave": (id) => visits.leave(id),
    "POST /api/visits/:id/away": (id) => visits.away(id),
    "GET /api/remind": () => (reminders ? { key: reminders.push.publicKey, choices: choices() } : refuse()),
    "POST /api/remind": (_, body) => reminders?.add(text(body.address), text(body.when)) ?? refuse(),
    "POST /api/ring": () => reminders?.ring(), // from this computer's own alarm. It only sends what is due
    "POST /api/voice": (_, body) => voice?.say(text(body.line), text(body.ticket), Number(body.part) || 0),
  };

  return createServer(async (request, response) => {
    const { pathname, searchParams } = new URL(request.url, "http://here");
    try {
      if (pathname.startsWith("/api/")) {
        const [, id] = pathname.match(/^\/api\/visits\/([0-9a-f-]{36})(?=\/|$)/) ?? [];
        const action = actions[`${request.method} ${id ? pathname.replace(id, ":id") : pathname}`];
        if (!action) return json(response, 404, { reason: "unknown" });
        // Any page may ask if there is a place. Everything else works only from our own page.
        if (action === actions["GET /api/status"]) response.setHeader("Access-Control-Allow-Origin", "*");
        // Browsers say where a request comes from. No other page may start a visit in somebody's name.
        if (request.method === "POST" && !["same-origin", undefined].includes(request.headers["sec-fetch-site"])) return json(response, 403, { reason: "unknown" });
        const body = await bodyOf(request);
        const answer = await action(id, body, request);
        if (action === actions["POST /api/voice"]) return sound(response, answer);
        return json(response, 200, heard(answer) ?? {});
      }
      if (!["GET", "HEAD"].includes(request.method)) return json(response, 405, { reason: "unknown" });
      if (pathname === "/reminder.ics") return file(response, calendar(searchParams.get("when"), `https://${request.headers.host}`));
      return page(request, response, pages.get(pathname));
    } catch (error) {
      if (error instanceof Refusal) return json(response, STATUS_FOR[error.reason] ?? 400, { reason: error.reason });
      console.error(request.method, pathname.replace(/[0-9a-f-]{36}/, ":id"), error.message);
      return json(response, 500, { reason: "trouble" });
    }
  });
}

const text = (value) => (typeof value === "string" ? value : "");
const refuse = () => { throw new Refusal("not-now"); };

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

function sound(response, answer) {
  if (!answer) return response.writeHead(204, SAFE).end(); // not his line, or no voice for it now. Then it is only read
  response.writeHead(200, { ...SAFE, "Content-Type": TYPES[".mp3"], "Content-Length": answer.length, "Cache-Control": "no-store" });
  return response.end(answer);
}

function file(response, answer) {
  if (!answer) return page(null, response, null);
  response.writeHead(200, { ...SAFE, "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'attachment; filename="sixty-words.ics"', "Cache-Control": "no-store" });
  return response.end(answer);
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
  const small = found.small && /\bgzip\b/u.test(request.headers["accept-encoding"] ?? "");
  const body = small ? found.small : found.body;
  response.writeHead(200, { ...headers, "Content-Length": body.length, Vary: "Accept-Encoding", ...(small && { "Content-Encoding": "gzip" }) });
  return response.end(request.method === "HEAD" ? undefined : body);
}
