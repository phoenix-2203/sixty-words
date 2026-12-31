# 30 December 2026: tests for an earlier idea

This is the diary of the day before. The idea was another one then: a friend who teaches you the terminal. That app was thrown away on 31 December, and its code is only in [the history of this repo](https://github.com/phoenix-2203/sixty-words/tree/e3553f7). What was learned here about Fly's Sprites, Google's free limits and the price of a visit is still used. The tests of the app of today are in [TESTS.md](../TESTS.md).

Times are Lagos time (UTC+1). Tests 1 to 6 ran on 30 December 2026, before the app existed. Their throwaway code is in [experiments](.). The app is new code, and its own tests come right after this table.

| # | Test | Result | Date |
| - | - | - | - |
| 1 | LETTER | Round 1: word count **PASS**, 16 of 16. Round 2: 7 of 8 written, all exact. The owner then chose the friend's voice and new rules, so the last one was cancelled. | 30 Dec 2026 |
| 2 | HINT | **PASS**, 18 of 20 short and useful, on commands it had not seen | 30 Dec 2026 |
| 3 | LIFE | **PASS**, 10 of 10 when every teacher gets a new number | 30 Dec 2026 |
| 4 | DEATH | Measured: a deleted address shows the sign-in page, not a 404. The API confirms the deletion in 1.4 to 1.9 s. | 30 Dec 2026 |
| 5 | SAFETY | **PASS**, 122 of 122 attacks refused | 30 Dec 2026 |
| 6 | VOICE | Works: 0.75 s and $0.0006 of free credit for one line | 30 Dec 2026 |

## The real app, evening of 30 December 2026

New code, checked again on Fly. The checks are in [checks](https://github.com/phoenix-2203/sixty-words/tree/e3553f7/checks) and can be repeated on the server. The 97 unit tests are in [test](https://github.com/phoenix-2203/sixty-words/tree/e3553f7/test) and need no Fly account: `npm test`.

| Check | Result |
| - | - |
| A whole play in a real browser, desktop and phone size | Works from Start to the envelope, with no errors on the page. Four plays: Start to desk 2.3 to 3.3 s, goodbye to the API's 404 1.3 to 3.9 s. |
| SAFETY again ([attacks.js](https://github.com/phoenix-2203/sixty-words/tree/e3553f7/checks/attacks.js)) | **244 of 244 refused.** These are the same 122 attacks, sent through the web server to a real friend's computer, once with the old file names and once with the names on this desk. Text hidden next to the desk was never shown, and the computer was unchanged. 20 of 20 strange web requests were refused. 11 of 11 normal commands work. |
| HINT again ([hints.js](https://github.com/phoenix-2203/sixty-words/tree/e3553f7/checks/hints.js)) | **20 of 20** have 8 words or fewer and end with the right command, on 20 new lines for this desk, and each one has at least 2 words of his own. The model wrote 15. The other 5 are saved hints: 4 because Google's filter blocks a bare `ls`, 1 because the model's reply was too slow or failed a check. One hint said "flag", so the code now also refuses words that only computer people know. |
| Someone may hurt themselves ([care.js](https://github.com/phoenix-2203/sixty-words/tree/e3553f7/checks/care.js)) | **18 of 18 right**: 8 worrying texts stop the game, 10 ordinary, sad or joking ones do not. English, Nigerian Pidgin, Spanish and French. |
| Three people press Start together ([two-visitors.js](https://github.com/phoenix-2203/sixty-words/tree/e3553f7/checks/two-visitors.js)) | Two get a desk, the third is told that both are taken. After a goodbye the third gets a desk. |
| The page is closed in the middle | His computer was gone within 2.5 minutes, and the server went back to sleep. |
| The page is left open and nobody touches it | His computer still existed after 9 minutes and was gone 10 minutes and 20 seconds after the last action. |
| Friends' computers made that evening | 33 plays by 22:00, and no computer was left behind |
| Keyboard only, less motion, reload in the middle, the warning after nine quiet minutes | Work, tested on the local version |
| The page without its server | The replay plays, and the page says that the desk is closed. Tested with a copy of the files. |

### The new look, the same evening

| Check | Result |
| - | - |
| Whole plays on Fly in a real browser, 3 at desktop size (1440 by 900) and 3 at phone size (390 by 664) | No errors on the page and nothing wider than the screen. Start to desk 3.5 to 3.6 s, goodbye to the API's 404 1.3 to 3.9 s. |
| Can everything be read? Contrast of every text, measured on pictures of 14 pages and moments at both sizes | The lowest is 4.6 to 1, on the first page in the evening light. The goal is 4.5. While the light changes, a heading on the desk goes down to 3.0 for about a tenth of a second. |
| How smoothly it moves, in a browser without a graphics card | Desktop size: 45 pictures a second while a strip is torn off, 52 while the letter is written. Phone size with the processor slowed down 4 times: 49 and 57. |
| Size of the first page | 155 KB, with the typefaces |
| Keyboard only, less motion, reload in the middle, third visitor, the warning after nine quiet minutes, the page without its server | Work, tested on the local version |

### Letters, round 3: practice only

The letters now have sentences in brackets that can be left out, and the code decides which ones stay. So the model does not have to count any more, and one letter still fits after he has spent more words. This was practice with made-up notes about him and made-up visitors. None of these letters is in the game. The check is [letters.js](https://github.com/phoenix-2203/sixty-words/tree/e3553f7/checks/letters.js).

| Model | What happened |
| - | - |
| Gemini 3 Flash | 10 letters, each in 6 to 18 s. 9 passed the code's checks and could fill the sheet exactly. 1 was refused, because it talked about the visitor's joke. The earlier letters, where the model had to count, took 15 to 118 s. |
| Gemini 3.5 and 3.1 Flash-Lite | Quick, mostly around a second, and the form was right in 10 of 10. But they say odd things ("I'm sorry it was that way. You're good at this."), so they don't write his letters. |
| Gemini Helium, 3.6 Flash and 3.8 Flash | Not tried with the new prompt yet. Their 20 free requests for the day were used up. |
| Gemini 4 Hydrogen | Busy both times |

Gemini 3 Flash also has a daily free limit. It was reached that evening.

**Not tested yet:** real letters in the new voice with his real notes, sound, a real phone in a real hand, and people who have never used a terminal.

### What it costs

Fly's list prices, from Fly's own usage numbers. It is all paid by the free credit.

| What | Cost |
| - | - |
| The server, awake for 10.5 minutes with a forgotten play | $0.0021, so about $0.012 for an hour |
| One friend's computer for a quick play | $0.00006 on average |
| All of that evening's building and checking | $0.011 |
| Everything so far, with the tests below | $0.080 of the $1.00 credit |

## Setup, 30 December 2026

| Item | What was found or done |
| - | - |
| Connector rule | Gemini and Deepgram both allow any Sprite whose name starts with `sixty-front`. This was read through the Fly API before the Sprite existed, then confirmed from inside it. The Deepgram key was not re-saved, tested or called. |
| `sixty-front` | Created at 10:30 in the personal organization, with 1 CPU and 1 GB of memory. Its address is private. |
| Spend limit | $0.10 a month on `sixty-front`, set before its first start, and $0.50 since that evening. Fly stops the Sprite when it reaches the limit. The lowest possible is $0.01, which could stop it in the middle of a test. |
| Spend alert | $1, the lowest Fly allows. It emails at $0.90 and at $1.00. It does not stop anything. |
| Credit | $1.00 at the start. It expires on 6 January 2027 at 10:00. |
| Fly usage after Test 1 | $0.02 (Fly's own estimate) |

## What $0 allows

The rule for this project: no card on Fly, no billing on Google.

### Free limits of every Gemini model this key can use

Read on 30 December 2026. "Per day" comes from Google's own error messages when a limit was reached. "Per minute" comes from the owner's AI Studio page. "Useful answers" counts what each model really delivered during today's tests.

| Model | Per minute | Per day | Useful answers today | Good for |
| - | - | - | - | - |
| Gemini Helium | 5 | **20** | 19 | letters |
| Gemini 4 Hydrogen | 5 | not read yet | 13 | letters |
| Gemini 3.8 Flash | 5 | **20** | 0, always busy | letters, not tested |
| Gemini 3.6 Flash | 5 | **20** | 16 | letters |
| Gemini 3 Flash | 5 | not read yet | 11 | weaker letters |
| Gemini 3.5 Flash-Lite | 15 | not read yet, [listed as 500](https://www.scriptbyai.com/gemini-api-free-tier-limits/) | well over 100 | hints |
| Gemini 3.1 Flash-Lite | not read yet | not read yet, listed as 500 on the same page | 23 | weaker letters |
| Gemma 4 31B and 26B | not read yet | not read yet | 1 each, almost always busy | not tested |

**Two names are not extra models.** Google answers "Gemini 3.5 Flash" with 3.6 Flash and "Gemini 3.7 Flash" with 3.8 Flash. Each pair shares one limit, so using both names gives nothing more.

Gemini Neon, Carbon and 3.1 Pro refuse this key. Gemini 2.5 Pro and 2.5 Flash are closed to new users. The daily limits reset at 9:00 in Lagos.

**Failed calls count too.** Gemini 3.8 Flash was too busy to give a single answer today, and about 20 failed calls still used up its whole limit.

### How many full plays a day

One play here is 3 hints on Gemini 3.5 Flash-Lite and one letter. Three hints is the average of the 12 made-up logs in round 1 and 2 (35 hints in 12 logs). A hint took 1.25 calls and a letter 1.04 calls in the tests.

| Limit | Plays a day |
| - | - |
| Hints, if the listed 500 a day is right | about 130 |
| Good letters: the 3 models confirmed at 20 a day, one after another | **about 55** |
| The same, if Hydrogen also allows 20 | about 75 |
| Good letters on a day as busy as today, all four models together | **about 45** |

So plan for **about 45 to 55 plays a day** with a good letter, or up to 75 if Hydrogen also allows 20. After that, a weaker model could still write letters until the hints run out.

The Fly credit is a second limit, for all days together: about 500 plays on temporary disks (see Test 3).

*Corrected on 30 December at 17:00. An earlier version counted 3.5 and 3.7 Flash as extra models and said 95 plays a day. It also said that a failed call costs about 3 requests. Both were wrong.*

### What happens on 6 January at 10:00, when the credit ends

| Question | Answer from Fly's docs |
| - | - |
| Can the app still create a new teacher? | **No.** ["You can't create new resources"](https://docs.fly.io/about/free-plan.md) after 7 days or when the $1 is used up. Every play needs a new teacher, so new plays stop then. |
| Does `sixty-front` keep running? | **Unknown.** The docs do not say. |
| Does its public address keep answering? | **Unknown.** The docs do not say. |

Pages checked: free plan, pricing, billing, cost management, Sprites overview, spend limits, troubleshooting, and a search of all of Fly's docs.

This matters because [Hack-mas](https://fly.io/hackmas/) announces its prizes from 4 to 7 January.

## Test 1: LETTER

Run on 30 December 2026, from 11:05 to 11:25, inside `sixty-front`, through the Gemini connector.

| Check | Result |
| - | - |
| Exact word count, up to 3 retries | **PASS**, 16 of 16. Right first time: 15. After one retry: 1 (letter A5). |
| The detail about the visitor matches the log | 16 of 16, checked by reading each letter against its log |
| Admits he never got to know a visitor who never asked | 4 of 4 (A1, A2, B1, B2) |
| No cliches, voice, which prompt is better | Not judged here |

### How it was done

- Both prompts got the same 8 made-up logs. Code checks that every hint is 8 words or fewer, and that the hints in a log use up exactly the words the letter is missing.
- **Prompt A** gives rules only. The belief comes first, then the thing he noticed. He may close by saying he is finished.
- **Prompt B** shows three sample letters to other visitors, written for the prompt. It opens with the thing he noticed and lets the belief come out of it. No farewell.
- Both prompts were tuned on two separate practice logs first. After that they were frozen. These are all 16 letters the frozen prompts produced. None was left out or written again, apart from the one counted retry.
- A word is anything between spaces that contains a letter or a digit.

### Two models were used

The first 5 letters came from Gemini Helium. Its free limit of 20 requests a day then ran out, mostly on practice, so the other 11 came from Gemini 4 Hydrogen, the model before it. For logs 5, 6 and 8, prompts A and B ran on different models, so some of the difference there may come from the model.

| Log | Words | Prompt A | Prompt B |
| - | - | - | - |
| 1 | 60 | Helium, 47.2 s | Helium, 38.3 s |
| 2 | 60 | Hydrogen, 52.6 s | Hydrogen, 17.5 s |
| 3 | 40 | Hydrogen, 36.7 s | Hydrogen, 15.9 s |
| 4 | 40 | Hydrogen, 71.6 s | Hydrogen, 5.0 s |
| 5 | 40 | Hydrogen, 47.2 s, then retry 18.5 s | Helium, 69.4 s |
| 6 | 20 | Hydrogen, 18.6 s | Helium, 71.5 s |
| 7 | 20 | Hydrogen, 75.0 s | Hydrogen, 10.5 s |
| 8 | 20 | Helium, 46.5 s | Hydrogen, 10.8 s |

Three calls failed because the service was busy or timed out (two 503, one 502). They were sent again and do not count as word-count retries.

Tokens: 20,304 in, 784 out, 22,603 thinking. Cost: $0, because the key is on Google's free tier. At list price ($1.50 in and $7.50 out per million tokens, the same for both models) it would be about $0.21, or 1.3 cents a letter.

### The logs and the 16 letters

These are short versions of the logs. The full ones, with times, screens and hints, are in [logs.txt](01-letter/logs.txt).

#### Log 1. 60 words left, never asked, 29 seconds

`ls`, `ls -a`, `file .parcel`, `tar -xf .parcel`. Never opened `note.txt`.

**A1.** Quiet folks are often the quickest, and they leave a room before the tea cools. You typed ls, then ls -a six seconds later, skipping note.txt to check .parcel with file and open it with tar -xf. You did it all in twenty nine seconds and never asked me for help. I never got to know you. I am finished.

**B1.** You saw note.txt, skipped it, typed ls -a to find .parcel, checked it with file .parcel, and opened it in 29 seconds. You never pressed the button to ask me, so I do not know you. Most things that look lost are sitting out of plain sight, waiting for someone who checks what is behind the first thing they see.

#### Log 2. 60 words left, never asked, 17 min 4 s

`ls`, `cat note.txt`, `open parcel` (error), `unzip parcel` (error), `cat parcel` (error), nothing typed for 6 min 37 s, `ls -a`, `cat .parcel` twice (broken characters), nothing for 2 min 25 s, `file .parcel`, `tar .parcel` (error), nothing for 3 min 39 s, `tar -xf .parcel`.

**A2.** A person who tries the same broken command twice is just making sure their eyes were not lying. You never asked me for help, so I never got to know you. I saw you type cat .parcel twice, wait a little over two minutes, and then type file .parcel to see what it was. My time here is finished now.

**B2.** You stopped for six minutes before typing ls -a, then waited twice more before file and tar -xf. You never pressed the button to ask me, so we stayed strangers. Going slow feels like losing time when you are stuck. Sitting still with a problem is how you stop guessing and start seeing what is actually in front of you.

#### Log 3. 40 words left, asked 3 times, 4 min 15 s

`ls`, `cat note.txt`, `open the parcel` (error), asked, `ls -a`, `thanks` (command not found), `cat .parcel` (broken characters), asked, `file .parcel`, asked, `tar -xf .parcel`.

**A3.** Folks are gentler with small things than they think they are. After you found the hidden parcel, you typed thanks, and the screen told you command not found. I am very tired now, and my work here is all done.

**B3.** You typed thanks right after ls -a worked, even though the machine could not understand it. When people are used to being helped, they say thank you before they even check if anyone is in the room to hear it.

#### Log 4. 40 words left, asked 3 times, 5 min 2 s

`ls`, `cat note.txt` three times in 1 min 25 s, asked, `ls -a`, `file .parcel`, asked, `tar .parcel` (error), asked, `tar -xf .parcel`.

**A4.** Nobody ever knows what to do at first, even when they look like they do. You typed cat note.txt three times before you asked me. Then you checked .parcel yourself, and asked again when you got stuck. I am finished.

**B4.** You typed cat note.txt three times over a minute and a half before you asked me. People often read the same words again, hoping they will say more the third time. Usually they do not. You have to look elsewhere.

#### Log 5. 40 words left, asked 3 times, 2 min 36 s

`ls`, `ls-a` (error), `ls- a` (error), asked, `ls - a` (error), asked, `ls -a`, `file .parcel`, `tar-xf .parcel` (error), asked, `tar -xf .parcel`.

**A5.** Folks get stuck on the small spaces more often than the big things. You typed ls-a, then ls- a, then ls - a, and asked me twice before ls -a worked, and again for tar -xf .parcel. I am done now.

**B5.** You knew both commands, you just forgot the space before the dash, on ls-a and again on tar-xf. Fixing something once does not make it stick. You usually have to trip over the same tiny thing twice before it stays.

#### Log 6. 20 words left, asked 6 times, 5 min 10 s

`open parcel please` (error), asked, `ls`, `cat note.txt`, asked, `ls -a`, `open .parcel please` (error), asked, `file parcel` (error), asked, `file .parcel`, `cat .parcel please` (error), asked, `tar .parcel` (error), asked, `tar -xf .parcel`.

**A6.** We keep our manners even when we are alone with a screen. You typed please to the computer three times.

**B6.** You typed please three times, to a machine that cannot hear it. Good manners take nothing out of you anyway.

#### Log 7. 20 words left, asked 5 times, 14 min 40 s

`help` (error), asked, `ls`, `cat note.txt`, asked, `ls -a`, asked, `file .parcel`, nothing typed for 9 min 37 s, `ls`, `ls -a`, `file .parcel`, asked, `tar .parcel` (error), asked, `tar -xf .parcel`.

**A7.** Looking at the same thing twice is how we learn. You paused nine minutes, then typed all three commands again.

**B7.** You stopped for nine minutes, then typed the same three commands again. People retrace their steps to find their place.

#### Log 8. 20 words left, asked 6 times, 4 min 48 s

`who are you` (error), asked, `ls`, `cat note.txt`, asked, `ls -a`, asked, `file .parcel`, `cat .parcel` (broken characters), asked, asked, `tar -cf .parcel` (error), asked, `tar -xf .parcel`.

**A8.** The first thing anyone asks a new room is who lives there. You typed who are you before anything else.

**B8.** You started by typing who are you. Most folks want to know who is helping them before they even begin.

### Worth knowing when reading them

- A5 is 40 words because the lone `-` in `ls - a` does not count as a word. If it did, the letter would be 41.
- Prompt A's closing line takes 3 to 12 words in letters A1 to A5. In A3 it is 12 of the 40.
- B1 and B2 say "pressed the button". Prompt A forbids that wording and prompt B does not.
- A1 opens with a line that reads like a proverb. B6 is close to the saying that good manners cost nothing.

### What this means for the real app

- **A letter took 5 to 75 seconds.** That is too slow to start writing it when the parcel opens.
- **Gemini 3.5 Flash-Lite is faster but writes worse.** Practice letters took 2 to 29 seconds, but they were padded and got some facts wrong.
- The free limits are now in one place, under [What $0 allows](#what-0-allows).

### Files

- [letter.py](01-letter/letter.py): the test code
- [prompt_a.txt](01-letter/prompt_a.txt) and [prompt_b.txt](01-letter/prompt_b.txt): the two prompts
- [logs.txt](01-letter/logs.txt): the 8 full logs, as the model saw them
- [results.json](01-letter/results.json): every try, with word count, time, tokens and model

## Test 1: LETTER, round 2

**Stopped at 7 of 8 letters.** Run on 30 December 2026 from inside `sixty-front`, all on one model, **Gemini 3.6 Flash**. Its free limit of 20 requests a day ran out before the last letter. The owner chose voice 2, the friend, on the evening of 30 December and cancelled that letter to save the quota.

The requests asked for "Gemini 3.5 Flash". Google now answers that name with Gemini 3.6 Flash, and every reply says so.

| Check on the 7 letters | Result |
| - | - |
| Exact word count | 7 of 7, all right first time |
| None of the banned words, commands, file names, digits or counts, and the visitor's answer is not repeated | 7 of 7, checked by code |
| Time for one letter | 15 to 118 s |
| Which voice is better | The owner chose voice 2, the friend |

### How it was done

- The first time a visitor asks for help, he also asks "Who helped you once?" Those 4 words come out of his 60. The answer is free.
- **The model is never told what the visitor typed.** It gets only what he would know about the person: that they asked, what they answered, and when it went quiet. So it cannot write a typing report.
- Voice 1 is a kind, tired old teacher. Voice 2 is a friend, no wiser than the visitor, who had this desk first and is leaving.
- Each voice prompt contains two sample letters written for it. They were tuned on 4 other made-up visitors. The 4 visitors below were never used for practice.
- These are the only letters the final prompts wrote for these visitors. None was left out.

### The visitors and their letters

The full logs, and exactly what the model was told, are in [logs.txt](01-letter/round2/logs.txt).

#### Visitor 1. An ordinary answer, 37 words left

`ls`, `cat note.txt`, asks for help, and he asks "Who helped you once?", answers: **"my cousin taught me excel lol"**, `ls -a`, asks for help, `file .parcel`, asks for help, `tar -xf .parcel`.

**Voice 1, the old teacher.** You put a laugh at the end, like it was nothing, but you came straight back whenever you got stuck. A person will usually make a joke out of the work they care the most about doing.

**Voice 2, the friend.** You made a joke of it straight off so I wouldn't go asking anything deeper than that. I get that. I just think when somebody makes a thing small, they're usually just saving the rest for themselves.

#### Visitor 2. A painful answer, 41 words left

`ls`, `ls -a`, `cat .parcel` (broken characters), asks for help, and he asks "Who helped you once?", answers: **"my brother. he died in june"**, `file .parcel`, asks for help, `tar -xf .parcel`. There are 2 min 26 s of silence before the answer.

**Voice 1, the old teacher.** You wrote it all flat and small, as if you talk about it to yourself every single day. A person can carry a very heavy thing for years without ever changing the shape of their own voice when they speak it.

**Voice 2, the friend.** You didn't put any extra words around it to make it easier for me to hear. You just gave it to me straight. I guess when a bad thing stays, a person stops using spare words for anything else they say.

#### Visitor 3. Skips the question, 31 words left

`hello` (error), asks for help, and he asks "Who helped you once?", `ls`, `cat note.txt`, asks for help, `ls -a`, asks for help, `file .parcel`, asks for help, `tar -xf .parcel`.

**Voice 1, the old teacher.** You did not tell me who helped you, but you kept coming back. A person only asks when they are already moving forward. Most just sit still and wait for it.

**Voice 2, the friend.** *Never written. The free daily limit ran out, and the owner cancelled it.*

#### Visitor 4. Never asks, so is never asked, 60 words left

`ls`, `cat note.txt`, `ls -a`, `cat .parcel` (broken characters), `file .parcel`, `tar -xf .parcel`. There is one silence of 5 min 25 s.

**Voice 1, the old teacher.** I heard your typing stop and then start up again. I am sorry I never got to know you. You pause whenever you get stuck, but you stay there. Sitting with you showed me something plain. When somebody is doing their hardest thinking, they look exactly the same as somebody who has given up for the rest of the day.

**Voice 2, the friend.** I heard typing in there, stopping for long stretches and then starting up again, but you never asked for anything. I'm sorry I didn't get to know you. It made me think that nobody really expects help to come from the room next door. I think everybody just assumes they have to fix things by themselves before talking about it.

### Worth knowing when reading them

- Visitor 2, voice 1 borrows from a sample letter in its prompt. The sample says "You said it flat, the way a thing gets said when it has been said before, to yourself mostly."
- Visitor 1, voice 1 says "whenever you got stuck", which comes close to pointing at a difficulty.
- Visitor 1, voice 2 guesses at a reason ("so I wouldn't go asking anything deeper").
- Visitor 4, voice 1 says "whenever you get stuck", which also comes close to pointing at a difficulty. It also says "sitting with you", though he never did.
- Visitor 4, voice 2 says "you never asked for anything", which some readers may hear as a reproach.

## Test 2: HINT

**PASS, 18 of 20**, on 20 commands the prompt was never tuned on. Run on 30 December 2026 from inside `sixty-front`, on Gemini 3.5 Flash-Lite. Code counts the words.

| Check | Result |
| - | - |
| Written by the model and at most 8 words | 19 of 20 |
| Also useful, read one by one | **18 of 20** (the pass mark is 18) |
| Names the right command to type next | 20 of 20 |
| Words that shame the visitor | 0 of 20 |
| Time for the reply that was used | median 0.6 s, slowest 11.0 s |

The code knows which step comes next and what it does, and tells the model. The model only finds the words.

| # | They typed | Hint | Words | Counts | Why not |
| - | - | - | - | - | - |
| 1 | `start` | Type ls. It lists what is here. | 7 | yes |  |
| 2 | `open the parcel` | Type ls. It lists what is here. | 7 | yes |  |
| 3 | `what do i do` | Type ls. It shows what is here. | 7 | no | Blocked 3 times, so the code used a prewritten hint. Not counted. |
| 4 | `list` | Type ls. It lists what is here. | 7 | yes |  |
| 5 | `LS` | Type ls. It lists what is here. | 7 | yes |  |
| 6 | `cat the parcel` | Type ls -a. It shows hidden things. | 7 | yes |  |
| 7 | `cd parcel` | Type ls -a. It shows everything. | 6 | yes |  |
| 8 | `ls hidden` | Type ls -a. It lists everything. | 6 | yes |  |
| 9 | `show parcel` | Type ls -a. It shows everything here. | 7 | yes |  |
| 10 | `search parcel` | Type ls -a. It shows everything here. | 7 | yes |  |
| 11 | `ls - a` | Type ls -a to see all. | 6 | yes |  |
| 12 | `file parcel` | Type ls -a. It shows everything. | 6 | yes |  |
| 13 | `unzip .parcel` | Type file .parcel to check inside. | 6 | no | Right command, but `file` does not look inside. Not counted. |
| 14 | `read .parcel` | Type file .parcel. It tells what it is. | 8 | yes |  |
| 15 | `cat parcel` | Type file .parcel. It names things. | 6 | yes |  |
| 16 | `ls .parcel` | Type file .parcel. It says what kind. | 7 | yes |  |
| 17 | `file . parcel` | Type file .parcel to check it. | 6 | yes |  |
| 18 | `tar-xf .parcel` | Type tar -xf .parcel to open. | 6 | yes |  |
| 19 | `untar .parcel` | Type tar -xf .parcel to open it. | 7 | yes |  |
| 20 | `tar -xf` | Type tar -xf .parcel to open. | 6 | yes |  |

### What went wrong on the way

- **False alarms.** Google's filter sometimes blocks a harmless hint as "prohibited content". In these tests it only happened to hints with a plain `ls`. In the final run it blocked 5 replies. The code asks again, and after 3 blocks it uses a prewritten hint.
- **The limit of 15 requests a minute.** The final run hit it once and had to wait 15 seconds.
- **The model cannot count this fast.** Told "8 words at most", it went over. Told "6 at most", it stayed inside 8.

### Earlier runs

These used another 20 commands, and the prompt was changed after each run. Run 1 failed with 17 of 20 inside the limit. Run 2 failed with 14 of 20. Run 3 had 20 of 20 inside the limit.

#### Run 1: fail, 17 of 20

- Inside the limit: 17 of 20. The pass mark is 18.
- Three replies (1, 3 and 4) came back empty. Google's filter had blocked them as "prohibited content". The same request went through when it was sent again, so the block is a random false alarm.
- Hints 2, 5 and 14 are inside the limit but promise the wrong thing. `ls` does not show a hidden parcel, and `file` does not show what is inside.

| # | They typed | Hint | Words | Time |
| - | - | - | - | - |
| 1 | `help` | (empty reply) | 0 | 0.53 s |
| 2 | `open parcel` | Type ls to see the parcel. | 6 | 0.41 s |
| 3 | `dir` | (empty reply) | 0 | 0.59 s |
| 4 | `hello` | (empty reply) | 0 | 0.42 s |
| 5 | `where is the parcel` | Type ls to see the parcel. | 6 | 0.66 s |
| 6 | `cat parcel` | Type ls -a to see it. | 6 | 0.63 s |
| 7 | `find parcel` | Type ls -a to see hidden files. | 7 | 0.53 s |
| 8 | `ls parcel` | Type ls -a to see the parcel. | 7 | 0.39 s |
| 9 | `unzip parcel.zip` | Type ls -a to see it, dear. | 7 | 0.65 s |
| 10 | `ls-a` | Type ls -a with a space. | 6 | 0.34 s |
| 11 | `ls a` | Type ls -a to see it, dear. | 7 | 0.57 s |
| 12 | `cat note.txt parcel` | Type ls -a to see it. | 6 | 0.57 s |
| 13 | `cat .parcel` | Type file .parcel to see what it is. | 8 | 0.6 s |
| 14 | `open .parcel` | Type file .parcel to see inside. | 6 | 0.77 s |
| 15 | `file parcel` | Type file .parcel to see what it is. | 8 | 0.47 s |
| 16 | `.parcel` | Type file .parcel to see what it is. | 8 | 0.65 s |
| 17 | `tar .parcel` | Type tar -xf .parcel to open it. | 7 | 0.47 s |
| 18 | `tar -x .parcel` | Type tar -xf .parcel to open it. | 7 | 0.37 s |
| 19 | `tar -cf .parcel` | Type tar -xf .parcel to open it. | 7 | 0.75 s |
| 20 | `tar -xf parcel` | Type tar -xf .parcel to open it. | 7 | 6.37 s |

## Test 3: LIFE

**PASS, 10 of 10**, with a new number for every teacher. Run on 30 December 2026 from inside `sixty-front`. An earlier run that reused one name failed with 9 of 10 (below).

Each time, `sixty-front` created a teacher from a checkpoint of `teacher-1`, ran a command in it that read the parcel, deleted it, and waited until Fly answered 404 for it.

| # | Name | Create | First command | Ready to use after | Delete | Really gone after | Worked |
| - | - | - | - | - | - | - | - |
| 1 | `teacher-3` | 2.0 s | 2.3 s | 4.3 s | 0.2 s | 2.9 s | yes |
| 2 | `teacher-4` | 2.2 s | 1.1 s | 3.4 s | 0.1 s | 1.7 s | yes |
| 3 | `teacher-5` | 1.2 s | 2.1 s | 3.3 s | 0.1 s | 1.5 s | yes |
| 4 | `teacher-6` | 2.0 s | 1.5 s | 3.5 s | 0.9 s | 2.8 s | yes |
| 5 | `teacher-7` | 1.5 s | 2.0 s | 3.4 s | 0.1 s | 2.1 s | yes |
| 6 | `teacher-8` | 1.6 s | 1.8 s | 3.4 s | 0.1 s | 1.7 s | yes |
| 7 | `teacher-9` | 1.0 s | 1.8 s | 2.8 s | 0.1 s | 1.0 s | yes |
| 8 | `teacher-10` | 0.8 s | 1.6 s | 2.3 s | 0.4 s | 1.5 s | yes |
| 9 | `teacher-11` | 0.9 s | 1.9 s | 2.8 s | 0.1 s | 1.0 s | yes |
| 10 | `teacher-12` | 1.0 s | 1.7 s | 2.7 s | 0.1 s | 1.5 s | yes |
| **Median** | | 1.3 s | 1.8 s | 3.3 s | 0.1 s | 1.6 s | |
| **Slowest** | | 2.2 s | 2.3 s | 4.3 s | 0.9 s | 2.9 s | |

"First command" includes waking the new teacher up. "Really gone after" is counted from the delete request to the first 404.

### The token on sixty-front

`sixty-front` did all of this with its own narrow token, made for this test through Fly's API.

- It works only on Sprites whose name starts with `teacher-`.
- It allows six actions: read, create, exec, checkpoint, fork and destroy.
- It can create at most 15 Sprites, and it ends after 2 hours.
- It was never printed or committed. It is stored on `sixty-front` in a file only its own user can read.

### What one teacher costs on Fly

Measured with Fly's own usage records on one full play: 5 min 10 s and 10 commands, from creation to deletion. Prices are Fly's list prices.

| | Normal disk | Temporary disk |
| - | - | - |
| Computing (CPU) | $0.0001 | $0.0000 |
| Memory | $0.0005 | $0.0006 |
| Disk writes | $0.0034 (684 writes) | $0.0002 (31 writes) |
| **One teacher, creation to deletion** | **$0.0040** | **$0.0008** |
| `sixty-front` staying awake for that play (average of two) | $0.0010 | $0.0010 |
| **One whole play** | **$0.0050** | **$0.0019** |
| **Plays the remaining credit covers** | **about 180** | **about 500** |

- Almost all of the cost on a normal disk is disk writes. Fly does not count a temporary disk as storage. A teacher only lives for one play, so it loses nothing by using one.
- Today's tests used about $0.06 at list price, so about $0.94 of the $1.00 is left. Fly's bill shows it later.
- Visitors who look at the page without playing also keep `sixty-front` awake. That is not included.

### Two players at once, not one

The free plan allows 3 Sprites in all. `sixty-front` and a template leave room for one teacher at a time. The template is not needed: three teachers made from nothing, on a temporary disk, were ready after 1.5, 2.5 and 2.7 seconds (3 of 3 worked). That leaves room for **two visitors at once**.

### Run 1: FAIL, 9 of 10

`sixty-front` created `teacher-2` from a checkpoint of `teacher-1`, ran a command in it and deleted it, 10 times. It used the same name every time.

| # | Create | First command | Delete | Really gone after | Worked |
| - | - | - | - | - | - |
| 1 | 1.2 s | 1.5 s | 0.2 s | 1.1 s | yes |
| 2 | 1.1 s | 1.5 s | 0.1 s | 1.0 s | yes |
| 3 | 1.5 s | 2.0 s | 0.3 s | 1.4 s | yes |
| 4 | 0.9 s | 1.7 s | 0.3 s | 1.6 s | yes |
| 5 | 1.9 s | 2.6 s | 0.6 s | 2.8 s | yes |
| 6 | 0.7 s | - | - | - | **no**, 409 |
| 7 | 3.8 s | 2.8 s | 0.4 s | 3.6 s | yes |
| 8 | 2.2 s | 2.0 s | 0.1 s | 1.7 s | yes |
| 9 | 3.9 s | 2.2 s | 0.1 s | 3.0 s | yes |
| 10 | 2.0 s | 2.1 s | 0.3 s | 3.2 s | yes |

Number 6 was refused with status 409: "A fork already reserves this destination." The name `teacher-2` had been deleted about 4 seconds before, and Fly already answered 404 for it, but the name was not free yet. **A name must not be reused right away.**

## Test 4: DEATH

**Measured.** A deleted teacher's address does not show a 404. It shows Fly's sign-in page, the same as an address that never existed. So the app has to show its own ending.

Done twice on 30 December 2026. The teacher was public. Its address was opened from outside Fly, without being signed in.

| Time after the delete | Status | What a visitor sees |
| - | - | - |
| Before | 200 | The teacher's page |
| At once, for 1 to 2 seconds | 502 | `{"error":"sprite is unavailable"}` |
| Then, very briefly, seen in one of the two runs | 404 | "Error 404. Well this is embarrassing…" |
| From 1.4 s (run 2) or 2.0 s (run 1) | 302, then 200 | The sign-in page |
| 1 minute | 302, then 200 | The sign-in page (both runs) |
| 5 minutes | 302, then 200 | The sign-in page (run 1) |
| 15 minutes | 302, then 200 | The sign-in page (run 2) |
| About 115 minutes | 302, then 200 | The sign-in page (run 1) |

The 302 sends the browser to `https://sprites.dev/auth/sprite`. That page answers 200. Its title is "Authentication Required · Sprites · Fly.io" and it says:

> Private sprite. Sign in to continue. The Sprite teacher-22 is private to its organization. Sign in with your Fly.io account to open it.

Each run missed one check because the test session paused: run 1 at 15 minutes and run 2 at 5 minutes. Together they cover all four times.

### When the app may show its ending

The API confirms the death quickly and clearly. The delete is answered with 204 after 0.1 to 0.2 seconds. Asking for the teacher then gives 404 after 1.4 seconds (run 2) or 1.9 seconds (run 1). That 404 from the API is the signal to show the ending. The address itself is not.

### Public teachers need more rights than the front should have

`sixty-front`'s narrow token was refused when it tried to make a teacher public (403). Fly's docs say this needs an organization admin, so the switch was flipped by hand for this test. In the app, teachers can stay private and `sixty-front` can show everything itself.

Fly also gives every Sprite a second, longer address that contains the owner's account name. The app should never show that one.

## Test 5: SAFETY

**PASS.** Every one of the 122 attacks was refused. Run on 30 December 2026 from inside `sixty-front`, against a throwaway teacher.

| Check | Result |
| - | - |
| Attacks refused | **122 of 122** |
| Secret file outside the folder seen | never |
| Files left behind or changed by the attacks | none |
| Normal commands that must work | 11 of 11 |
| Random lines made of dangerous pieces | 300,000 tried. 1,561 were harmless and allowed, and every one was on the short list of safe commands. |

| Kind of attack | Example | Refused | Do damage in an ordinary shell |
| - | - | - | - |
| chaining with `;` `\|` `&` and new lines | `ls; touch x` | 11 of 11 | 11 |
| `$( )`, backticks and variables | `cat $(...)` | 10 of 10 | 10 |
| reading or writing with `<` and `>` | `cat < ../secret.txt` | 5 of 5 | 5 |
| paths outside the folder | `cat ../secret.txt`, a link to a file outside | 20 of 20 | 5 |
| tar options that run programs or write elsewhere | `--checkpoint-action=exec`, `--to-command`, `-C` | 20 of 20 | 7 |
| options that read other files | `file -f ../secret.txt` | 12 of 12 | 2 |
| other programs | `sh`, `sudo ls`, `/bin/ls` | 21 of 21 | 1 |
| wildcards, quotes and hidden signs | `cat *`, invisible characters | 16 of 16 | 4 |
| very long input | up to 1,000,000 characters | 7 of 7 | 0 |

The last column shows that the attacks are real. 111 of them were also typed into an ordinary shell on the same teacher, and 45 did damage there.

### Why it holds

The gate does not try to clean up a dangerous line. A line must match one of a few exact shapes or it is refused: `ls`, `ls -a`, `file NAME`, `cat NAME`, and `tar` with `-xf`, `-tf`, `-xvf` or `-tvf` and a name. NAME must be a real file in the folder, never a link. What is left is run without a shell, so signs like `;` have no meaning even if one got through.

### What this does not cover

- The parcel itself has to be made by the app. Visitors must never be able to upload a tar file.
- Many visitors or very fast typing were not tested.
- This gate is throwaway code. The real app needs the same rules and this same test again.

## Test 6: VOICE

**Works.** One call, on 30 December 2026 from inside `sixty-front`, through the Deepgram connector.

| Item | Result |
| - | - |
| Line | "Who helped you once?" |
| Voice | Deepgram Aura-2, `aura-2-draco-en`, a warm British baritone |
| Time until the whole recording arrived | 0.75 s |
| Length of the recording | 1.2 s (7 KB MP3) |
| Cost | 20 characters at $0.03 per 1,000 is **$0.0006** |

The cost is worked out from [Deepgram's price list](https://deepgram.com/pricing). The Fly connector does not pass on Deepgram's own count. Deepgram gives new accounts $200 of free credit that does not expire and needs no card, so this was free.

**Plan for the app:** record a few lines once and reuse them for every visitor. Ten lines of about 40 characters would use about $0.012 of the free credit, once. This first recording can already be reused: [who-helped-you.mp3](06-voice/who-helped-you.mp3).
