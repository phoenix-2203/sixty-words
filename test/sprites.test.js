import assert from "node:assert/strict";
import { test } from "node:test";
import { newName, PREFIX, Sprites } from "../server/sprites.js";

function answering(...answers) {
  const calls = [];
  const fetch = async (url, options) => {
    calls.push({ url, ...options });
    const { status = 200, body = "" } = answers.shift();
    return new Response([204, 304].includes(status) ? null : typeof body === "string" ? body : JSON.stringify(body), { status });
  };
  return { sprites: new Sprites({ token: "test-token", fetch }), calls };
}

test("every name is new and has the prefix the token is limited to", () => {
  const names = new Set(Array.from({ length: 1000 }, newName));
  assert.equal(names.size, 1000);
  for (const name of names) assert.match(name, /^friend-[0-9a-f]{10}$/);
  assert.ok(!PREFIX.startsWith("sixty-front"));
});

test("a friend gets a small computer with a temporary disk", async () => {
  const { sprites, calls } = answering({ status: 201, body: { name: "friend-1" } });
  await sprites.create("friend-1");
  assert.deepEqual(JSON.parse(calls[0].body).config, { max_cpus: 1, max_ram_gb: 1, ephemeral_disk: true });
  assert.ok(!calls[0].body.includes("public"));
});

test("a command is sent as a list of words, never as one line for a shell", async () => {
  const { sprites, calls } = answering({ body: '{"type":"exec_status"}\n{"type":"exec","data":{"exit_status":0,"stdout":"label.txt\\nphoto.jpg\\n","stderr":""}}\n' });
  assert.deepEqual(await sprites.run("friend-1", ["ls"], { folder: "/desk" }), { exit: 0, output: "label.txt\nphoto.jpg\n" });
  const sent = JSON.parse(calls[0].body);
  assert.deepEqual(sent.argv, ["ls"]);
  assert.ok(!("command" in sent));
});

test("gone means a 404 from the API and nothing else", async () => {
  const { sprites } = answering({ status: 404, body: { error: "not found" } }, { status: 200, body: { name: "friend-1" } }, { status: 503, body: { error: "busy" } });
  assert.equal(await sprites.exists("friend-1"), false);
  assert.equal(await sprites.exists("friend-1"), true);
  await assert.rejects(sprites.exists("friend-1"), { status: 503 });
});

test("deleting twice is fine, and errors keep their status but never the token", async () => {
  const { sprites } = answering({ status: 204 }, { status: 404, body: { error: "not found" } }, { status: 402, body: { error: "credit used up" } });
  await sprites.remove("friend-1");
  await sprites.remove("friend-1");
  await assert.rejects(sprites.create("friend-2"), (error) => error.status === 402 && !String(error).includes("test-token"));
});

test("an error in the middle of a 200 answer is still an error", async () => {
  const { sprites } = answering({ body: '{"type":"exec_status"}\n{"type":"error","error":{"code":"exec_timeout","message":"timed out"}}\n' });
  await assert.rejects(sprites.run("friend-1", ["ls"]), /timed out/);
});

test("a missing folder is an error, not something the visitor did", async () => {
  const { sprites } = answering({ body: '{"type":"exec","exit_status":1,"stdout":"","stderr":"\\"session creation failed: No such file or directory (os error 2)\\""}\n' });
  await assert.rejects(sprites.run("friend-1", ["ls"], { folder: "/gone" }), { status: 502 });
});
