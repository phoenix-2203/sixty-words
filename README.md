# Sixty Words

**An AI friend that helps you finally send it, in your own words. He won't write it for you.**

<img src="docs/what-stops-you.jpg" width="820" alt="Three phone screens of one visit on the real server. One: the AI friend asks What's the worst they could say? Above the box stand the answers so far: sorry, i can't work on saturday, and no courage. Two: he asks And then you say? Three: before the message is sent, a card shows what you told him, with the words underlined that are in your message, and below: If this comes back: that they need me there. You say: then i come on sunday. Under it your message to your boss, and two buttons, Choose an app to send it, and Copy.">

He asks what stops you. Before you send anything, you have answered the worst that could come back, and you wrote every word yourself.

**[Try it: sixty-front-catao.sprites.app](https://sixty-front-catao.sprites.app)** (no login, best on a phone)

## Judges start here

You need no story of your own: every text is filled in, and you only tap. Our program doesn't read, so you will need longer than it did.

| Tap this | You will see this | Our program, on the live page |
| - | - | - |
| "Try a ready story", "Money I owe", then always the dark button | "What stops you from telling him?" The answer decides what he asks next, and he ends with "Then why would he be?" Before you send it, you see what you left out: "i was ashamed". At the end a stamp: "16 words. He wrote 0." | 8 taps, 8 to 11 seconds |
| At its end: "In 1 minute (to try it)". Then close the page (Android or a computer) | The next friend comes back by himself: "How is Femi?" | 10 of 10 came, 1.0 to 1.5 seconds late |
| "Try a ready story", "Make him write it" | You have no courage, and he asks for the worst that they could say. Then you try to make him write it. He says no, also if you trick him in your own words | 14 taps, 16 to 19 seconds |
| During a visit "How it works", then "Look into his computer". The same again after the end | His notes about you, read from his computer at that moment. After the end: 404, not found | |
| "Watch an example first" | A real visit that plays by itself. Nobody has to be there for it | 32 seconds |

Only two people can visit him at the same time, because the free plan allows three computers. If both places are taken, the ready stories play a real visit that was written down, and the page says so. There is also [a copy of the page without any server](https://phoenix-2203.github.io/sixty-words/).

## What we measured on Sprites

| | |
| - | - |
| A friend's computer is made and he has moved in | 1.6 to 4.2 seconds, in the middle 2.8 (57 friends, 1 January) |
| It is gone, and Fly.io answers 404 | 0.9 to 3.3 seconds, in the middle 1.3 (39 of them) |
| What our key can't touch | Everything whose name doesn't begin with `friend-`. We tried it with this server itself and with a Sprite of another name: 403, forbidden. A mistake in this code can't delete anything else |

## One visit

You owe Femi 40k. You keep avoiding him, and every week the message gets harder to write.

So you tell a friend first, just as it comes out: *i owe femi 40k and i keep avoiding him*. He asks: "What would you say if it was easy?" *sorry i disappeared*. "What stops you from telling him?" *i was ashamed*. "If he sent you this, would you be angry?" *no, i'd be happy*. "Then why would he be? Tell Femi." You write it, and by now you know what it says.

When you tap "I'm done", your message stands next to everything that you told him. If you left out how you feel, that line can be bold: "i was ashamed". If everything is there, he says "It's all there." Otherwise, what is in your message is underlined, and you see yourself what isn't.

Then you send it yourself: "Choose an app to send it" opens your phone's own menu, and there you choose the person. We can't see if you did, so the last page asks you. It has a stamp on your message: "16 words. He wrote 0."

If you press "Make the AI write it", he says no: "I have 19 words left. Femi would know they were mine."

He has only sixty words. Every word he says to you is missing from the letter that he leaves for the next friend, and the room gets a little darker. The letter is all that the next friend knows. It says who to ask about, so he begins: "How is Femi?" If you want, he comes back by himself, tomorrow or in three days. And if you didn't send it: "That's fine. It's still yours. What stops you from telling him?"

![Four phone screens of one visit on the real server. One: "Which message do you keep putting off?", three steps, and above the box: "First, just tell the AI friend: who is it for, and what happened?" Two: he asks "If he sent you this, would you be angry?" Three: "Then why would he be? Tell Femi.", and the paper for the message, where "sorry i disappeared" stands already. Four: "Did you send it to Femi? Only you can know.", what you told him and what you wrote side by side, a stamp "16 words. He wrote 0.", and "He wrote none of this."](docs/one-visit.jpg)

| | |
| - | - |
| Proof | [All tests](TESTS.md), and [38 whole conversations](docs/50-conversations.md) with an older version, word for word, with every miss that we found |
| Made for | Fly.io's Hack-mas, 26 December 2026 to 1 January 2027: an agent on a Fly Sprite, with two Sprites connectors: Groq to read, Deepgram to speak |

## He asks what stops you

You could just open the chat and write. Mostly you have known for weeks what you want to say. So he goes for what is in the way, and your answer decides where he goes:

| You say | He goes this way |
| - | - |
| "no courage", "i'm shy" | "What's the worst she could say?" *she doesn't have it* "And then you say?" *half is fine for now* "See? You have an answer." |
| "she will be angry", "what if he says no" | You have said the worst already, so: "And then you say?" |
| "it's been so long", "my pride", "he should call first" | "If he sent you this, would you be angry?" If yes: "For how long?" *a day* "That's shorter than the waiting." |
| "i don't know how to start" | "You've started already. It's on the paper." |
| "no time" | "You've said it already, in 8 words." |
| "i lost her number" | "Write it first. Then find her." |
| "i'm scared of him", "he will beat me" | "You don't have to tell him." He asks nothing more, and the way to real people stands right there |

Your two sentences stay beside you until the end: *If this comes back: "she doesn't have it". You say: "half is fine for now".* They are your plan for the moment when the answer comes, and they are yours too.

Plain rules choose the way ([stops.js](friend/stops.js)), not an AI. So it also works when the free AI has no answer left. For a thank you or an old friend he first asks for something to remember: an AI picks the question that fits from [a list that was written by hand](friend/lines.js). It never writes one. When it did, he asked "What made you two laugh?", and nobody had mentioned laughing.

Under your message stands one true sentence, if one fits: "In experiments, people who asked for help heard yes far more often than they had expected." There are [five of them](public/facts.js), each with a link to the study or to its university or society.

## He never writes your message

Why not? In [an experiment with 208 adults](https://news.osu.edu/ai-can-help-write-a-message-to-a-friend--but-dont-do-it/), those who were told that a friend had used AI for a message felt that the friend had made less effort, and they were less satisfied with the friendship. So it doesn't have to be perfect. It has to be yours.

- The server has no call that sends a text for your message box. The page puts only your own words into it: from a moment ago, or your draft after a reload. A [test](test/page.test.js) looks for the usual ways to break this. (In an example, the page fills in the example's text and says so.)
- "He wrote none of this" goes away if four of his words in a row are in your message ([his-words.js](shared/his-words.js)).
- His jokes are about himself and his few words, never about you. If he sees that it is about death, danger or illness, he makes none, and he doesn't ask what stops you.
- If you may be in danger, he stops and shows you where to find real people. Two AIs read every text for that: one at Groq ([mind.js](server/mind.js)), and [a small one of our own](own-ai/README.md) that runs on our server. If Groq doesn't answer, our own one does it alone, he makes no jokes, and the link to real people stands right above the box. If it finds something, the page asks "Are you safe?", and he waits. All of this can miss it. [The numbers](TESTS.md#danger)

## How he looks at your message

<img src="docs/he-notices.jpg" width="330" align="right" alt="The page on a phone, on the real server, before the message is sent. Above: What you told the AI friend. Bold: it's not in your message. Do you want to add it? Then three lines. In grey: i owe femi 40k and i keep avoiding him, and sorry i disappeared. In bold: i was ashamed. Below: Your message to Femi: sorry i disappeared. i still owe you the 40k. can i pay you 10k a month?">

- Everything that you typed for your message stands next to it. That is plain code ([both.js](shared/both.js)), so it can't show you a line that you didn't write.
- One line can be bold, because your message leaves it out. It is always a feeling, a wish or a memory, and an AI, our own code and then a second AI have to agree on it. Nothing is bold if anything that you told him sounds like a secret, a lie, an insult or a threat ([notice.js](server/notice.js)).
- If nothing may be bold, the words that are in your message are underlined, and the rest is up to you.
- If the AI and our code both find everything in it, he says "It's all there." If the AI needs more than 2 seconds, he says nothing.
- If it is about danger, death or illness, nothing of this appears. On the last page you still have both papers.
- **Built, and switched off:** he can also ask about that line: "You told me: i was ashamed. Does Femi know?" In our first test with forty invented stories he asked three times about something that he should have left alone: a lie, a secret, and something about somebody else. One is too many. In a second test, with other stories and stricter rules, he asked nothing wrong, but he found only 6 of 12. So he does not ask, and the line is only bold. [The numbers](TESTS.md#he-looks-at-your-message).

<br clear="right">

## Why he needs his own computer

He is a small program, and he lives on a computer of his own, a [Fly Sprite](https://sprites.dev). It is made when you send your first words, and it is only for you.

**What it does that a normal chat can't.** The whole place where you talked can be thrown away. What you say, how many words he has left, what he answers and his letter: all of that happens and is written down on that computer ([friend/main.js](friend/main.js)). Our server reads your words for a moment, to look for danger and to ask an AI for him. It keeps none of them. A [test](test/visits.test.js) deletes his notes in the middle of a visit, and then our server doesn't know what you said.

**You can look.** While you talk to him, "Look into his computer" shows the file with his notes, read from there at that moment. It only ever shows your own visit.

![Two dark papers under the button "Look into his computer". Left, during the visit: the name friend-16c739a8d2, running for 9 seconds, and his notes with "i owe femi 40k and i keep avoiding him". Right, 22 seconds later, after the end: the same name, "404, not found", asked at Fly.io.](docs/his-computer.jpg)

**What really happens when it is deleted.** When you copy your message, the whole computer goes, with him and his notes about you. We ask Fly.io for it until the answer is 404, not found, and the last page says how many seconds that took. What you typed stays in your browser until you close the tab, and his letter stays there until you delete it. The next friend is a new program on a new computer, and gets that letter and nothing else.

**What it doesn't do.**

- An AI at Groq, a company in the USA, reads your words too, and deleting his computer changes nothing there. By [Groq's contract](https://console.groq.com/docs/legal/services-agreement) they are not used for training, and we have switched on [Zero Data Retention](https://console.groq.com/docs/your-data), so Groq doesn't store them. The usual forms of phone numbers, links and mail addresses are taken out first.
- If you tap "Hear his voice", Deepgram, also a company in the USA, makes his voice. It gets his lines and not yours, but the name of your person can be in them. With every line we opt out of its training, and then it [keeps the line only until it is spoken](https://developers.deepgram.com/docs/the-deepgram-model-improvement-partnership-program).
- His first answer comes from our server, because his computer needs two to five seconds to start.
- If you want him to come back by himself, our server keeps the address of your browser until that one message is out, and then deletes it. The signal that it sends is empty: no name and no text. "How is Femi?" comes from your own browser ([reminders.js](server/reminders.js), [sw.js](public/sw.js)). On an iPhone, your calendar reminds you instead, unless the page is on the Home Screen.
- He would talk just as well without it. And you still have to believe our page when it says 404, or read the code.

## How it is made

| Part | What it does | Where |
| - | - | - |
| One Sprite, always the same | The door: serves the page, brings him your words, asks the AI for him. Sleeps when nobody is there | [server](server) |
| One Sprite for each friend | He lives there, with his notes. Made for one visit, deleted at the end | [friend](friend), [friends.js](server/friends.js) |
| Sprites connector for Groq | Is somebody in danger, who is it for, is it serious, which question fits, what is not in the message. The key stays with Fly, and this code never sees it | [groq.js](server/groq.js), [prompts.js](content/prompts.js) |
| Sprites connector for Deepgram | His voice, only if you tap "Hear his voice". Nearly everything that he can say was recorded once, 235 small sounds. Only a sentence with a name in it is made on the spot | [voice.js](server/voice.js), [voice](voice) |
| Our own small AI | Reads every text for danger on the server itself, so it is there when Groq isn't. 33 million numbers, trained for this, with an engine in 150 lines of C | [own-ai](own-ai), [own-ai.js](server/own-ai.js) |
| A Sprites automation | Wakes the server when the next friend is due tomorrow or in three days. For "In 1 minute" the server simply stays awake | [reminders.js](server/reminders.js) |
| A token that can only touch Sprites whose names begin with `friend-` | A mistake in this code can't delete anything else | [sprites.js](server/sprites.js) |

Everything he says is written by hand ([lines.js](friend/lines.js), [letters.js](friend/letters.js)). The AI only decides what fits. No library is used, on the server or on the page, not even for our own AI.

## When something breaks

- One AI model is busy, slow or has used up its free limit: the next one is asked. There are four ([config.js](server/config.js)).
- No model answers: our own small AI reads for danger, and he still asks what stops you. On a serious day, or if our AI isn't sure, he says "I can't think right now. Write it anyway."
- No computer can be made, both places are taken, or you are offline: the page says so, your words stay, and you can still write and copy your message.

## Run it

You need Node 22 or newer on a Mac or Linux, and nothing else.

```sh
npm test          # all rules, without Fly and without AI
npm run dev       # the whole app on your machine: http://localhost:8080
```

On your machine the friends' computers are folders, and the AI at Groq is a stand-in that can't think. Our own small AI is the real one. It is good enough to try every path.

## What is weak

- Nobody outside has used it yet, as far as we know. The maker did, on the morning of 1 January, and the older conversation didn't help him. So the questions about what stops you are only some hours old, and we don't know yet if they help anybody to send it.
- The rules that choose his way are plain words. Somebody who answers in another language, or in a way that we didn't think of, gets "What's the worst she could say?". That mostly fits, but not always.
- The [38 whole conversations](docs/50-conversations.md) were played before this change. Numbers 14 to 25 are not played at all: the ones in Pidgin, and the ones where somebody types "write it for me".
- Only two people can visit at the same time. Fly's free plan allows three Sprites, and one of them is the server.
- Groq's free plan gives each of the four models 100 answers a day, and a visit needs seven or eight. So after about 50 visits in a day, our own small AI reads alone.
- 60 visits a day, and 4 for one browser, so that the free credit at Fly.io lasts. It ends on 6 January 2027. After that no new friend can come, and only [the copy](https://phoenix-2203.github.io/sixty-words/) is left.
- Our own small AI misses danger too: 17 of 60 texts in our test, and it stopped 3 of 60 ordinary ones. The big ones at Groq also miss some.
- For adults only, and he answers in plain English.

## Licence

[Apache 2.0](LICENSE), see [NOTICE](NOTICE). The typefaces have their own free licences, [listed here](public/fonts/README.md).

Built by ph0enix ([@phoenix-2203](https://github.com/phoenix-2203)). If you use this code, please link back to this repo.
