import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { LocalSprites } from "../dev/local-sprites.js";
import { Awake } from "../server/awake.js";
import { Care } from "../server/care.js";
import { Desks } from "../server/desks.js";
import { Envelopes } from "../server/envelopes.js";
import { Hints } from "../server/hints.js";
import { Letters } from "../server/letters.js";
import { Limits } from "../server/limits.js";
import { countWords } from "../shared/words.js";

const MINUTE = 60_000;

function place(t, options = {}) {
  const folder = mkdtempSync(join(tmpdir(), "place-"));
  const sprites = new LocalSprites();
  t.after(async () => { for (const name of await sprites.list()) await sprites.remove(name); rmSync(folder, { recursive: true, force: true }); });
  const clock = { time: 1_800_000_000_000 };
  const awake = [];
  const gemini = { ask: async () => { throw new Error("no model in this test"); } };
  const desks = new Desks({
    sprites, desks: 2, quietMinutes: 10, pollMs: 5, now: () => clock.time,
    hints: new Hints({ gemini }), letters: new Letters(), care: new Care({ gemini }),
    limits: new Limits({ file: join(folder, "today.json"), perDay: 50, perBrowser: 50, perAddress: 50 }),
    envelopes: new Envelopes({ folder, first: "the first envelope" }),
    awake: new Awake({ now: () => clock.time, call: (...args) => awake.push(args.join(" ")) }),
    ...options,
  });
  return { desks, sprites, clock, awake };
}
const visitor = { address: "1.1.1.1", browser: "a" };
const refusal = (reason) => ({ reason });
const open = async (desks, id) => { await desks.run(id, "tar -xf photo.jpg"); return desks.letter(id); };
const settled = () => new Promise((resolve) => setTimeout(resolve, 60));

test("a whole play: look, ask, answer, open, goodbye, envelope", async (t) => {
  const { desks, sprites } = place(t);
  const { id, left, mostAnAskCanCost } = await desks.start(visitor);
  assert.deepEqual([left, mostAnAskCanCost], [60, 12]);

  const asked = await desks.ask(id);
  assert.deepEqual(asked.said, ["Look around the desk first. Type ls", "Who helped you once?"]);
  assert.equal(asked.left, 60 - 7 - 4);
  assert.equal((await desks.reply(id, "My aunt.")).question, "answered");

  assert.equal((await desks.run(id, "ls")).output, "label.txt\nphoto.jpg");
  assert.match((await desks.run(id, "file photo.jpg")).output, /tar archive/);
  assert.equal((await desks.run(id, "tar -xf photo.jpg")).phase, "opened");
  const { letter, left: room } = await desks.letter(id);
  assert.equal(countWords(letter), room);

  assert.throws(() => desks.envelope(id), refusal("not-now"));
  const { phase, proof } = await desks.goodbye(id);
  assert.deepEqual([phase, proof.answer, (await sprites.list()).length], ["gone", 404, 0]);
  assert.equal(desks.envelope(id).text, "the first envelope");
  assert.deepEqual(await desks.leaveEnvelope(id, "Rest. You did enough."), { kept: true });
  await assert.rejects(desks.leaveEnvelope(id, "again"), refusal("one-envelope"));
});

test("the ending waits for the 404, however long the computer still exists", async (t) => {
  const { desks, sprites } = place(t);
  const { id } = await desks.start(visitor);
  await open(desks, id);
  let asked = 0;
  sprites.exists = async () => ++asked < 5;
  assert.equal((await desks.goodbye(id)).phase, "gone");
  assert.equal(asked, 5);
});

test("if the computer can't be deleted, the page never hears that he is gone", async (t) => {
  const { desks, sprites } = place(t);
  const { id } = await desks.start(visitor);
  await open(desks, id);
  sprites.fail.remove = 503;
  await assert.rejects(desks.goodbye(id), refusal("still-here"));
  assert.equal((await desks.look(id)).phase, "leaving");
  sprites.fail.remove = null;
  assert.equal((await desks.goodbye(id)).phase, "gone");
});

test("two people can play at once, the third is told that the desks are taken", async (t) => {
  const { desks, sprites } = place(t);
  const plays = await Promise.all([desks.start(visitor), desks.start(visitor), desks.start(visitor).catch((error) => error.reason)]);
  assert.equal(plays[2], "busy");
  assert.deepEqual(desks.status, { open: false, free: 0, reason: "busy" });
  assert.equal((await sprites.list()).length, 2);
  await open(desks, plays[0].id);
  await desks.goodbye(plays[0].id);
  assert.equal(desks.status.open, true);
  assert.equal(await desks.start(visitor).then((play) => play.phase), "playing");
});

test("a desk is freed after ten quiet minutes, and sooner if the page was closed", async (t) => {
  const { desks, sprites, clock, awake } = place(t);
  const [quiet, closed] = [await desks.start(visitor), await desks.start(visitor)];
  desks.away(closed.id);
  clock.time += 2 * MINUTE;
  await desks.sweep();
  assert.throws(() => desks.look(closed.id), refusal("cleared"));
  assert.equal((await sprites.list()).length, 1);
  clock.time += 7 * MINUTE;
  await desks.sweep();
  assert.equal((await desks.look(quiet.id)).phase, "playing");
  clock.time += 2 * MINUTE;
  await desks.sweep();
  assert.throws(() => desks.look(quiet.id), refusal("cleared"));
  assert.equal((await sprites.list()).length, 0);
  await desks.sweep();
  assert.deepEqual([awake[0], awake.at(-1)], ["--for 15m", "--release"]);
});

test("nobody can keep a desk for ever, not even by typing all the time", async (t) => {
  const { desks, clock } = place(t);
  const { id } = await desks.start(visitor);
  for (let minutes = 0; minutes < 44; minutes += 4) {
    await desks.run(id, "ls");
    clock.time += 4 * MINUTE;
    await desks.sweep();
  }
  await desks.run(id, "ls");
  clock.time += 2 * MINUTE;
  await desks.sweep();
  assert.throws(() => desks.look(id), refusal("cleared"));
});

test("coming back after a reload keeps the desk", async (t) => {
  const { desks, clock } = place(t);
  const { id } = await desks.start(visitor);
  desks.away(id);
  clock.time += MINUTE;
  await desks.look(id);
  clock.time += 2 * MINUTE;
  await desks.sweep();
  assert.equal((await desks.look(id)).phase, "playing");
});

test("computers left behind by a restart are deleted", async (t) => {
  const { desks, sprites } = place(t);
  await sprites.create("friend-orphan");
  await desks.clearOrphans();
  await settled();
  assert.deepEqual(await sprites.list(), []);
});

test("when Fly makes no more computers, the page closes and nothing is counted", async (t) => {
  const { desks, sprites, clock } = place(t);
  sprites.fail.create = 402;
  await assert.rejects(desks.start(visitor), refusal("closed"));
  assert.equal(desks.status.reason, "closed");
  assert.equal(desks.limits.leftToday, 50);
  sprites.fail.create = null;
  clock.time += 11 * MINUTE;
  assert.equal(desks.status.open, true);
});

test("someone who may hurt themselves gets no letter and no puzzle, wherever they write it", async (t) => {
  const { desks, sprites } = place(t);
  const [first, second] = [await desks.start(visitor), await desks.start(visitor)];
  assert.deepEqual(await desks.run(first.id, "i want to die"), { care: true });
  await desks.ask(second.id);
  assert.deepEqual(await desks.reply(second.id, "nobody, I want to kill myself"), { care: true });
  for (const { id } of [first, second]) await assert.rejects(desks.run(id, "tar -xf photo.jpg"), refusal("cleared"));
  await settled();
  assert.deepEqual(await sprites.list(), []);
});

test("opening the parcel waits for a worrying answer that is still being read", async (t) => {
  const { desks } = place(t, { care: { neededForLine: async () => false, neededForText: () => new Promise((resolve) => setTimeout(resolve, 80, true)) } });
  const { id } = await desks.start(visitor);
  await desks.ask(id);
  const reply = desks.reply(id, "something worrying");
  await desks.run(id, "tar -xf photo.jpg");
  assert.deepEqual(await desks.letter(id), { care: true });
  assert.deepEqual(await reply, { care: true });
});

test("the desk is set again if the temporary disk started over", async (t) => {
  const { desks, sprites } = place(t);
  const { id } = await desks.start(visitor);
  sprites.goCold([...sprites.computers.keys()][0]);
  assert.equal((await desks.run(id, "ls")).output, "label.txt\nphoto.jpg");
});

test("a refused line never reaches the computer", async (t) => {
  const { desks, sprites } = place(t);
  const { id } = await desks.start(visitor);
  sprites.run = async () => assert.fail("this must not run");
  assert.equal((await desks.run(id, "ls; rm -rf /")).refused, "sign");
  assert.equal((await desks.run(id, "cat ../secret.txt")).refused, "sign");
});

test("pressing twice does not cost twice", async (t) => {
  const { desks } = place(t);
  const { id } = await desks.start(visitor);
  const [one, two] = await Promise.allSettled([desks.ask(id), desks.ask(id)]);
  assert.equal(one.status, "fulfilled");
  assert.equal(two.reason.reason, "one-moment");
});

test("someone who asks and asks still gets a letter, and is never stuck", async (t) => {
  const { desks } = place(t);
  const { id } = await desks.start(visitor);
  let answer;
  do answer = await desks.ask(id); while (answer.said);
  assert.equal(answer.points, "ls");
  assert.ok(answer.left >= 10);
  await desks.run(id, "tar -xf photo.jpg");
  const { letter, left } = await desks.letter(id);
  assert.equal(countWords(letter), left);
});

/** A writer that only remembers what it was asked for. */
const listening = (requests) => ({ name: "listening", write: async (request) => { requests.push(request); return "Goodbye. [One.] [One two.] [One two three four.] [Eight words are in this one, not more.] [And here there are sixteen, so that he can fill nearly every sheet that comes.] [This one has twenty words, because a visitor who asks only once leaves him with a lot of room to fill.]"; } });

test("his letter is begun as soon as they have answered, and one letter is enough when he spends more words", async (t) => {
  const requests = [];
  const { desks } = place(t, { letters: new Letters({ writers: [listening(requests)] }) });
  const { id } = await desks.start(visitor);
  await desks.ask(id);
  assert.deepEqual(requests, [], "not while he still waits for an answer");
  await desks.reply(id, "My aunt.");
  assert.deepEqual(requests, [{ left: 49, asked: true, answer: "My aunt." }]);
  await desks.run(id, "file photo.jpg");
  const { left } = await desks.ask(id);
  assert.ok(left < 49);
  const { letter } = await open(desks, id);
  assert.equal(countWords(letter), left);
  assert.equal(requests.length, 1);
});

test("someone who never answers him still gets a letter that was begun early", async (t) => {
  const requests = [];
  const { desks } = place(t, { letters: new Letters({ writers: [listening(requests)] }) });
  const { id } = await desks.start(visitor);
  await desks.ask(id);
  await desks.run(id, "file photo.jpg");
  await desks.ask(id); // he knows now what they know, and that they let his question go by
  assert.deepEqual(requests.map(({ asked, answer }) => [asked, answer]), [[true, null]]);
  await desks.reply(id, "My aunt.");
  assert.deepEqual(requests.map(({ answer }) => answer), [null, "My aunt."], "a late answer is still heard");
});

test("the goodbye waits until there is a letter", async (t) => {
  const slow = { name: "slow", write: () => new Promise((resolve) => setTimeout(resolve, 60, null)) };
  const { desks } = place(t, { letters: new Letters({ writers: [slow] }) });
  const { id } = await desks.start(visitor);
  assert.equal((await desks.run(id, "tar -xf photo.jpg")).letter, null);
  await assert.rejects(desks.goodbye(id), refusal("one-moment"));
  await desks.letter(id);
  assert.equal((await desks.goodbye(id)).phase, "gone");
});
