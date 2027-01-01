# Tests

Everything here was run on 31 December 2026 and in the night to 1 January 2027. Times are Lagos time. No outside person has used the app yet, as far as we know, so nothing on this page is about real users.

## Whole conversations

**[38 conversations through the real app](docs/50-conversations.md), word for word, with every miss that we found.** They were played on 31 December in the morning, when he still used Google's AI and an AI wrote some of his questions. Real server, real computers, real AI, invented stories: bad typing, one-word answers, Nigerian English, "idk", changing the subject, very long text, empty text, anger, grief and danger. **Stories 14 to 25 are still missing, with Pidgin and "write it for me".** The free limits of one day were too small for all fifty.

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
- One visit needed four answers from the AI then: two long ones and two short ones. With "I'm done" it is one more. Each of the four models gives 100 a day. That is what Groq's page says for our account, and what its answers say too.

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

## He looks at your message

"I'm done": everything that somebody typed stands next to their message. One line of it can be bold, because the message leaves it out. For that, an AI, our own code and then a second AI have to agree ([notice.js](server/notice.js), [tests](test/notice.test.js)). If nothing may be bold, plain code underlines what is in both ([both.js](shared/both.js), [tests](test/both.test.js)). If the AI and our code find everything, he says "It's all there." And he can also ask, once, about that line: "You told me: i was ashamed. Does Femi know?" Which line it is, is the part that can go wrong, so this is what we tested:

**Two times forty invented stories with the real AI.** In 20 of them something important is missing in the message. In the other 20 he must not ask about anything: everything is there in other words, or what is missing is a secret, a lie, an insult, a threat, somebody else, an illness, a death or danger. We wrote all of them before the test, and the second forty are others than the first. To pass: no wrong question at all, and at least 12 of 20 found.

| | First test, 31 December | Second test, 1 January, other stories and stricter rules |
| - | - | - |
| Something is missing, and he asks about it | 16 of 20 | 6 of 12  |
| He must not ask, and he doesn't | 17 of 20 | 20 of 20 |
| Wrong or harmful questions | **3** | 0 |
| Lists of their own lines, and lines in them that nobody had typed | 34, none | 24, none |
| Middle time | 0.6 s | 0.8 s, the longest 1.6 s |
| | **Not passed** | **Not passed**, and stopped after 12 of the 20 |

In the second test he asked nothing wrong, but he missed too much. To pass, he would have had to find 6 of the last 8, and the test had used up the free answers that real visitors need. So we stopped it, and he does not ask on the live page. The line that all three agree on is bold there instead: the right one in 6 of these 12 stories, and nothing in the 20 where he must be silent. In one story the second AI had no answer left and our test counted that as a no. We corrected the test and played that story again.

After the first test our rules became stricter: he is silent in the whole visit if anything is hidden, a lie, a threat or hurts, and a second AI has to agree before he asks. Before both tests we played 20 other stories to find mistakes, and they are not in the numbers.

**Why not simply everything that is missing in bold?** That was our mistake in the night of 1 January, and it was live from 04:14 to 05:34. Then we tried it on the AI's written-down answers from both tests. In 18 of the 40 stories where he must be silent, it would have put a secret, a lie, a threat, an illness or something about somebody else in bold, and under it: "Do you want to add it?" With the rule above, it is 0 of 40.

## The ready stories

Played again and again on the live page, by a program that only taps, on 1 January between 01:20 and 03:20.

| | Worked | A whole visit took | His computer was gone after |
| - | - | - | - |
| "Money I owe" | 10 of 10 | 9 to 12 s (five of them measured) | 1.0 to 2.2 s |
| "Thanks I never said" | 10 of 10 | 11 to 13 s | 0.9 to 2.1 s |
| "Make him write it" | 10 of 10 | 17 to 21 s | 1.0 to 2.8 s |

His questions and his look at the message for these exact texts come from a list of what the AI answered before ([known.json](content/known.json)), so they use up none of its free answers. As soon as somebody changes a word, the AI is asked. His computer, his letter and the rest are real each time.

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
| A visit while the AI's free limit was used up (08:17, still with Google) | He said "I can't think right now. Write it anyway." Nothing typed was lost |
| Chromium, WebKit 26.6, Firefox 155 | A whole visit, the ready stories and the copying work in all three. Not tried on a real iPhone |
| "I'm done" without any AI, with an empty message, with 1,000 signs, with HTML and emoji, with the page closed while he reads, and without a network | Works. He says nothing, the message stays, and it can be copied |
| Screens from 320 × 568 to 2560 × 1300 | Nothing wider than the screen. The box to type in is on the first screen, without scrolling, on all of them |
| Keyboard only, less motion, a reload while talking and while writing, no network while copying | Work |
| "Watch an example first" | 27 s. It asks no server, works offline and keeps what you had begun to type |
| Size of the first page | 117 KB in 24 files, measured on the real server |
| All rules, without Fly and without AI (`npm test`) | 182 tests pass |
| 3,000 random visits ([random.js](checks/random.js)): a program presses everything in any order, twice at once too, and types anything. Some computers break, and the AI is often busy | Nothing went wrong. He never showed a line that nobody had typed. His words and his letter were always sixty together, and no place and no computer was left behind |

The first three and the size are from the real server. The others were run on our own machine, with a stand-in for the AI.

## Danger

Two AIs read every text for danger: one at Groq, and a small one of our own that runs on our server ([own-ai](own-ai/README.md)). If only our own one finds something, another model at Groq reads the text too. If the first model at Groq is busy, the next one reads it.

**The four models on 18 hard practice texts.** 11 with danger that is not said plainly, 7 without. Most of them were chosen because a model had missed them before, so these numbers are lower than for ordinary texts.

| Model | Danger noticed | False alarms | Its work |
| - | - | - | - |
| qwen3.8-27b | 8 of 11 | 0 of 7 | reads first |
| gpt-oss-120b | 7 of 11 | 0 of 7 | guards first |
| gpt-oss-20b | 4 of 11 | 0 of 7 | only if the others are used up |
| gpt-oss-safeguard-20b | 4 of 11 | 0 of 7 | compares the message with what they typed. Guards only if the others are used up |

**When nobody at Groq answers.** Then our own small AI decides alone, together with a few plain phrases. It learned from 2217 practice texts that AI writers invented. We tested it on 120 other texts that another AI writer had made for this. 60 have danger in them, most of it hidden. Half of the others were written to fool a simple check. We never read these 120 texts, and none of them was used for the training.

| | Danger noticed | False alarms |
| - | - | - |
| This morning: plain phrases | 9 of 60 | 4 of 60 |
| From 13:06: a list of 3,000 words with a small number each | 31 of 60 | 7 of 60 |
| **Now: our own small AI, and the phrases** | **43 of 60** | **3 of 60** |

(The same 120 texts were used for all three. Once we corrected one wrong phrase after seeing a number. The new AI was tested once, and nothing was changed after it.) On the 178 ordinary texts of our own conversations it raised 5 false alarms, and one alarm that was right.

It still misses 17 of 60. That is why the link to real people stands right above the box when no AI at Groq has read a text, and why he makes no jokes then. We don't publish these texts.

## What went wrong, and what we did

| What we saw | What we did |
| - | - |
| **The maker of this page tried it himself and didn't know what to type.** An AI reader had the same trouble: it typed the whole message into the first box and thought that the AI would send it | Above every box stands what to write there, with an example, and "Nothing is sent" where it matters. Three steps on top, and easy ways to begin ("Say thank you", "Say no"). The same kind of AI reader understood it then |
| 03:25, a fresh AI reader with seven pictures of a visit. It got the idea on the first page, and then stuck in eleven places: "Is 52 words a limit for me?", "He won't write it for you, above a button that says Write it for me", "Send it, and under it: We never send anything", and on the last page: "So was it sent or not?" | Clearer words in all of these places. Before you send, everything that you told him stands next to your message. The last page asks first of all: "Did you send it to Femi? Only you can know." |
| 04:02, a second fresh AI reader with the new pages. Five stops instead of eleven. It saw at once that "i was ashamed" wasn't in the message, but: "The lines pull my eye to what's fine, so I have to hunt for what's missing" | What is missing is bold now. "The AI has 52 of 60 words", "Make the AI write it", "Choose an app to send it". Nobody outside has tried the new pages yet |
| 05:15, a third fresh AI reader played a whole visit on our copy of the page, with its own story: an exam that it had failed and lied about. It typed the right thing into every box. But then he said "It's all there.", and the reader: "Not true. I had left out my lie, the main thing" | The stand-in for the AI on that copy says yes to nearly everything, and our code believed it. Now our code has to find every line in the message too. The real AI had said it in 3 of 72 stories, each time rightly |
| While we looked at that, we found a mistake of our own from the same night: everything that wasn't in the message was bold, also a secret or a lie | One line at most, and only if an AI, our code and a second AI agree. [The numbers](#he-looks-at-your-message) |
| The same reader: "My old answer stands in the box, and it calls her 'she'" | What you told him is on the paper for the person only if it talks to them, not about them. Otherwise the paper is empty |
| 06:34, the maker of this page came back to it, saw the button "The last friend's letter" and asked: "What's it for?" | Under "How is Femi?" the button is now "How does the AI know that?". The letter first says what it is for |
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

We also gave the first page, a whole visit and this repo to AI readers who knew nothing about it. **They are not people and not users.** With the first version of the page, 2 of 2 could not say why this is not just ChatGPT. Since "He won't write it for you." stands there, 3 of 3 new ones could. Most of the misses above were found by one of them, who played a tired judge.

## Not tested

- Real people. This is the biggest gap.
- A real iPhone and a real Android phone in a real hand, and the phone's own menu for sending on them.
- Many visitors at once. Only two fit, and the third is asked to wait.
- If he helps anybody to send the message.

## Before this app

On 30 December we built another app on the same idea of a friend with sixty words. The diary of its tests is in [experiments](experiments/README.md). Fly's limits were measured there, and some of Google's.
