# Sixty Words

You owe Femi 40k. You keep avoiding him, and every week the message gets harder to write.

<img src="docs/one-visit.jpg" width="820" alt="Three phone screens of one visit on the real server. One: a house in the evening, people in the windows type a message and delete it again, and above it: Which message do you keep putting off? Two: the AI friend's small computer stands on your window sill, with two eyes and a dot for every word that he has left. He asks: If he sent you this, would you be angry? Three: Is this what you want to send? Your message to Femi, and below it your own line from before, i was ashamed, to tap and add. Under it a yellow note: Afraid to be honest? In experiments, honest talks went better, and hurt less, than people had expected.">

**An AI friend that helps you finally send it, in your own words. He won't write it for you.**

**[Try it: sixty-front-catao.sprites.app](https://sixty-front-catao.sprites.app)** (no login, best on a phone)

## Judges start here

You need no story of your own: every text is filled in, and you only tap. Our program doesn't read, so you will need longer than it did.

| Tap this | You will see this | Our program, on the live page |
| - | - | - |
| "Try a ready story", "Money I owe", then always the dark button | "What stops you from telling him?" Your answer decides what he asks next. Before you send it, tap your own line "i was ashamed" to add it. At the end a stamp: "He wrote 0.", and the screen of his computer goes dark, because it is deleted | 9 taps, 7 to 8 seconds, 10 of 10 worked |
| At its end: "In 1 minute (to try it)". Then close the page (Android or a computer) | The next friend comes back by himself: "How is Femi?" | 10 of 10 came, 1.0 to 1.5 seconds late |
| "Try a ready story", "Make him write it" | You practise the worst reply from your boss. Then you try to make him write it. He says no, also if you trick him in your own words | 14 taps, 14 to 16 seconds, 10 of 10 |
| During a visit "How it works", then "Look into his computer". The same again after the end | His notes about you, read from his computer at that moment. After the end: 404, not found | |
| "Watch an example first" | A real visit that plays by itself. Nobody has to be there for it | 34 seconds |

Only two people can visit him at the same time, because the free plan allows three computers. If both places are taken, the ready stories play a real visit that was written down, and the page says so. There is also [a copy of the page without any server](https://phoenix-2203.github.io/sixty-words/).

## What we measured on Sprites

| | |
| - | - |
| A friend's computer is made, and he has moved in | 1.5 to 4.2 seconds, in the middle 2.6 (147 friends on 1 January. One more needed 8.2) |
| It is gone, and Fly.io answers 404 | 0.9 to 2.8 seconds (30 visits on the live page) |
| What our key can't touch | Everything whose name doesn't begin with `friend-`. We tried it with this server itself and with a Sprite of another name: 403, forbidden. A mistake in this code can't delete anything else |

## One visit

You tell a friend first, just as it comes out: *i owe femi 40k and i keep avoiding him*. He asks: "What would you say if it was easy?" *sorry i disappeared*. "What stops you from telling him?" *i was ashamed*. "If he sent you this, would you be angry?" *no, i'd be happy*. "Then why would he be? Tell Femi." You write it, and by now you know what it says.

When you tap "I'm done", the page asks: "Is this what you want to send?" If you left something out, your own words from before stand there, and a tap adds them: *i was ashamed*. Below is a yellow note with a true sentence against the fear, and the study that it comes from.

Then you send it yourself. "Choose an app to send it" opens your phone's own menu, and there you choose the person. We can't see if you did, so the last page asks you. It has a stamp on your message: "19 words. He wrote 0."

He has only sixty words. They are the dots on his screen. Every word he says to you is missing from the letter that he leaves for the next friend, and the evening gets a little darker. Then his computer is deleted. The letter is all that the next friend knows, and it says who to ask about: "How is Femi?" If you want, he comes back by himself, tomorrow or in three days.

**You wrote to four people?** Then four letters wait for you, each with a name and a time. You tap the one that you mean, and the next friend opens only that one.

<img src="docs/letters.jpg" width="820" alt="Three phone screens. One: the end of a visit. What you told him and what you wrote lie side by side, with a stamp: 19 words. He wrote 0. Two: Which message is it about? Four envelopes with names and times: your sister, Femi, your boss, and Kemi. On the one for Femi it says: sent. Three: the next friend has opened one of them and asks: How is Kemi?">

## He asks what stops you

You could just open the chat and write. Mostly you have known for weeks what you want to say. So he goes for what is in the way, and your answer decides where he goes:

| You say | He goes this way |
| - | - |
| "no courage", "i'm shy" | "What's the worst she could say?" *she doesn't have it* "And then you say?" *half is fine for now* "See? You have an answer." |
| "she will be angry", "what if he says no" | You have said the worst already, so: "And then you say?" |
| "i don't want to hurt him", "she's so nice" | "If it was you, would you want to know?" *yes, i would* "Then he does too." |
| "it's been so long", "my pride" | "If he sent you this, would you be angry?" If yes: "For how long?" *a day* "That's shorter than the waiting." |
| "i don't know how to start" | "You've started already. It's on the paper." |
| "i lost her number" | "Write it first. Then find her." |
| "i'm scared of him", "he will beat me" | "You don't have to tell him." He asks nothing more, and the way to real people stands right there |

What you are afraid of comes out of that person's window, in your own words: "she will say i forgot her birthday" becomes a small card, "you forgot my birthday". And your plan stays beside you until the end: *If this comes back: "i don't have it". You say: "half is fine for now".*

Plain rules choose the way ([stops.js](friend/stops.js)), not an AI. So it also works when the free AI has no answer left. For a thank you or an old friend he first asks for something to remember: an AI picks the question that fits from [a list that was written by hand](friend/lines.js). It never writes one. When it did, he asked "What made you two laugh?", and nobody had mentioned laughing.

## Is this what you want to send?

<img src="docs/before-you-send.jpg" width="330" align="right" alt="The page before a message is sent, on a phone. Is this what you want to send? To Tunde: Hey Tunde, thank you for asking me. But my answer is no. Below: You also told the AI friend this. Tap to add it: i only see you as a friend. Then a yellow note: Afraid that a no hurts? In experiments, a clear no hurt for a shorter time than no answer at all. The study.">

- The page offers only lines that you typed yourself ([adds.js](server/adds.js)), three at most, and nothing is added without your tap. If a line talks about the person, it is turned to them: "i miss her" becomes "i miss you", and the page says so.
- It leaves out everything that sounds like a secret, a lie that you admit, an insult, a threat, or something about somebody else. Plain code finds the lines. If an AI at Groq has an answer left, it can only take lines away.
- We tried that with 213 invented stories. In the 102 where nothing may be offered, nothing is. But we repaired the rules with these same stories. On new ones they were wrong in 2 to 7 of about 20 each time, so they are not perfect. [The numbers](TESTS.md#is-this-what-you-want-to-send)
- The yellow note fits what you are afraid of. There are [nine of them](public/facts.js) from eight studies: for a thank you, a sorry, a no, a favour, a long silence. Each one links to its study.
- On a serious day, with death, danger or illness, none of this appears.

<br clear="right">

## He never writes your message

Why not? In [an experiment with 208 adults](https://news.osu.edu/ai-can-help-write-a-message-to-a-friend--but-dont-do-it/), those who were told that a friend had used AI for a message felt that the friend had made less effort, and they were less satisfied with the friendship. So it doesn't have to be perfect. It has to be yours.

| | An AI that writes it for you | Sixty Words |
| - | - | - |
| Whose words are in the message | its words | only yours |
| What stops you from sending it | it doesn't ask | that is what he asks |
| If the answer is a no | you read it alone | you have practised your reply |
| What happens to your story | it stays in your list of chats until you delete it | his computer is deleted, and the page shows you Fly.io's 404 |

- The server has no call that sends a text for your message box. A [test](test/page.test.js) looks for the usual ways to break this. (In an example, the page fills in the example's text and says so.)
- "He wrote none of this" goes away if four of his words in a row are in your message ([his-words.js](shared/his-words.js)).
- If you press "Make the AI write it", he says no: "I have 19 words left. Femi would know they were mine."
- If you may be in danger, he stops and shows you where to find real people. Two AIs read every text for that: one at Groq ([mind.js](server/mind.js)), and [a small one of our own](own-ai/README.md) that runs on our server. If Groq doesn't answer, our own one does it alone, and the link to real people stands right above the box. All of this can miss it. [The numbers](TESTS.md#danger)

## Why he needs his own computer

He is a small program, and he lives on a computer of his own, a [Fly Sprite](https://sprites.dev). It is made when you send your first words, and it is only for you.

**What it does that a normal chat can't.** The whole place where you talked can be thrown away. What you say, how many words he has left, what he answers and his letter: all of that happens and is written down on that computer ([friend/main.js](friend/main.js)). Our server reads your words for a moment, to look for danger and to ask an AI for him. It keeps none of them. A [test](test/visits.test.js) deletes his notes in the middle of a visit, and then our server doesn't know what you said.

**You can look.** While you talk to him, "Look into his computer" shows the file with his notes, read from there at that moment. It only ever shows your own visit.

![Two dark papers under the button "Look into his computer". Left, during the visit: the name friend-16c739a8d2, running for 9 seconds, and his notes with "i owe femi 40k and i keep avoiding him". Right, 22 seconds later, after the end: the same name, "404, not found", asked at Fly.io.](docs/his-computer.jpg)

**What really happens when it is deleted.** When you copy or send your message, the whole computer goes, with him and his notes about you. We ask Fly.io for it until the answer is 404, not found, and the last page says how many seconds that took. What you typed stays in your browser until you close the tab, and his letters stay there until you delete them. The next friend is a new program on a new computer, and gets one letter and nothing else.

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
| Sprites connector for Groq | Is somebody in danger, who is it for, is it serious, which question fits, which lines must not be offered. The key stays with Fly, and this code never sees it | [groq.js](server/groq.js), [prompts.js](content/prompts.js) |
| Sprites connector for Deepgram | His voice, only if you tap "Hear his voice". Nearly everything that he can say was recorded once, 238 small sounds. Only a sentence with a name in it is made on the spot | [voice.js](server/voice.js), [voice](voice) |
| Our own small AI | Reads every text for danger on the server itself, so it is there when Groq isn't. 33 million numbers, trained for this, with an engine in 150 lines of C | [own-ai](own-ai), [own-ai.js](server/own-ai.js) |
| A Sprites automation | Wakes the server when the next friend is due tomorrow or in three days. For "In 1 minute" the server simply stays awake | [reminders.js](server/reminders.js) |
| A token that can only touch Sprites whose names begin with `friend-` | A mistake in this code can't delete anything else | [sprites.js](server/sprites.js) |
| The view from your window | The house, his computer and their window, drawn by code, 14 KB. It stands still if your device asks for less motion, and screen readers skip it | [street](public/street) |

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

- Three people have tried it, as far as we know: the builder and two of his friends. Many changes came from what they said, and the newest ones are only some hours old. We don't know yet if he helps a stranger to send a message.
- The rules that choose his way are plain words. Somebody who answers in another language, or in a way that we didn't think of, gets "What's the worst she could say?". That mostly fits, but not always.
- The [38 whole conversations](docs/50-conversations.md) in this repo were played with an older version. Numbers 14 to 25 are not played at all: the ones in Pidgin, and the ones where somebody types "write it for me".
- Only two people can visit at the same time. Fly's free plan allows three Sprites, and one of them is the server.
- Groq's free plan gives each of the four models 100 answers a day, and a visit needs five to seven. When they are used up, plain rules and our own small AI do it alone. Then he sometimes has to ask for a name that you have already said.
- 60 visits a day, and 4 for one browser, so that the free credit at Fly.io lasts. It ends on 6 January 2027. After that no new friend can come, and only [the copy](https://phoenix-2203.github.io/sixty-words/) is left.
- Our own small AI misses danger too: 17 of 60 texts in our test, and it stopped 3 of 60 ordinary ones. The big ones at Groq also miss some.
- For adults only, and he answers in plain English.

## Proof and licence

[All tests, with every miss](TESTS.md). Made for Fly.io's Hack-mas, 26 December 2026 to 1 January 2027: an agent on a Fly Sprite, with two Sprites connectors, Groq to read and Deepgram to speak.

[Apache 2.0](LICENSE), see [NOTICE](NOTICE). The typefaces have their own free licences, [listed here](public/fonts/README.md).

Built by ph0enix ([@phoenix-2203](https://github.com/phoenix-2203)). If you use this code, please link back to this repo.
