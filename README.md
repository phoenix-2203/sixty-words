# Sixty Words

**An AI friend that helps you finally send it, in your own words. He won't write it for you.**

![Four phone screens of one visit on the real server. "Which message do you keep putting off?" Then he asks: "What stopped you until now?" Then "Write it for me" is pressed, and he says: "I have 31 words left. Femi would know they were mine." At the end two papers lie side by side: "What you told him" and "What you wrote to Femi". Under them: "He wrote none of this."](docs/one-visit.jpg)

You owe Femi 40k. You keep avoiding him, and every week the message gets harder to write.

So you tell a friend first, just as it comes out: *i owe femi 40k and i keep avoiding him*. He asks two short questions. "What would you say if it was easy?" *sorry i disappeared*. "What stopped you until now?" *i was ashamed*. Then he turns you round: "Don't tell me. Tell Femi." You write it, and by now you know what it says. You copy it, and you send it yourself.

If you press "Write it for me", he says no: "I have 31 words left. Femi would know they were mine."

He has only sixty words. Every word he says to you is missing from the letter that he leaves for the next friend, and the room gets a little darker. When you come back, the letter is all that the next friend knows. It says who to ask about, so he begins: "How is Femi?"

| | |
| - | - |
| Try it | **[sixty-front-catao.sprites.app](https://sixty-front-catao.sprites.app)** (no login, best on a phone) |
| In a hurry | "Watch one first (30 seconds)" on the first page. It is saved in the page and works without any AI |
| Always there | [phoenix-2203.github.io/sixty-words](https://phoenix-2203.github.io/sixty-words/): a free copy of the page without a server. He can't come there, but "Watch one first" works |
| See his computer | Begin a visit, then "How it works" and "Look into his computer". You see the file with his notes about you, and 404 after the end |
| Proof | [38 whole conversations, word for word, with every miss that we found](docs/50-conversations.md), and [all tests](TESTS.md) |
| Made for | Fly.io's Hack-mas, 26 December 2026 to 1 January 2027: an agent on a Fly Sprite, with two Sprites connectors: Groq to read, Deepgram to speak |

## What he asks

Usually first: "What would you say if it was easy?" Then one more. An AI reads what you typed and picks the one that fits from [fifteen questions](friend/lines.js) that were written by hand, like "What do you remember most?", "What stopped you until now?" or "What are you afraid he will say?".

The AI never writes a question itself. When it did, he asked "What made you two laugh?", and nobody had mentioned laughing.

## He never writes your message

Why not? In [an experiment with 208 adults](https://news.osu.edu/ai-can-help-write-a-message-to-a-friend--but-dont-do-it/), those who were told that a friend had used AI for a message felt that the friend had made less effort, and they were less satisfied with the friendship. And in [experiments with more than 5,900 people](https://www.apa.org/news/press/releases/2022/07/friends-enjoy-being-reached), others were happier to be contacted than the sender expected. So it doesn't have to be perfect. It has to be yours.

- The server has no call that sends a text for your message box. The page puts only your own words into it: from a moment ago, or your draft after a reload. A [test](test/page.test.js) looks for the usual ways to break this. (The example plays by itself, so there the page does type.)
- "He wrote none of this" goes away if four of his words in a row are in your message ([his-words.js](shared/his-words.js)).
- His jokes are about himself and his few words, never about you. If he sees that it is about death, danger or illness, he makes none.
- If you may be in danger, he stops and shows you where to find real people. Two AIs read every text for that: one at Groq ([mind.js](server/mind.js)), and [a small one of our own](own-ai/README.md) that runs on our server. If Groq doesn't answer, our own one does it alone, he makes no jokes, and the link to real people stands right above the box. All of this can miss it. [The numbers](TESTS.md#danger)

## Why he needs his own computer

He is a small program, and he lives on a computer of his own, a [Fly Sprite](https://sprites.dev). It is made when you send your first words, and it is only for you.

**What it does that a normal chat can't.** The whole place where you talked can be thrown away. What you say, how many words he has left, what he answers and his letter: all of that happens and is written down on that computer ([friend/main.js](friend/main.js)). Our server reads your words for a moment, to look for danger and to ask an AI for him. It keeps none of them. A [test](test/visits.test.js) deletes his notes in the middle of a visit, and then our server doesn't know what you said.

**You can look.** While you talk to him, "Look into his computer" shows the file with his notes, read from there at that moment. It only ever shows your own visit.

![Two dark papers under the button "Look into his computer". Left, during the visit: the name friend-16c739a8d2, running for 9 seconds, and his notes with "i owe femi 40k and i keep avoiding him". Right, 22 seconds later, after the end: the same name, "404, not found", asked at Fly.io.](docs/his-computer.jpg)

**What really happens when it is deleted.** When you copy your message, the whole computer goes, with him and his notes about you. We ask Fly.io for it until the answer is 404, not found, and the last page says how many seconds that took. What you typed stays in your browser until you close the tab, and his letter stays there until you delete it. The next friend is a new program on a new computer, and gets that letter and nothing else.

**What it doesn't do.**

- An AI at Groq, a company in the USA, reads your words too, and deleting his computer changes nothing there. By [Groq's contract](https://console.groq.com/docs/legal/services-agreement) they are not used for training, and we have switched on [Zero Data Retention](https://console.groq.com/docs/your-data), so Groq doesn't store them. The usual forms of phone numbers, links and mail addresses are taken out first.
- If you tap "Hear him", Deepgram, also a company in the USA, makes his voice. It gets his lines and not yours, but the name of your person can be in them. With every line we opt out of its training, and then it [keeps the line only until it is spoken](https://developers.deepgram.com/docs/the-deepgram-model-improvement-partnership-program).
- His first answer comes from our server, because his computer needs two to five seconds to start.
- He would talk just as well without it. And you still have to believe our page when it says 404, or read the code.

## How it is made

| Part | What it does | Where |
| - | - | - |
| One Sprite, always the same | The door: serves the page, brings him your words, asks the AI for him. Sleeps when nobody is there | [server](server) |
| One Sprite for each friend | He lives there, with his notes. Made for one visit, deleted at the end | [friend](friend), [friends.js](server/friends.js) |
| Sprites connector for Groq | Is somebody in danger, who is it for, is it serious, which question fits. The key stays with Fly, and this code never sees it | [groq.js](server/groq.js), [prompts.js](content/prompts.js) |
| Sprites connector for Deepgram | His voice, only if you tap "Hear him". Nearly everything that he can say was recorded once, 178 small sounds. Only a sentence with a name in it is made on the spot | [voice.js](server/voice.js), [voice](voice) |
| Our own small AI | Reads every text for danger on the server itself, so it is there when Groq isn't. 33 million numbers, trained for this, with an engine in 150 lines of C | [own-ai](own-ai), [own-ai.js](server/own-ai.js) |
| A token that can only touch Sprites whose names begin with `friend-` | A mistake in this code can't delete anything else | [sprites.js](server/sprites.js) |

Everything he says is written by hand ([lines.js](friend/lines.js), [letters.js](friend/letters.js)). The AI only decides what fits. No library is used, on the server or on the page, not even for our own AI.

## When something breaks

- One AI model is busy, slow or has used up its free limit: the next one is asked. There are four ([config.js](server/config.js)).
- No model answers: after at most six seconds he says "I can't think right now. Write it anyway."
- No computer can be made, both places are taken, or you are offline: the page says so, your words stay, and you can still write and copy your message.

## Run it

You need Node 22 or newer on a Mac or Linux, and nothing else.

```sh
npm test          # all rules, without Fly and without AI
npm run dev       # the whole app on your machine: http://localhost:8080
```

On your machine the friends' computers are folders, and the AI at Groq is a stand-in that can't think. Our own small AI is the real one. It is good enough to try every path.

## What is weak

- Nobody outside has used it yet. Our conversations are invented, and a program typed them. So we don't know if he helps anybody to send it.
- Conversations 14 to 25 are not played yet: the ones in Pidgin, and the ones where somebody types "write it for me".
- Only two people can visit at the same time. Fly's free plan allows three Sprites, and one of them is the server.
- Groq's free plan gives each model 100 answers a day, and a visit needs about four. So about 50 visits a day get the two best models. After that weaker ones step in, and they notice less danger.
- 60 visits a day, and 4 for one browser, so that the free credit at Fly.io lasts. It ends on 6 January 2027. After that no new friend can come, and only [the copy](https://phoenix-2203.github.io/sixty-words/) is left.
- Our own small AI misses danger too: 17 of 60 texts in our test, and it stopped 3 of 60 ordinary ones. The big ones at Groq also miss some.
- For adults only, and he answers in plain English.

## Licence

[Apache 2.0](LICENSE), see [NOTICE](NOTICE). The typefaces have their own free licences, [listed here](public/fonts/README.md).

Built by ph0enix ([@phoenix-2203](https://github.com/phoenix-2203)). If you use this code, please link back to this repo.
