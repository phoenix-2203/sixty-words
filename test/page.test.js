import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { mayUseAi } from "../public/where.js";

const file = (name) => readFileSync(new URL(`../public/${name}`, import.meta.url), "utf8");
const page = file("index.html");
const app = file("app.js");
const scripts = readdirSync(new URL("../public/", import.meta.url)).filter((name) => name.endsWith(".js"));

test("his words can never get into your message box: the page only puts your own words there", () => {
  const puts = scripts.flatMap((name) => [...file(name).matchAll(/message\.value\s*(?<![=!])=(?!=)\s*([^;]+);/gu)].map(([, value]) => value.trim()));
  assert.deepEqual(puts.sort(), ['""', 'before.message ?? ""', "now.own"].sort()); // empty, what you typed before a reload, what you told him
  const own = [...app.matchAll(/now\.own\s*=(?!=)\s*([^;]+);/gu)].map(([, value]) => value.trim());
  assert.deepEqual([...new Set(own)].sort(), ['""', "words"]);
  assert.doesNotMatch(app, /#message[^;]*\.(?:textContent|innerHTML|setRangeText|append)/u);
});

test("the three sentences are on the page, word for word", () => {
  for (const sentence of ["An AI friend that helps you finally send it, in your own words.", "He won't write it for you. It should sound like you.", "When you come back, the next friend will ask how it went.", "What you told him", "What you wrote to", "He wrote none of this."]) assert.ok(page.includes(sentence), sentence);
});

test("everything that the scripts look for is on the page, and every button does something", () => {
  for (const name of scripts) for (const [, id] of file(name).matchAll(/\$\("#([\w-]+)/gu)) assert.ok(page.includes(`id="${id}"`), `${name}: #${id}`);
  for (const [, does] of page.matchAll(/data-does="(\w+)"/gu)) assert.match(app, new RegExp(`^  ${does}: `, "mu"), does);
});

test("nothing is loaded from another place, and there are no scripts or styles inside the page", () => {
  assert.doesNotMatch(page, /<style|\sstyle="|\son\w+="|<script(?! type="module" src="app\.js")/u);
  for (const [, address] of page.matchAll(/(?:src|href)="(https?:[^"]+)"/gu)) assert.match(address, /^https:\/\/(?:findahelpline\.com|github\.com\/phoenix-2203\/sixty-words)$/u);
});

test("colours live in one file", () => {
  assert.doesNotMatch(file("style.css"), /#[0-9a-f]{3,8}\b(?![\w-]*\s*[{,.:> ])/iu);
});

test("in Europe he works without Google's AI", () => {
  for (const zone of ["Europe/Berlin", "Europe/London", "Europe/Zurich", "Atlantic/Reykjavik", "Arctic/Longyearbyen", "Asia/Nicosia"]) assert.equal(mayUseAi(zone), false, zone);
  for (const zone of ["Africa/Lagos", "America/New_York", "Asia/Tokyo", "Atlantic/Bermuda", "UTC", undefined]) assert.equal(mayUseAi(zone), true, zone);
});
