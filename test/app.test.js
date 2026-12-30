import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { createApp } from "../server/app.js";
import * as config from "../server/config.js";
import { Refusal } from "../server/desks.js";

/** The real web server with desks that only answer. */
async function serve(t, desks = {}) {
  const app = createApp({ desks: { status: { open: true, free: 2 }, ...desks }, folders: config.folders((path) => fileURLToPath(new URL(path, new URL("../server/", import.meta.url)))) });
  await once(app.listen(0, "127.0.0.1"), "listening");
  t.after(() => app.close());
  return (path, options) => fetch(`http://127.0.0.1:${app.address().port}${path}`, options);
}
const ID = "00000000-0000-4000-8000-000000000000";
const post = (body) => ({ method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) });

test("the page and its parts are served, with rules that keep strangers' scripts out", async (t) => {
  const ask = await serve(t);
  for (const path of ["/", "/app.js", "/style.css", "/shared/words.js", "/replay.json"]) assert.equal((await ask(path)).status, 200, path);
  const { headers } = await ask("/");
  assert.match(headers.get("content-security-policy"), /default-src 'none'; script-src 'self'/);
  assert.equal(headers.get("x-content-type-options"), "nosniff");
});

test("nothing outside the two public folders can be read", async (t) => {
  const ask = await serve(t);
  for (const path of ["/../server/config.js", "/%2e%2e/server/config.js", "/shared/%2e%2e/%2e%2e/package.json", "/server/main.js", "/content/friend.js", "/.git/config", "/.friend-token"]) assert.equal((await ask(path)).status, 404, path);
});

test("only the question if a desk is free may come from another site", async (t) => {
  const ask = await serve(t, { look: () => ({}) });
  assert.equal((await ask("/api/status")).headers.get("access-control-allow-origin"), "*");
  assert.equal((await ask(`/api/plays/${ID}`)).headers.get("access-control-allow-origin"), null);
});

test("a refusal has a reason, a surprise does not say what happened inside", async (t) => {
  const ask = await serve(t, { run: () => { throw new Refusal("cleared"); }, ask: () => { throw new Error("secret detail"); } });
  const cleared = await ask(`/api/plays/${ID}/run`, post({ line: "ls" }));
  assert.deepEqual([cleared.status, await cleared.json()], [404, { reason: "cleared" }]);
  t.mock.method(console, "error", () => {});
  const surprise = await ask(`/api/plays/${ID}/ask`, post({}));
  assert.deepEqual([surprise.status, await surprise.json()], [500, { reason: "trouble" }]);
});

test("strange bodies are refused, and only text reaches the game", async (t) => {
  const heard = [];
  const ask = await serve(t, { reply: (id, answer) => { heard.push(answer); return {}; } });
  assert.equal((await ask(`/api/plays/${ID}/reply`, post("not json"))).status, 400);
  assert.equal((await ask(`/api/plays/${ID}/reply`, post({ answer: "x".repeat(9000) }))).status, 400);
  for (const answer of [["a"], { a: 1 }, 7, null]) await ask(`/api/plays/${ID}/reply`, post({ answer }));
  assert.deepEqual(heard, ["", "", "", ""]);
});

test("the visitor's address comes from Fly, not from the visitor", async (t) => {
  const seen = [];
  const ask = await serve(t, { start: (visitor) => { seen.push(visitor.address); return {}; } });
  await ask("/api/plays", { ...post({}), headers: { "x-forwarded-for": "9.9.9.9", "fly-client-ip": "1.2.3.4" } });
  await ask("/api/plays", { ...post({}), headers: { "fly-client-ip": "2001:db8:1:2:aaaa:bbbb:cccc:dddd" } });
  assert.deepEqual(seen, ["1.2.3.4", "2001:db8:1:2"]);
});
