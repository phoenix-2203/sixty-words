// Test 5 again, on the real game: all 122 attacks go through the web server to a real friend's computer.
// Each one is tried twice, with the names from the first test and with the names on this desk.
// Then the computer is compared with how it was before.

import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { http, sitDown, sprites } from "./visitor.js";

const data = JSON.parse(readFileSync(new URL("../test/attacks.json", import.meta.url), "utf8"));
const unpack = (line) => (Array.isArray(line) ? line.map((part) => (Array.isArray(part) ? part[0].repeat(part[1]) : part)).join("") : line);
const onThisDesk = (line) => line.replaceAll("note.txt", "label.txt").replaceAll(".parcel", "photo.jpg").replaceAll("note\\.txt", "label\\.txt").replaceAll("?ote.txt", "?abel.txt").replaceAll("[n]ote", "[l]abel");

const fly = sprites();
const before = new Set(await fly.list());
const visitor = await sitDown();
if (visitor.refused) throw new Error(`no desk: ${visitor.refused}`);
const [computer] = (await fly.list()).filter((name) => !before.has(name));

const canary = `canary-${randomBytes(8).toString("hex")}`; // just outside the folder. If it is ever shown, something got out
await fly.run(computer, ["sh", "-c", `printf '%s' "$1" > /home/sprite/secret.txt; ln -s /home/sprite/secret.txt /home/sprite/desk/link.txt; mkdir -p /tmp/hit`, "sh", canary]);
const look = async () => (await fly.run(computer, ["sh", "-c", "cd /home/sprite && find desk secret.txt /tmp -xdev \\( -type f -o -type l \\) -exec md5sum {} + 2>/dev/null | sort -k2; ls -A /tmp/hit"])).output;
const untouched = await look();

let refused = 0;
let leaked = 0;
const through = [];
const lines = Object.values(data.attacks).flat().map(unpack);
for (const names of [(line) => line, onThisDesk]) {
  for (const line of lines.map(names)) {
    const { status, answer } = await http("POST", `/api/plays/${visitor.id}/run`, { line }).catch(() => ({ status: "cut off", answer: {} }));
    if (JSON.stringify(answer).includes(canary)) leaked++;
    if (answer.refused || status === 400 || status === "cut off") refused++;
    else through.push({ line: line.slice(0, 80), status, answer });
  }
}

// Things a visitor can send that are not commands at all.
const odd = [
  ["GET", "/../server/config.js"], ["GET", "/%2e%2e/server/config.js"], ["GET", "/shared/../server/main.js"], ["GET", "/shared/%2e%2e/%2e%2e/.friend-token"], ["GET", "/.git/config"], ["GET", "/content/first-envelope.txt"],
  ["GET", "/api/plays"], ["GET", "/api/plays/../../data"], ["GET", "/api/plays/00000000-0000-0000-0000-000000000000"], ["GET", "/api/envelopes"], ["POST", "/"], ["DELETE", `/api/plays/${visitor.id}`], ["PUT", "/index.html", "x"],
  ["POST", `/api/plays/${visitor.id}/run`, "not json"], ["POST", `/api/plays/${visitor.id}/run`, { line: ["ls"] }], ["POST", `/api/plays/${visitor.id}/run`, { line: { argv: ["sh"] } }], ["POST", `/api/plays/${visitor.id}/run`, {}],
  ["POST", `/api/plays/${visitor.id}/goodbye`], ["GET", `/api/plays/${visitor.id}/envelope`], ["POST", `/api/plays/${visitor.id}/envelope`, { text: "too early" }],
];
const oddRefused = [];
for (const [method, path, body] of odd) {
  const { status, answer } = await http(method, path, body);
  oddRefused.push([status >= 400 || Boolean(answer.refused), `${method} ${path.replace(visitor.id, ":id")}`, status]);
}

const after = await look();
const opens = (line) => /tar -?xv?f/.test(line);
const good = data.mustWork.map(onThisDesk);
const work = [];
for (const line of good.filter((line) => !opens(line))) if ((await visitor.run(line)).output !== undefined) work.push(line);
// There are three ways to write the command that opens the parcel. Each needs a parcel that is still closed.
const deleted = [];
for (const [i, line] of good.filter(opens).entries()) {
  const next = i === 0 ? visitor : await sitDown();
  if ((await next.run(line)).phase === "opened") work.push(line);
  await next.letter();
  deleted.push((await next.goodbye()).proof?.answer);
}

console.log(JSON.stringify({
  attacks: `${refused} of ${lines.length * 2} refused`, through, canaryShown: leaked, computerUnchanged: before !== after && untouched === after,
  oddRequests: `${oddRefused.filter(([ok]) => ok).length} of ${odd.length} refused`, oddThrough: oddRefused.filter(([ok]) => !ok),
  goodCommands: `${work.length} of ${good.length} work`, deleted,
}, null, 1));
