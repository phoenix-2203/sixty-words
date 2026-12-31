# Sixty Words

**An AI friend that helps you finally send it, in your own words. He won't write it for you.**

![Four phone screens of one visit. "Which message do you keep putting off?" Then he asks: "What would you say if it was easy?" Then "Write it for me" is pressed, and he says: "I have 36 words left. Femi would know they were mine." At the end two papers lie side by side: what you told him, and what you wrote to Femi. Under them: "He wrote none of this."](docs/one-visit.jpg)

You type the message that you keep putting off, just as it comes out: *i owe femi 40k and i keep avoiding him*. He asks one or two short questions. Then he turns you round: "Don't tell me. Tell Femi." You write it and copy it, and you send it yourself.

If you ask him to write it, he says no: "I have 36 words left. Femi would know they were mine."

He has sixty words. Every word he says to you is one less in the letter that he leaves for the next friend, and the room gets a little darker. When you come back, the next friend knows one thing. He asks: "How is Femi?"

| | |
| - | - |
| Try it | [sixty-front-catao.sprites.app](https://sixty-front-catao.sprites.app) (private while we build: it asks for a Fly.io login) |
| In a hurry | "Watch one first (30 seconds)" on the first page. It is saved in the page and works without any AI |
| Proof | [TESTS.md](TESTS.md): every test with its date, and every miss |
| Made for | Fly.io's Hack-mas, 26 December 2026 to 1 January 2027 |

## He never writes your message

- The server has no call that sends a text for your message box. The page fills that box with one thing only: your own words from a moment ago. A [test](test/page.test.js) reads the code and fails if that changes.
- "He wrote none of this" stands on the last page only if it is true. If four of his words in a row are in your message, the line is not there ([his-words.js](shared/his-words.js)).
- His jokes are about himself and his few words, never about you. If it is about death, danger or illness, he makes none.
- If you may be in danger, he stops and shows you where to find real people. Fixed phrases work without any AI, and a small model reads the rest ([care.js](server/care.js)).

## Why he needs his own computer

Every friend gets a computer of his own, a [Fly Sprite](https://sprites.dev), and it does one job: **it is the only place where your visit is kept.**

- He is a small program ([friend/](friend/main.js)) that is copied onto that computer for your visit. There he writes down what you say, counts his words, decides what he answers and writes his letter. Our server only brings him your words and remembers which computer is his ([friends.js](server/friends.js)). A [test](test/visits.test.js) deletes his notes in the middle of a visit, and then our server doesn't know what you said.
- In a normal chat, your words usually lie in one big store with everybody else's. "Delete" is a promise that you can't check. Here there is one small computer with only your words on it. When you copy your message, the whole computer is deleted. We ask Fly.io for it until the answer is 404, not found, and the last page says how long that took.
- So he can't remember you. The next friend gets a new computer and the letter, which stays in your browser until you delete it.

What it does **not** do:

- He doesn't think there. Google's AI (Gemini) does that, so Google reads what you type. On the free plan Google may keep it, and people there may read it. Deleting his computer does not delete that. The first page says so, and phone numbers, links and mail addresses are taken out first.
- Your finished message is never written into his notes. But it passes through our server and Google's AI once, to check it for danger.

## How it is made

| Part | What it does | Where |
| - | - | - |
| One Sprite, always the same | Serves the page and the rules. Sleeps when nobody is there | [server](server) |
| One Sprite for each friend | Holds his notes. Made for one visit, deleted at the end | [visits.js](server/visits.js), [sprites.js](server/sprites.js) |
| Sprites connector for Gemini | Who is it for, is it serious, which question fits. The key stays with Fly, and this code never sees it | [gemini.js](server/gemini.js), [prompts.js](content/prompts.js) |
| A token that can only touch Sprites whose names begin with `friend-` | A mistake in this code can't delete anything else | [sprites.js](server/sprites.js) |

His first question, his refusals and his letters are written by hand ([content](content)). The AI only finds his second question and reads what you typed. No library is used, on the server or on the page.

## When something breaks

- The AI is down or slow: he says "I can't think right now. Write it anyway." Nobody waits longer than six seconds for a question.
- No computer can be made, both places are taken, or you are offline: the page says so, your words stay, and you can still write and copy your message.
- In Europe, Google's free AI may not be used. There he works without it and has only his own lines.

## Run it

You need Node 22 or newer, and nothing else.

```sh
npm test          # all rules, without Fly and without AI
npm run dev       # the whole app on your machine: http://localhost:8080
```

On your machine the friends' computers are folders and the AI is a stand-in that can't think. It is good enough to try every path.

## What is weak

- Only two people can visit at the same time. Fly's free plan allows three Sprites, and one of them is the server.
- 60 visits a day, so that the free credit lasts.
- We can't know if somebody really sends the message.
- For adults only, and in English. He understands Pidgin and bad typing, but he answers in plain English.

## Licence

[Apache 2.0](LICENSE), see [NOTICE](NOTICE). The typefaces have their own free licences, [listed here](public/fonts/README.md).

Built by ph0enix ([@phoenix-2203](https://github.com/phoenix-2203)). If you use this code, please link back to this repo.
