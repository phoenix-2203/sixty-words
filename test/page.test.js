import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const file = (name) => readFileSync(new URL(`../public/${name}`, import.meta.url), "utf8");
const page = file("index.html");
const app = file("app.js");
const scripts = readdirSync(new URL("../public/", import.meta.url)).filter((name) => name.endsWith(".js"));
const example = file("example.js");

/** Every place in the page's code that can put a text into this box. */
const puts = (code, box) => [...code.matchAll(new RegExp(`(?:\\b${box}|\\$\\("#${box}"\\))\\s*\\.\\s*(?:value|textContent|innerHTML|innerText|defaultValue)\\s*([+*/?&|-]*=)(?!=)\\s*([^;\\n]+)|(?:\\b${box}|\\$\\("#${box}"\\))\\s*\\.\\s*(setRangeText|append|prepend|replaceChildren|insertAdjacent\\w+|setAttribute)`, "gu"))].map(([, how, value, other]) => (other ? other : how === "=" ? value.trim() : `${how} ${value}`));

test("his words can never get into your message box: the page only puts your own words there", () => {
  // nothing, what you typed before a reload, what you told him (in a ready story: its text), and a line of yours that you have tapped
  const allowed = ['""', 'before.message ?? ""', "story() ? exampleText() : now.own", 'isIn ? before.replace(chip.dataset.added ?? words, "") : addTo(message.value, words)'];
  assert.match(app, /const story = \(\) => STORIES\[now\.story\];/u); // only from shared/stories.js, and then the page says "Example"
  assert.match(app, /\$\("#story"\)\.hidden = !story\(\);/u);
  const found = scripts.filter((name) => name !== "example.js").flatMap((name) => puts(file(name), "message"));
  assert.deepEqual([...new Set(found)].sort(), [...allowed].sort());
  assert.deepEqual([...new Set(puts(app, "now").concat([...app.matchAll(/now\.own\s*([+?&|]*=)(?!=)\s*([^;]+);/gu)].map(([, how, value]) => (how === "=" ? value.trim() : how))))].sort(), ['""', "words"]);
  // The lines to tap: only if you have typed them, and the text comes from the button that you have tapped
  assert.match(app, /const mine = \[\.\.\.now\.slips, now\.plan\?\.answer \?\? ""\][\s\S]{0,120}const own = adds\.filter\(\(\{ from \}\) => mine\.some\(\(text\) => text\.includes\(from\)\)\);/u);
  assert.match(app, /const chip = target\.closest\("button"\);\s+if \(!chip\) return;\s+const words = chip\.textContent, before = message\.value\.trimEnd\(\), isIn = contains\(before, words\);/u);
  // The check itself has to notice it if somebody lets him write.
  for (const trick of ['message.value = now.line;', '$("#message").value = now.line;', "message.value += line;", 'message.setRangeText(line);', "message.textContent = line;"]) assert.ok(puts(trick, "message").some((value) => !allowed.includes(value)), trick);
  // The example types its own story. It says that it is one, nobody can touch the page meanwhile, and it never asks the server or the clipboard.
  assert.match(app, /desk\.main\.inert = true;[\s\S]*await play\(/u);
  assert.doesNotMatch(example, /fetch|api\.js|copy\.js|clipboard|keep\.js/u);
});

test("a link to real people is on every part of the page", () => {
  const [, parts] = page.match(/data-does="help" data-in="([^"]+)"/u);
  const all = new Set([...page.matchAll(/data-in="([^"]+)"/gu)].flatMap(([, list]) => list.split(" ")));
  for (const part of all) if (part !== "help") assert.ok(parts.split(" ").includes(part), part);
});

test("the visits that can be watched are whole: his words are counted, the texts are those of the ready stories, and he wrote none of the message", async () => {
  const { countWords } = await import("../shared/words.js");
  const { hisWordsIn } = await import("../shared/his-words.js");
  const { STORIES } = await import("../shared/stories.js");
  const { RUNS, DAY } = await import("../public/runs.js");
  assert.match(DAY, /^\d{1,2} \w+ 202\d$/u); // bin/runs.js writes them down on the real page
  assert.deepEqual(Object.keys(RUNS), Object.keys(STORIES));
  for (const [id, steps] of Object.entries(RUNS)) {
    const story = STORIES[id];
    const all = (what) => steps.filter((step) => what in step).map((step) => step[what]);
    assert.deepEqual([all("you"), all("message")], [[story.first, ...story.answers].slice(0, all("you").length), [story.message]], id);
    let left = 60;
    for (const step of steps) {
      const { lines, left: now } = step.done ?? { lines: step.he, left: step.left };
      if (!lines) continue;
      left -= countWords(lines.join(" "));
      assert.equal(now, left, `${id}: ${lines}`);
    }
    const [{ letter, seconds }] = all("end");
    assert.equal(countWords(letter), left, id);
    assert.ok(seconds > 0 && all("next")[0].label, id);
    assert.equal(hisWordsIn(story.message, all("he").flat()), 0, id);
  }
  assert.deepEqual([RUNS.owe.find((step) => step.done).done.adds.map(({ words }) => words), RUNS.owe.find((step) => step.add).add], [["i was ashamed"], "i was ashamed"]); // and the example taps it
  assert.equal(RUNS.thanks.find((step) => step.done).done.lines[0], "It's all there.");
});

test("the three sentences are on the page, word for word", () => {
  for (const sentence of ["An AI friend that helps you finally send it, in your own words.", "He won't write it for you. It should sound like you.", "When you come back, the next AI friend will ask how it went.", "What you told him", "What you wrote to", "He wrote none of this."]) assert.ok(page.includes(sentence), sentence);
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

test("the free copy for GitHub Pages has every file that it asks for, and says that he can't come", async (t) => {
  const { ADDRESS, makeCopy } = await import("../bin/copy.js");
  const folder = mkdtempSync(join(tmpdir(), "copy-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  makeCopy(folder);
  const inCopy = (name) => readFileSync(join(folder, name), "utf8");
  const copy = inCopy("index.html");
  assert.match(copy, /<html lang="en" data-copy>/u);
  assert.match(copy, /The AI friend can't come here, and nothing that you type is sent/u);
  assert.doesNotMatch(copy, /sprites\.app|An AI reads this/u);
  const asked = [...copy.matchAll(/(?:src|href)="([^"#:]+)"/gu)].map(([, name]) => name);
  for (const css of ["tokens.css", "style.css"]) asked.push(...[...inCopy(css).matchAll(/url\(["']?([^)"']+)["']?\)/gu)].map(([, name]) => name).filter((name) => !name.startsWith("data:")));
  for (const script of [...scripts, ...readdirSync(join(folder, "shared")).map((name) => `shared/${name}`)]) asked.push(...[...inCopy(script).matchAll(/(?:from |import\()"(\.[^"]+)"/gu)].map(([, name]) => join(script, "..", name)));
  assert.ok(asked.length > 30);
  for (const name of asked) assert.ok(existsSync(join(folder, name)), name); // nothing begins with "/": the copy lives in a folder
  assert.ok(copy.includes(`${ADDRESS}cover.jpg`));
});

test("above every box stands what to write there, and every question of his has an example that fits", async () => {
  const { STARTS, exampleFor, what } = await import("../public/what.js");
  const { isToThem } = await import("../shared/words.js");
  const lines = await import("../friend/lines.js");
  const fill = (line) => line.replace("{Does}", "Does").replace("{he}", "she").replace("{him}", "her").replace("{gone}", "your mum");
  for (const question of [lines.EASY, lines.WHO, lines.NOTHING, lines.ALONE, lines.OTHER, lines.ABOUT_THEM, lines.WHO_ELSE, lines.STOPS, lines.WORST, lines.THEN, lines.MIRROR, lines.HOW_LONG, ...Object.values(lines.SECOND).map(([line]) => line)].map(fill)) {
    assert.ok(exampleFor(question).length > 3, question);
    assert.match(what("talk", { question, name: "Femi" })[1], /^Nothing is sent to Femi\. For example: .+$/u, question);
  }
  assert.match(what("first")[0], /who is it for, and what happened/iu);
  for (const [start, { text, like }] of Object.entries(STARTS)) {
    assert.match(text, / $/u); // somebody types on right there
    assert.ok(what("first", { start })[1].endsWith(text + like));
  }
  assert.deepEqual(what("talk", { more: true }), what("first"));
  // Somebody else has paid, so they don't owe anything. Or it is their own money
  const easy = (told) => exampleFor(lines.EASY, told);
  assert.match(easy("i owe femi 40k and i keep avoiding him"), /pay/u);
  assert.match(easy("i want my money back from my cousin. she owes me 20k"), /can you send me/u);
  for (const told of ["i want to say sorry to my sister. she paid for my exam and i failed", "he spent 20k on my birthday"]) assert.doesNotMatch(easy(told), /pay|send me/u, told);
  // What stands in their message already is something that they say to the person, never something about them
  for (const words of ["sorry i disappeared", "thank you for the bed and the rice", "sorry, i can't work on saturday", "i miss our walks", "no, i can't come", "i dont know how to say it but i miss you"]) assert.ok(isToThem(words), words);
  for (const words of ["that i failed and i lied because i was ashamed", "she did night shifts for me", "i would say sorry", "i'd tell him the truth", "i dont know", "thank him for the ride"]) assert.ok(!isToThem(words), words);
});

test("the true sentence before you send: every message gets one that fits, and it links to the study", async () => {
  const { FACTS, factFor } = await import("../public/facts.js");
  const kind = (...typed) => Object.keys(FACTS).find((name) => FACTS[name] === factFor(typed)) ?? null;
  const fits = {
    ask: [["i want my money back from my aunt", "can i have my money back"], ["my cousin owes me 20k"], ["i want to ask my boss for a raise"], ["my cousin borrowed 200 dollars from me and now acts like nothing happened"], ["asking my cousin for the 30k he borrowed"], ["my customer never paid for the cake"]],
    no: [["i have to tell my boss that i can't work on saturday"], ["i have to say no to my sister"]],
    clear: [["i want to say no to a proposal"], ["a guy asked me out and i want to say no"], ["how do i tell him no, he wants to date me"], ["i want to break up with my boyfriend"], ["a boy in my class likes me but i don't like him back"], ["i only see him as a friend"]],
    thanks: [["my aunt let me stay with her for a year. i never thanked her"], ["my big sister practically raised me, i never told her what it meant"]],
    miss: [["i miss ada"], ["we haven't talked since she moved"], ["my dad and i haven't talked in 3 years"], ["my best friend from uni, we just stopped talking after graduation"], ["i haven't replied to my cousin's message for 4 months"]],
    honest: [["i owe femi 40k and i keep avoiding him", "sorry i disappeared"], ["i lied to my brother about the car"], ["i need to tell my boss i'm quitting", "i'm leaving at the end of the month"], ["i broke my sister's phone"], ["i need to tell my parents i dropped out of uni"], ["i want to quit my job but my boss is like a father to me"]],
    sorry: [["my ex. i said horrible things when we broke up and i want to apologise"], ["i shouted at my brother on sunday"], ["i hurt my best friend and she wont talk to me"], ["i owe my sister an apology"], ["i want to ask my dad for forgiveness"]],
    hello: [["merry christmas to my dad"], ["i want to wish my old teacher a happy new year"], ["i got the job and i want to tell my uncle"], ["i want to invite my old classmates to a party"], ["my little sister got into uni and i forgot to congratulate her"], ["i want to tell my mentor that i got promoted"]],
    worst: [["my brother is getting married"], ["my neighbour's music is too loud", "please turn it down after 10"]], // nothing else fits: people who worry are mostly wrong about it
  };
  for (const [name, all] of Object.entries(fits)) for (const typed of all) assert.equal(kind(...typed), name, typed[0]);
  assert.equal(kind(""), null);
  for (const [afraid, found, address] of Object.values(FACTS)) {
    assert.match(afraid, /^(?:Afraid|Is it) .*\?$/u); // it says why this note is there
    assert.match(found, /^In (?:experiments|a study), [a-z].*\.$/u); // and where the sentence comes from
    assert.match(address, /^https:\/\/(?:(?:pubmed|pmc)\.ncbi\.nlm\.nih\.gov|www\.apa\.org|news\.uchicago\.edu|en\.unimib\.it|www\.jbs\.cam\.ac\.uk)\//u);
  }
});
