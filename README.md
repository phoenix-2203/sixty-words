# Sixty Words

**An AI friend that helps you finally send it, in your own words. He won't write it for you.**

![Four phone screens of one visit on the real server, with the story of our example. "Which message do you keep putting off?" Then he asks: "How much can you pay now?" Then "Write it for me" is pressed, and he says no. At the end two papers lie side by side: "What you told him" and "What you wrote to Femi". Under them: "He wrote none of this."](docs/one-visit.jpg)

You owe Femi 40k. You keep avoiding him, and every week the message gets harder to write.

So you tell a friend first, just as it comes out: *i owe femi 40k and i keep avoiding him*. He asks one or two short questions. Then he turns you round: "Don't tell me. Tell Femi." You write it, you copy it, and you send it yourself.

If you press "Write it for me", he says no: "I have 30 words left. Femi would know they were mine."

He has only sixty words. Every word he says to you is missing from the letter that he leaves for the next friend, and the room gets a little darker. When you come back, the letter is all that the next friend knows. It says who to ask about, so he begins: "How is Femi?"

| | |
| - | - |
| Try it | [sixty-front-catao.sprites.app](https://sixty-front-catao.sprites.app) (private while we build: it asks for a Fly.io login) |
| In a hurry | "Watch one first (30 seconds)" on the first page. It is saved in the page and works without any AI |
| Proof | [38 whole conversations, word for word, with every miss that we found](docs/50-conversations.md), and [all tests](TESTS.md) |
| Made for | Fly.io's Hack-mas, 26 December 2026 to 1 January 2027: an agent on a Fly Sprite, with the Sprites connector for Gemini |

## What he asks

Usually first: "What would you say if it was easy?" Then an AI looks for one more question that fits exactly this story, and drops the bad ones. These are the first ten from our test, not the best ten. It took twenty stories to get them, and three are odd: the ones about the guitar, the oga and the rice.

| They typed | and then | He asked |
| - | - | - |
| i nevr thankd my ant for lettin me stay wiv her wen i lost my job | tht she savd me | Did she say anything special? |
| hvnt paid bak my cusin the 15k n its ben 8 mnths | sory it took so long | Have you talked to them lately? |
| i brok my frends guitar n sed it was alredy broke | it was me | What really happened? |
| forgt my dads 60th brthday. he didnt say anythin | im so sory dad | Have you seen him since then? |
| boss | sorry | What do you need to tell them? |
| my oga at work has been shouting at me in front of customers since last month and I… | that it is paining me | Who can you talk to tonight? |
| I collected money from my elder sister for my WAEC and I told her I passed. I did not… | that I am ashamed and I will write it again | What are you most sorry for? |
| My uncle helped me with school fees and I have not greeted him since I started working | I am now working because of you | What was his biggest hope for you? |
| thank my aunt | do you know any good rice recipes | What did she say then? |
| my brother and me havent talked since the house was sold. it started with the money for… | you paid it. i was wrong | What do you want to happen now? |

## He never writes your message

- The server has no call that sends a text for your message box. The page puts only your own words into it: from a moment ago, or your draft after a reload. A [test](test/page.test.js) looks for the usual ways to break this. (The example plays by itself, so there the page does type.)
- "He wrote none of this" goes away if four of his words in a row are in your message ([his-words.js](shared/his-words.js)).
- His jokes are about himself and his few words, never about you. If he sees that it is about death, danger or illness, he makes none.
- If you may be in danger, he stops and shows you where to find real people ([care.js](server/care.js)). He can miss it. That is why a link to real people is on every page.

## Why he needs his own computer

He is a small program, and he lives on a computer of his own, a [Fly Sprite](https://sprites.dev). It is made when you send your first words, and it is only for you.

**What it does that a normal chat can't.** The whole place where you talked can be thrown away. What you say, how many words he has left, what he answers and his letter: all of that happens and is written down on that computer ([friend/main.js](friend/main.js)). Our server reads your words for a moment, to look for danger and to ask Google's AI for him. It keeps none of them. A [test](test/visits.test.js) deletes his notes in the middle of a visit, and then our server doesn't know what you said.

**What really happens when it is deleted.** When you copy your message, the whole computer goes, with him and his notes about you. We ask Fly.io for it until the answer is 404, not found, and the last page says how many seconds that took. What you typed stays in your browser until you close the tab, and his letter stays there until you delete it. The next friend is a new program on a new computer, and gets that letter and nothing else.

**What it doesn't do.**

- He thinks with Google's AI (Gemini, the free plan). Google may keep what it reads, and people there may read it. Deleting his computer does not delete that. The usual forms of phone numbers, links and mail addresses are taken out first.
- His first answer comes from our server, because his computer needs two to five seconds to start.
- He would talk just as well without it. And you still have to believe our page when it says 404, or read the code.

## How it is made

| Part | What it does | Where |
| - | - | - |
| One Sprite, always the same | The door: serves the page, brings him your words, asks the AI for him. Sleeps when nobody is there | [server](server) |
| One Sprite for each friend | He lives there, with his notes. Made for one visit, deleted at the end | [friend](friend), [friends.js](server/friends.js) |
| Sprites connector for Gemini | Is somebody in danger, who is it for, is it serious, which question fits. The key stays with Fly, and this code never sees it | [gemini.js](server/gemini.js), [prompts.js](content/prompts.js) |
| A token that can only touch Sprites whose names begin with `friend-` | A mistake in this code can't delete anything else | [sprites.js](server/sprites.js) |

Everything he says except one question is written by hand ([lines.js](friend/lines.js), [letters.js](friend/letters.js)). No library is used, on the server or on the page.

## When something breaks

- The AI is down or slow: after about six seconds he says "I can't think right now. Write it anyway." The longest wait in our conversations was 6.1 seconds, measured on the server with one visitor at a time.
- No computer can be made, both places are taken, or you are offline: the page says so, your words stay, and you can still write and copy your message.
- Google's free AI may not be used in Europe. If the time zone of your browser is there, he works without it. Then he has only his own lines, and often has to ask who it is for.

## Run it

You need Node 22 or newer on a Mac or Linux, and nothing else.

```sh
npm test          # all rules, without Fly and without AI
npm run dev       # the whole app on your machine: http://localhost:8080
```

On your machine the friends' computers are folders and the AI is a stand-in that can't think. It is good enough to try every path.

## What is weak

- Nobody outside has used it yet. Our conversations are invented, and a program typed them. So we don't know if he helps anybody to send it.
- Conversations 14 to 25 are not played yet: the ones in Pidgin, and the ones where somebody types "write it for me".
- Only two people can visit at the same time. Fly's free plan allows three Sprites, and one of them is the server.
- 60 visits a day, and 4 for one browser, so that the free credit lasts. It ends on 6 January 2027. After that no new friend can come, and Fly's docs don't say if the page itself stays open.
- For adults only, and he answers in plain English.

## Licence

[Apache 2.0](LICENSE), see [NOTICE](NOTICE). The typefaces have their own free licences, [listed here](public/fonts/README.md).

Built by ph0enix ([@phoenix-2203](https://github.com/phoenix-2203)). If you use this code, please link back to this repo.
