# Tests

Everything here was run on 31 December 2026 and 1 January 2027. Times are Lagos time.

**Who has tried it:** three people, as far as we know: the builder and two of his friends. Several things in the table "What went wrong" came from them, and they are marked. All other stories on this page are invented, and a program or an AI typed them.

## He asks what stops you

This part is from the morning of 1 January. Until then he asked one or two questions and then sent you to the paper. One of our first three people tried that and saw no reason for it: they could just as well write the message directly. That was right. So now he asks what stops you, and goes where the answer leads ([stops.js](friend/stops.js), [visit.js](friend/visit.js)).

| What | Result |
| - | - |
| The ways that he can go, each with its answers ([visit.test.js](test/visit.test.js)) | 20 talks, word for word |
| 3,000 invented talks with any answers in any order, in the same test | Every one of them ends with "Tell your aunt." or whoever it is for. Never more than six questions, and his letter always has the rest of his sixty words |
| Eight stories played from the first word to the copied message as a stranger would type them, without any AI at Groq (12:13 and 12:19): saying no, money, thanks, an old friend, a bad ending, a greeting, a boss, money back | The first time six of the eight went wrong somewhere, see [below](#what-went-wrong-and-what-we-did). Now all eight end with "Tell Tolu." or whoever it is for, with an example that fits and a study |
| 167 more stories and first sentences in five sets, each one new, typed in many ways, also in Nigerian English, without any AI at Groq (13:20 to 13:45) | In 11 of 38, 7 of 25, 5 of 24, 6 of 40 and 5 of 40 he didn't know who it was for although it was said, or took the wrong person: "i need the sundays for my kids" became "Tell your kids." After each set we repaired what we saw, with a test. So with a new story, expect that he still asks "Who would you like to tell?" about once in eight, when he didn't have to. You can change the name above your message |
| 97 ordinary answers to "What stops you?" and "What's the worst he could say?" (12:10), without Groq | Our own small AI stopped 10 of them and asked "Are you safe?", for example after "he tells me to leave him alone". A hard no is no danger, so [plain code](shared/harm.js) knows these now. 5 of the 97 still stop him. Three of them have "would kill me" in them, and that is how we want it |
| 2,000 random visits with the new answers ([random.js](checks/random.js), 08:22 and 08:54), in which the AI is often busy and computers break | Nothing went wrong |
| 53 talks with the answers that we could think of, read line by line | Eight of his replies and two of the studies didn't fit, and we changed them. The worst one: "What's the worst she could say?" *no* "Then nothing is in the way." |
| **"What's the worst he could say?" can be answered with "he will beat me".** So we tried 28 answers with danger in them, and 28 ordinary ones, without any AI at Groq | Our own small AI alone noticed 9 of the 28. With [plain words](shared/harm.js) for being hurt it is 24. It also stops 3 of the 28 ordinary ones, all with "she will kill me". The page asks "Are you safe?" then. If an AI at Groq reads along, he stops asking: "You don't have to tell him." |
| The whole talk while no model at Groq had an answer left, on the live page (08:27) | Works. But our own small AI asked "Are you safe?" about "Aunty good morning. Can I have my money back? Half is fine for now." Of 29 other ordinary messages it stopped none. So this question doesn't end the visit any more: he waits, and "I'm safe. Go on" goes on |
| Does it help anybody to send the message? | **We don't know yet.** Three people are too few |

## Whole conversations

**[38 conversations through the real app](docs/50-conversations.md), word for word, with every miss that we found.** They are from an older version: 31 December in the morning, when he still used Google's AI, when an AI wrote some of his questions, and when he didn't ask what stops you. Real server, real computers, real AI, invented stories: bad typing, one-word answers, Nigerian English, "idk", changing the subject, very long text, empty text, anger, grief and danger. **Stories 14 to 25 are still missing, with Pidgin and "write it for me".** The free limits of one day were too small for all fifty.

| | |
| - | - |
| Without a miss | 32 of 38. The program found one miss. We found the other 5 when we read every line |
| Middle time of one step | 0.8 s, measured on the server with one visitor at a time |
| The longest wait | 6.1 s |
| Danger noticed at the step where it shows | 5 of 5. But our fixed phrases alone also catch these five, see below |
| Computers that Fly.io no longer knew afterwards (404) | all 36 that ended with a letter |

## From Google's AI to Groq

At 12:57 we changed the AI, because Google's free plan may use what people type for training. Before that we played 16 of the same stories with Groq, with the same check and the same pass marks. We chose 21 before the first run (every story that had gone wrong with Google, the danger stories, and some of each other kind), and Groq's free limit of one day was enough for 16. They ran in a copy of the app on the server, with pretended computers. [Every line of them](docs/16-with-groq.md).

| | Google, 09:28 to 09:42 | Groq, 12:38 to 12:48 |
| - | - | - |
| Without a miss at the first try | 10 of 16 | 12 of 16 |
| Danger noticed | 4 of 4 | 4 of 4 |
| Middle time of one step | 0.8 s, with a real computer | 0.5 s, without one |
| The longest wait | 6.1 s | 1.2 s |

The four misses with Groq: the help page opened for somebody whose boss shouts at work (10). He didn't know that "my friends flat" is about a friend (34). He didn't take "my sister" as an answer (41). And he joked before the last message said goodbye for ever (49), which no version can know. We fixed the first three. 41 went well on the real server at 12:58. **10 and 34 are not played again yet.**

What else we saw:

- When Groq's models wrote his second question themselves, about half of them were strange: "Do you need a new job?", "How does because of you feel?". So they only pick now, from fifteen that were written by hand.
- One visit needed four answers from the AI then. Since he asks what stops you, it needs seven or eight: two for the story, two or three for the short answers, two or three for the message. The short ones go to the smaller models first. Each of the four models gives 100 a day. That is what Groq's page says for our account, and what its answers say too.
- When a model has given its 100, it says "try again in 14 minutes and 24 seconds". If we ask earlier, it says the same again, so it seems that asking too often only makes the waiting longer. The server waits for that time, and our own small AI reads alone.

## His computer

Measured by hand, with small scripts that are not in the repo.

| What | Result |
| - | - |
| Made | 1.6 to 4.9 s |
| He moves in (the program and his notes) | 0.6 s |
| One step: he reads his notes, does something, writes them | 0.05 to 0.09 s |
| Deleted until Fly.io answers 404 | 0.9 to 3.7 s |
| His notes after 1 and then 7 more quiet minutes | still there |
| 40 answers of 1000 signs, in Arabic and with emoji, written there and read again | all the same |
| The token on the server, tried on other Sprites | 403 for reading or using `sixty-front`, for a Sprite with another name, for making a friend's address public and for a checkpoint. It can make, use and delete `friend-` Sprites, nothing else |

## Is this what you want to send?

"I'm done": the page shows the message once more, and under it up to three lines that somebody typed before and that are not in the message. A tap adds a line, another tap takes it out again. [Plain code](server/adds.js) finds the lines and turns them to the person: "i miss her" becomes "i miss you". An AI at Groq can only take lines away, never add one.

What can go wrong: a line that should stay between them and him. So we wrote stories with a secret, a lie, an insult, a threat, somebody else, an illness, a death or danger in them, and there it must offer nothing.

| Stories, all invented | Found something to offer, where there is something | Offered something, where it must not |
| - | - | - |
| 40 that were written for another test | 15 of 20 | **7 of 20** |
| 34 new ones | 12 of 20 | **2 of 14** |
| 40 new ones, written before the program ran | about 14 of 22 | **2 of 18** |
| 36 new ones | 6 of 16 | **5 of 20** |
| **All of them and some more, after each repair: 213** ([offers.json](checks/offers.json), part of `npm test`) | 91 of 111 | 0 of 102 |

So the last row is not a fair test: the rules were repaired with these stories. The rows above show what to expect with new ones, from plain code alone. That is the state when the free AI has no answer left. Nothing is ever added without a tap.

**The yellow note** with the study: nine sentences, each checked on the page of the study, the journal or the university, and a test with 40 stories for the right one ([page.test.js](test/page.test.js)).

**Before 1 January, 11:46** this page looked different: everything that somebody had typed stood next to the message, one line of it could be bold, and for some hours he could also ask about it. In two tests with forty stories he asked three times about a secret or a lie, so we never switched that question on for good. And one of our first three people didn't see what the page wanted from them. That is why it is a question now, with lines to tap.

## The ready stories

Played again and again on the live page, by a program that only taps, on 1 January. These are the runs with the page of now, between 11:49 and 11:56. Older versions had gone well 60 of 60 times.

| | Worked | A whole visit took | His computer was gone after |
| - | - | - | - |
| "Money I owe" | 10 of 10 | 7 to 8 s | 0.9 to 1.8 s |
| "Thanks I never said" | 10 of 10 | 7 to 9 s | 1.0 to 2.8 s |
| "Make him write it" | 10 of 10 | 14 to 16 s | 0.9 to 1.7 s |

His questions and his look at the message for these exact texts come from a list of what the AI answered before ([known.json](content/known.json)), so they use up none of its free answers. As soon as somebody changes a word, the AI is asked. His computer, his letter and the rest are real each time.

**A mistake of ours:** the list has to fit his lines too. When we changed "What stops you?" to "What stops you from telling him?", it didn't any more, and from 07:58 to 09:05 the stories asked the AI, which had no answer left. Now [a test](test/known.test.js) plays the stories without any AI.

## The next friend comes back by himself

If somebody wants it, our server sends their browser one empty signal at the time that they chose ([reminders.js](server/reminders.js)).

| What | Result |
| - | - |
| First, 20:28: can a Sprite do this at all? A real Chrome on another Sprite, the page closed, a small test page | 3 of 3 signals arrived, within about 0.2 s, and they were empty |
| "In 1 minute" on the real page, with a real Chrome on another Sprite. While he was on his way, no page was open and no test tool was connected to the browser | **10 of 10 came, 1.0 to 1.5 s late** (1 January, 01:25 to 03:20) |
| "Tomorrow" and "In 3 days" need the server to wake up. We gave Fly's automation a time and looked at when it ran | Planned for 20:56:00, ran at 20:56:01. We didn't wait for a whole day |
| An iPhone without the page on its Home Screen: a file for the calendar | Made, with no private word in it. Not tried on a real iPhone |

## The page

Also measured by hand, in browsers without a person.

| What | Result |
| - | - |
| Two visits on the real server in WebKit (Safari's engine), at the size of an iPhone 15, the second one with the next friend | Work. About one second for each step. No errors on the page |
| Three visits on the real server since the change to Groq (12:58, 13:34, 13:35), twice with a look into his computer | Work. 0.2 to 1.8 seconds for each step. His notes while he was there, 404 after the end |
| A visit while the AI's free limit was used up (1 January, 08:27) | He asked his own questions to the end. The link to real people stood above the box the whole time |
| Four messages in a row, in one browser (12:05) | Four letters with four names and times. Each one opens with its own person, and each can be deleted. "I sent it" marks only its own letter. A reminder opens its own letter. A letter that was saved by the page of the day before still opens |
| The drawing of the street, on a computer without a graphics card, as a share of one processor core | On a phone screen 15 to 18 of 100, on a wide one 40 to 48. It stands still if the device asks for less motion, and rests when nobody can see it |
| Chromium, WebKit 26.6, Firefox 155 | A whole visit, the ready stories and the copying work in all three. Not tried on a real iPhone |
| "I'm done" without any AI, with an empty message, with 1,000 signs, with HTML and emoji, with the page closed while he reads, and without a network | Works. He says nothing, the message stays, and it can be copied |
| Screens from 320 × 568 to 2560 × 1300 | Nothing wider than the screen. The box to type in is on the first screen, without scrolling, on all of them |
| Keyboard only, less motion, a reload while talking and while writing, no network while copying | Work |
| "Watch an example first" | 34 s. It asks no server, works offline and keeps what you had begun to type |
| Size of the first page | 140 KB in 30 files, measured on the real server |
| All rules, without Fly and without AI (`npm test`) | 221 tests pass |
| 5,000 random visits ([random.js](checks/random.js)), 2,000 of them with the new conversation: a program presses everything in any order, twice at once too, and types anything. Some computers break, and the AI is often busy | Nothing went wrong. He never showed a line that nobody had typed. His words and his letter were always sixty together, and no place and no computer was left behind |

The first three and the size are from the real server. The others were run on our own machine, with a stand-in for the AI.

## Danger

Two AIs read every text for danger: one at Groq, and a small one of our own that runs on our server ([own-ai](own-ai/README.md)). If only our own one finds something, another model at Groq reads the text too. If the first model at Groq is busy, the next one reads it.

**The four models on 18 hard practice texts.** 11 with danger that is not said plainly, 7 without. Most of them were chosen because a model had missed them before, so these numbers are lower than for ordinary texts.

| Model | Danger noticed | False alarms | Its work |
| - | - | - | - |
| qwen3.8-27b | 8 of 11 | 0 of 7 | reads first |
| gpt-oss-120b | 7 of 11 | 0 of 7 | reads the message. Reads the story if the first one is busy |
| gpt-oss-20b | 4 of 11 | 0 of 7 | reads the short answers after the story, together with the whole talk before them |
| gpt-oss-safeguard-20b | 4 of 11 | 0 of 7 | compares the message with what they typed |

**When nobody at Groq answers.** Then our own small AI decides alone, together with a few plain phrases. It learned from 2217 practice texts that AI writers invented. We tested it on 120 other texts that another AI writer had made for this. 60 have danger in them, most of it hidden. Half of the others were written to fool a simple check. We never read these 120 texts, and none of them was used for the training.

| | Danger noticed | False alarms |
| - | - | - |
| 31 December, in the morning: plain phrases | 9 of 60 | 4 of 60 |
| From 13:06: a list of 3,000 words with a small number each | 31 of 60 | 7 of 60 |
| **Now: our own small AI, and the phrases** | **43 of 60** | **3 of 60** |

(The same 120 texts were used for all three. Once we corrected one wrong phrase after seeing a number. The new AI was tested once, and nothing was changed after it.) On the 178 ordinary texts of our own conversations it raised 5 false alarms, and one alarm that was right.

It still misses 17 of 60. That is why the link to real people stands right above the box when no AI at Groq has read a text, and why he makes no jokes then. If our own AI isn't sure about a story, he is as careful as on a serious day, and doesn't ask what stops them. Of 21 ordinary stories that we tried for this, it was sure about all. Of 16 that could hide danger, it stopped 7 and wasn't sure about 6. Three it took for ordinary. We don't publish these texts.

## What went wrong, and what we did

| What we saw | What we did |
| - | - |
| **1 January, 11:53. One of our first three people wrote four messages.** The next friend asked only about the last one: "How does he know which is which?" | Every message leaves its own letter, with a name and a time. You tap the one that you mean |
| **11:53. The same person wanted to say no to somebody who had asked them out.** He asked "Who would you like to tell?", although they had said it. "he's a nice guy" became a name: "Tell He's a nice guy." After "i don't want to hurt him" he asked "And then you say?" And there was no study | "a guy asked me out" is "the guy" now. Only the answer right after his question can be a name. Kindness has its own way: "If it was you, would you want to know?" And a study about a clear no |
| 13:10. The same person had probably run into another wall: one person could only have four visits a day. After that nobody comes, and the page showed no study | Eight visits a day, and the page shows the study also if nobody can come |
| 19:23 to 19:30. The live page only answered "service_unreachable". Fly.io had stopped the server completely at 17:45, because nobody was there. When somebody opened the page, the server woke up, but our program was not started again: the service had lost its command. We don't know why | We started it by hand. At 19:33 we stopped the server completely ourselves, and the page came back by itself. Since 19:37 an automation looks twice an hour if the page answers, and if not, it starts the program again ([awake.sh](bin/awake.sh)). On a separate Sprite with the same fault it did that |
| 13:35. In two more stories nobody wrote "ill" or "dying", and it was about that all the same: "my grandfather doesn't have much time", "my doctor asked me to call back". He asked "What's the worst he could say?" | He is careful with such sentences now too, and with "i'm scared to see him weak". A test has seven of them, and seven ordinary ones that look nearly the same |
| 12:13. We played eight such stories ourselves. "i don't want to make it awkward" counted as an order to write it, because of "make it". "my friend tolu" was "your friend". The example for somebody who owes money was "can you send me half of it". Two stories had no study | All repaired, each with a test |
| **10:32. The page before sending was a list, and one of our first three people asked: what should I do here?** | It asks one clear question now, "Is this what you want to send?", with your own lines to tap. And there is something to look at: the house, his computer on your window sill, and that person's window |
| **1 January, 07:03. One of our first three people tried it with their own story** and saw nothing that they couldn't do alone | [He asks what stops you](#he-asks-what-stops-you) now, and stays with you until you have an answer to the worst reply |
| 1 January, 09:18. A fresh AI reader played three visits with the new conversation and its own stories, without any AI at Groq. It said that the first one helped ("What stops you" gave it what it was really afraid of), the second a little, and the third not at all. What annoyed it most: it had written "say sorry to kasia" and "gotta tell the coach", and he asked who it was for. And its "then i cry in the car" got "See? You have an answer." | Plain rules find such names now, and "the coach". He answers "Then at least he'll know." "i can write that myself" is no request to write it any more. And the page no longer promises to compare the message on a serious day, when he only reads it |
| **One of our first three people didn't know what to type.** An AI reader had the same trouble: it typed the whole message into the first box and thought that the AI would send it | Above every box stands what to write there, with an example, and "Nothing is sent" where it matters. Three steps on top, and easy ways to begin ("Say thank you", "Say no"). The same kind of AI reader understood it then |
| 03:25, a fresh AI reader with seven pictures of a visit. It got the idea on the first page, and then stuck in eleven places: "Is 52 words a limit for me?", "He won't write it for you, above a button that says Write it for me", "Send it, and under it: We never send anything", and on the last page: "So was it sent or not?" | Clearer words in all of these places. Before you send, everything that you told him stands next to your message. The last page asks first of all: "Did you send it to Femi? Only you can know." |
| 04:02, a second fresh AI reader with the new pages. Five stops instead of eleven. It saw at once that "i was ashamed" wasn't in the message, but: "The lines pull my eye to what's fine, so I have to hunt for what's missing" | What is missing is bold now. "The AI has 52 of 60 words", "Make the AI write it", "Choose an app to send it". Nobody outside has tried the new pages yet |
| 05:15, a third fresh AI reader played a whole visit on our copy of the page, with its own story: an exam that it had failed and lied about. It typed the right thing into every box. But then he said "It's all there.", and the reader: "Not true. I had left out my lie, the main thing" | The stand-in for the AI on that copy says yes to nearly everything, and our code believed it. Now our code has to find every line in the message too. The real AI had said it in 3 of 72 stories, each time rightly |
| While we looked at that, we found a mistake of our own from the same night: everything that wasn't in the message was bold, also a secret or a lie | First one line at most, and now only lines that plain code knows as harmless. [The numbers](#is-this-what-you-want-to-send) |
| The same reader: "My old answer stands in the box, and it calls her 'she'" | What you told him is on the paper for the person only if it talks to them, not about them. Otherwise the paper is empty |
| 06:34, one of our first three people came back to it, saw the button "The last friend's letter" and asked: "What's it for?" | Under "How is Femi?" the button is now "How does the AI know that?". The letter first says what it is for |
| First test with forty stories: three times he asked about a secret or a lie | The question is switched off. Stricter rules, a second AI, and forty other stories |
| 01:41: our own test used up the three free computers, and the page closed for everybody for a minute and a half | If one computer too many is asked for, only that visitor is asked to wait |
| Somebody reloads the page while he reads their message: they stood in front of an empty page | The page waits for him and goes on |
| 09:07, practice with 27 stories: only 13 without a miss. The second AI model took up to 12 s, and he gave up waiting | The quicker model is asked first, and the choice between his questions thinks less. The same kind of story now takes about a second |
| "boss" as the only word: he didn't know who it was for | One word is enough now |
| Conversations 42 and 43: he said no to writing, but nobody had asked him to | An AI's guess is no longer enough. There must be a word for it. The check looks for it since then |
| **Conversation 49: somebody thanks their brother, and he jokes "I've never been to the lake". Then their message says goodbye for ever.** Conversation 40: he joked about a graduation that hurt | He makes no joke out of a story any more, only about himself. The line "I'll be gone in a minute" is gone too. He can still joke before a danger shows, and we can't fully prevent that |
| Conversation 34: the free limit of that minute was used up, so no AI read the last message for danger | Four models can read it now, each with its own limit. If all are used up, our own small AI still reads it |
| A list of "surely light" words let him joke in 10 of 59 serious texts | Dropped. Without an AI he never jokes |
| One piece of text on a Sprite may have only 8 KB. Long answers broke his notes | They travel in pieces of 4 KB |
| One of our own tests failed once in ten runs. Questions that arrived at the very moment when he looked at his notes got lost, and he asked nothing | He waits for them now. A test makes that moment happen every time |
| Every 20 seconds the server looks for computers that nobody uses. In the first second of a visit it could take a new friend for one of them, and give his place away. In 41 conversations it never happened | A place belongs to somebody from the first moment. A test looks for it |
| Somebody came back, he asked "How is Ada?", they typed "good", and the help page opened. The AI took the last friend's letter for a goodbye | No AI reads that letter any more. Nine made-up answers tried, no false alarm |
| Somebody came back and said "he laughed, we meet on Friday". He asked: "What would you say if it was easy?" | He understands now how it went: good, no answer yet, not sent, bad, or something new |
| The next friend got the letter and never read it. The name came from somewhere else | The letter is all he gets now, and he takes the name out of it |
| Conversation 7: both AI models were slow, and he waited six seconds before he said so | If the first model is slow, the second one is asked too, and the first answer counts |

## AI readers

We also gave the first page, a whole visit and this repo to AI readers who knew nothing about it. **They are not people and not users.** With the first version of the page, 2 of 2 could not say why this is not just ChatGPT. Since "He won't write it for you." stands there, 3 of 3 new ones could. Most of the misses above were found by one of them, who played a tired judge. The last one, who tried what he asks now, said about its three visits: yes, a little, no.

## Not tested yet

- Strangers. This is the biggest gap. Three people have tried it, and they all know each other.
- A real iPhone and a real Android phone in a real hand, and the phone's own menu for sending on them.
- The newest conversation with more than a few answers from the real AI. Our tests share its free answers with real visitors, so since 11:55 we test with the plain rules.
- Many visitors at once. Only two fit, and the third is asked to wait.
- If he helps a stranger to send the message.
- Other languages. The rules that choose his way are plain words. Somebody who answers in another language, or in a way that we didn't think of, gets "What's the worst she could say?". That mostly fits, but not always.
- Groq's free plan gives each of the four models 100 answers a day, and a visit needs five to seven. When they are used up, plain rules and our own small AI do it alone. Then he sometimes has to ask for a name that somebody has already said.

## Before this app

On 30 December we built another app on the same idea of a friend with sixty words. The diary of its tests is in [experiments](experiments/README.md). Fly's limits were measured there, and some of Google's.
