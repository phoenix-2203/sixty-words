import assert from "node:assert/strict";
import { createPublicKey, verify } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { Awake } from "../server/awake.js";
import { Push, isBrowser } from "../server/push.js";
import { Alarm, Reminders, calendar } from "../server/reminders.js";
import { LAST_MOMENT, choices } from "../shared/times.js";

const FEMI = "https://fcm.googleapis.com/fcm/send/abc:def";
const ADA = "https://updates.push.services.mozilla.com/wpush/v2/xyz";
const NOON = Date.parse("2027-01-01T12:00:30Z");
function folder(t) {
  const made = mkdtempSync(join(tmpdir(), "later-"));
  t.after(() => rmSync(made, { recursive: true, force: true }));
  t.mock.method(console, "log", () => {});
  return made;
}
/** Reminders with a clock that can be moved, and a browser maker that answers with these numbers. */
function open(t, answers = [], file = join(folder(t), "reminders.json")) {
  let time = NOON;
  const sent = [];
  const alarms = [];
  const holds = [];
  const push = new Push({ file: join(file, "../key.pem"), now: () => time, fetch: async (address, { headers, body }) => { sent.push({ address, headers, body }); return { status: answers.shift() ?? 201 }; } });
  const reminders = new Reminders({ file, push, awake: { hold: () => holds.push(time) }, alarm: { set: (at) => alarms.push(at) }, now: () => time });
  t.after(() => clearTimeout(reminders.timer));
  return { reminders, push, sent, alarms, holds, file, pass: (ms) => { time += ms; }, kept: () => JSON.parse(readFileSync(file, "utf8")) };
}

test("the signal is empty, and signed the way browsers want it", async (t) => {
  const { push, sent } = open(t);
  assert.equal(await push.wake(FEMI), "sent");
  const [{ address, headers, body }] = sent;
  assert.deepEqual([address, body, Object.keys(headers)], [FEMI, undefined, ["Authorization", "TTL", "Urgency"]]); // no text, no name
  const [, claim, signature, key] = headers.Authorization.match(/^vapid t=([\w-]+\.[\w-]+)\.([\w-]+), k=([\w-]+)$/u);
  assert.equal(key, push.publicKey);
  const point = Buffer.from(key, "base64url");
  assert.deepEqual([point.length, point[0]], [65, 4]);
  const publicKey = createPublicKey({ format: "jwk", key: { kty: "EC", crv: "P-256", x: point.subarray(1, 33).toString("base64url"), y: point.subarray(33).toString("base64url") } });
  assert.ok(verify("sha256", Buffer.from(claim), { key: publicKey, dsaEncoding: "ieee-p1363" }, Buffer.from(signature, "base64url")));
  const { aud, exp, sub } = JSON.parse(Buffer.from(claim.split(".")[1], "base64url"));
  assert.deepEqual([aud, exp - NOON / 1000 <= 24 * 3600, /^https:/u.test(sub)], ["https://fcm.googleapis.com", true, true]);
});

test("the key is made once, and only the owner of the computer can read it", (t) => {
  const here = folder(t);
  const [one, two] = [1, 2].map(() => new Push({ file: join(here, "key.pem") }).publicKey);
  assert.equal(one, two);
  assert.equal(statSync(join(here, "key.pem")).mode & 0o777, 0o600);
});

test("only real browsers get a signal: nobody can let this server knock at other doors", () => {
  for (const address of [FEMI, ADA, "https://web.push.apple.com/QAbc", "https://wns2-by3p.notify.windows.com/w/?token=1"]) assert.ok(isBrowser(address), address);
  for (const address of ["http://fcm.googleapis.com/x", "https://fcm.googleapis.com.evil.example/", "https://localhost/", "https://127.0.0.1/", "https://fcm.googleapis.com:8080/", `https://me${"@"}fcm.googleapis.com/`, "https://evilpush.apple.com/", "", null, "x".repeat(2000)]) assert.equal(isBrowser(address), false, String(address));
});

test("in one minute: only the address and the time are kept, and after the signal nothing", async (t) => {
  const { reminders, sent, pass, kept, holds, alarms } = open(t);
  assert.deepEqual(reminders.add(FEMI, "minute"), { at: NOON + 60_000 });
  assert.deepEqual(kept(), [{ address: FEMI, at: NOON + 60_000, tries: 0 }]);
  assert.deepEqual([reminders.isSoon, holds.length, alarms.at(-1)], [true, 1, null]); // it stays awake, so nobody has to wake it
  pass(59_000);
  await reminders.ring();
  assert.equal(sent.length, 0);
  pass(1_000);
  await reminders.ring();
  assert.deepEqual([sent.length, kept(), reminders.isSoon], [1, [], false]);
  await reminders.ring();
  assert.equal(sent.length, 1);
});

test("tomorrow: the computer may sleep, and an alarm wakes it for the first one", async (t) => {
  const { reminders, alarms, holds, pass, sent } = open(t);
  reminders.add(ADA, "days");
  reminders.add(FEMI, "day");
  assert.deepEqual([alarms.at(-1), holds.length, reminders.isSoon], [NOON + 86_400_000, 0, false]);
  pass(86_400_000);
  await reminders.ring();
  assert.deepEqual([sent.map(({ address }) => address), alarms.at(-1)], [[FEMI], NOON + 3 * 86_400_000]);
});

test("if the maker of the browser doesn't answer, he tries again; if the browser doesn't want it, it is forgotten", async (t) => {
  const { reminders, sent, pass, kept } = open(t, [503, 201, 410]);
  reminders.add(FEMI, "minute");
  pass(60_000);
  await reminders.ring();
  assert.equal(kept()[0].tries, 1);
  pass(60_000);
  await reminders.ring();
  assert.deepEqual([sent.length, kept()], [2, []]);
  reminders.add(ADA, "minute");
  pass(60_000);
  await reminders.ring();
  assert.deepEqual([sent.length, kept()], [3, []]);
  const never = open(t, Array(20).fill(503));
  never.reminders.add(FEMI, "minute");
  for (let i = 0; i < 20; i++) { never.pass(60_000); await never.reminders.ring(); }
  assert.deepEqual([never.sent.length, never.kept()], [5, []]);
});

test("one browser has only one reminder, a restart loses none, and a broken file is no problem", (t) => {
  const first = open(t);
  first.reminders.add(FEMI, "minute");
  first.reminders.add(FEMI, "day");
  const again = open(t, [], first.file);
  assert.equal(again.reminders.waiting, 1);
  writeFileSync(first.file, '[{"address":"https://evil.example/","at":1},{"address":3}]');
  assert.equal(open(t, [], first.file).reminders.waiting, 0);
});

test("nothing is promised for a time after the free credit has ended", (t) => {
  assert.deepEqual(choices(NOON), ["minute", "day", "days"]);
  assert.deepEqual(choices(LAST_MOMENT - 2 * 86_400_000), ["minute", "day"]);
  assert.deepEqual(choices(LAST_MOMENT), []);
  const { reminders, pass } = open(t);
  pass(LAST_MOMENT - NOON - 3_600_000);
  assert.deepEqual([reminders.add(FEMI, "days"), reminders.add(FEMI, "minute") !== null], [null, true]);
  assert.deepEqual([reminders.add("https://evil.example/", "minute"), reminders.add(FEMI, "year")], [null, null]);
});

test("the alarm is one automation of Fly.io, at a whole minute", async () => {
  const calls = [];
  const alarm = new Alarm({ call: async (...args) => { calls.push(args); if (args[0] === "delete" && calls.length === 1) throw new Error("there is none"); } });
  alarm.set(NOON);
  await alarm.set(null);
  assert.deepEqual(calls.map(([what]) => what), ["delete", "create", "delete"]);
  assert.deepEqual(calls[1].slice(1, 5), ["next-friend", "--cron", "1 12 1 1 *", "--exec"]);
});

test("this computer stays awake as long as a reminder is close", () => {
  const calls = [];
  let soon = true;
  const awake = new Awake({ call: (...args) => calls.push(args[0]), needed: () => soon });
  awake.hold();
  awake.release();
  assert.deepEqual(calls, ["--for"]);
  soon = false;
  awake.release();
  assert.deepEqual(calls, ["--for", "--release"]);
});

test("the calendar file for an iPhone holds nothing private", () => {
  const file = calendar("day", "https://page.example", NOON);
  assert.match(file, /^BEGIN:VCALENDAR\r\n[\s\S]*DTSTART:20270102T120030Z\r\n[\s\S]*SUMMARY:The next AI friend is there\r\n[\s\S]*END:VCALENDAR\r\n$/u);
  for (const when of ["minute", "", null, "year"]) assert.equal(calendar(when, "https://page.example", NOON), null);
  assert.equal(calendar("days", "https://page.example", LAST_MOMENT), null);
});
