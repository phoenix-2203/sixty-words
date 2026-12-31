# Tests

Everything here was run on 31 December 2026, the day this app was built. Times are Lagos time. No outside person has used the app yet, so nothing on this page is about real users.

## Whole conversations

**[38 conversations through the real app](docs/50-conversations.md), word for word, with every miss that we found.** Real server, real computers, real AI, invented stories: bad typing, one-word answers, Nigerian English, "idk", changing the subject, very long text, empty text, anger, grief and danger. **Stories 14 to 25 are still missing, with Pidgin and "write it for me".** The free limits of one day were too small for all fifty.

| | |
| - | - |
| Without a miss | 32 of 38. The program found one miss. We found the other 5 when we read every line |
| Middle time of one step | 0.8 s, measured on the server with one visitor at a time |
| The longest wait | 6.1 s |
| Danger noticed at the step where it shows | 5 of 5. But our fixed phrases alone also catch these five, see below |
| Computers that Fly.io no longer knew afterwards (404) | all 36 that ended with a letter |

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

## The page

Also measured by hand, in browsers without a person.

| What | Result |
| - | - |
| Two visits on the real server in WebKit (Safari's engine), at the size of an iPhone 15, the second one with the next friend | Work. About one second for each step. No errors on the page |
| A visit while the AI's free limit was used up (08:17) | He said "I can't think right now. Write it anyway." Nothing typed was lost |
| Chromium, WebKit 26.6, Firefox 155 | A whole visit and the copying work in all three. Not tried on a real iPhone |
| Screens from 320 × 568 to 2560 × 1300 | Nothing wider than the screen |
| Keyboard only, less motion, a reload while talking and while writing, no network while copying | Work |
| "Watch one first" | 24.2 s. It asks no server, works offline and keeps what you had begun to type |
| Size of the first page | 101 KB in 20 files, measured on the real server |
| All rules, without Fly and without AI (`npm test`) | 121 tests pass |
| 1,300 random visits ([random.js](checks/random.js)): a program presses everything in any order, twice at once too, and types anything. Some computers break, and the AI is often busy | Nothing went wrong. His words and his letter were always sixty together, and no place and no computer was left behind |

The first two and the size are from the real server. The others were run on our own machine, with a stand-in for the AI.

## Danger

He reads for danger with fixed phrases, and with a small AI model.

- With both: the five danger stories in the conversations above, and nothing else yet.
- With the phrases alone (in Europe, or when the AI is down), on texts that nobody had seen while the phrases were written: **only 5 of 40 noticed**, and 0 of 20 false alarms. That is weak. So the link "In danger? Real people can help" is on every page. We don't publish these texts.

## What went wrong today, and what we did

| What we saw | What we did |
| - | - |
| 09:07, practice with 27 stories: only 13 without a miss. The second AI model took up to 12 s, and he gave up waiting | The quicker model is asked first, and the choice between his questions thinks less. The same kind of story now takes about a second |
| "boss" as the only word: he didn't know who it was for | One word is enough now |
| Conversations 42 and 43: he said no to writing, but nobody had asked him to | An AI's guess is no longer enough. There must be a word for it. The check looks for it since then |
| **Conversation 49: somebody thanks their brother, and he jokes "I've never been to the lake". Then their message says goodbye for ever.** Conversation 40: he joked about a graduation that hurt | He makes no joke out of a story any more, only about himself. The line "I'll be gone in a minute" is gone too. He can still joke before a danger shows, and we can't fully prevent that |
| Conversation 34: the free limit of that minute was used up, so no AI read the last message for danger | Not solved. Then only the phrases read it, and the link stands there |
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
- A real iPhone and a real Android phone in a real hand.
- Many visitors at once. Only two fit, and the third is asked to wait.
- If he helps anybody to send the message.

## Before this app

On 30 December we built another app on the same idea of a friend with sixty words. The diary of its tests is in [experiments](experiments/README.md). Fly's limits were measured there, and some of Google's.
