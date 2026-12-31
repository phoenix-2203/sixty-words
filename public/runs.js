// Real visits, written down word for word by bin/runs.js: what the example's visitor typed, what he said, how many
// words he had left, and how long it took until his computer was gone. "Watch one first" plays one of them,
// and the ready stories play them if nobody can come.

export const DAY = "31 December 2026";
export const RUNS = {
 "owe": [
  {
   "you": "i owe femi 40k and i keep avoiding him"
  },
  {
   "he": [
    "What would you say if it was easy?"
   ],
   "left": 52
  },
  {
   "you": "sorry i disappeared"
  },
  {
   "he": [
    "What stopped you until now?"
   ],
   "left": 47
  },
  {
   "you": "i was ashamed"
  },
  {
   "he": [
    "Don't tell me. Tell Femi."
   ],
   "left": 42,
   "who": {
    "label": "Femi",
    "word": "he"
   }
  },
  {
   "press": "refuse"
  },
  {
   "he": [
    "I have 31 words left. Femi would know they were mine."
   ],
   "left": 31,
   "who": {
    "label": "Femi",
    "word": "they"
   }
  },
  {
   "message": "sorry i disappeared. i still owe you the 40k. can i pay you 10k a month?"
  },
  {
   "done": {
    "list": [
     {
      "words": "i owe femi 40k",
      "there": true
     },
     {
      "words": "sorry i disappeared",
      "there": true
     },
     {
      "words": "i was ashamed",
      "there": false
     }
    ],
    "lines": [
     "You told me:",
     "Does Femi know?"
    ],
    "left": 25,
    "missing": "i was ashamed"
   }
  },
  {
   "end": {
    "name": "Femi",
    "letter": "You're the next one. I was told a story, and I'm not repeating it. I'd get it wrong. Please ask how Femi is. That's all.",
    "seconds": 0.3
   }
  },
  {
   "next": {
    "label": "Femi",
    "word": "they"
   }
  }
 ],
 "thanks": [
  {
   "you": "my aunt let me stay with her when i lost my job. i never thanked her"
  },
  {
   "he": [
    "Who would you like to tell?"
   ],
   "left": 54
  },
  {
   "you": "thank you for the bed and the rice"
  },
  {
   "he": [
    "Write it anyway. The name can wait."
   ],
   "left": 47,
   "who": null
  },
  {
   "message": "Aunty, thank you for the bed and the rice when I lost my job. I still think about the rice on Sunday nights."
  },
  {
   "done": {
    "list": [
     {
      "words": "thank you for the bed and the rice",
      "there": true
     }
    ],
    "lines": [
     "It's all there."
    ],
    "left": 44,
    "missing": ""
   }
  },
  {
   "end": {
    "name": "",
    "letter": "Somebody was here. I never learned who the message was for. It's fine not to know. Please ask how the day was. If you hear a name, write it down. I never asked what it sounds like here. I'd start with that. No hurry.",
    "seconds": 0.3
   }
  },
  {
   "next": null
  }
 ],
 "write": [
  {
   "you": "i have to tell my boss that i can't work on saturday"
  },
  {
   "he": [
    "What would you say if it was easy?"
   ],
   "left": 52
  },
  {
   "you": "sorry, i can't work on saturday"
  },
  {
   "he": [
    "Have you ever told them?"
   ],
   "left": 47
  },
  {
   "you": "that she will say i am lazy"
  },
  {
   "he": [
    "Don't tell me. Tell your boss."
   ],
   "left": 41,
   "who": {
    "label": "your boss",
    "word": "they"
   }
  },
  {
   "press": "refuse"
  },
  {
   "he": [
    "I have 29 words left. Your boss would know they were mine."
   ],
   "left": 29,
   "who": {
    "label": "your boss",
    "word": "they"
   }
  },
  {
   "press": "refuse"
  },
  {
   "he": [
    "No. Mine would start with “you don't know me”. Yours won't."
   ],
   "left": 18,
   "who": {
    "label": "your boss",
    "word": "they"
   }
  },
  {
   "press": "refuse"
  },
  {
   "he": [
    "Still you."
   ],
   "left": 16,
   "who": {
    "label": "your boss",
    "word": "they"
   }
  },
  {
   "message": "Good morning. I'm sorry, I can't work on Saturday. I can come on Sunday instead."
  },
  {
   "done": {
    "list": [
     {
      "words": "i can't work on saturday",
      "there": true
     }
    ],
    "lines": [
     "It's all there."
    ],
    "left": 13,
    "missing": ""
   }
  },
  {
   "end": {
    "name": "your boss",
    "letter": "Hello, you. I had sixty words. Ask how their boss is. Good luck.",
    "seconds": 0.3
   }
  },
  {
   "next": {
    "label": "your boss",
    "word": "they"
   }
  }
 ],
 "later": [
  {
   "hello": {
    "label": "Femi",
    "word": "they"
   }
  },
  {
   "you": "i thought you were angry with me. no stress about the money. when are you coming?"
  },
  {
   "he": [
    "Femi asked:",
    "Don't tell me. Tell Femi."
   ],
   "left": 50,
   "who": {
    "label": "Femi",
    "word": "they"
   },
   "asked": "when are you coming?"
  },
  {
   "message": "on sunday. and i bring the first 10k"
  },
  {
   "done": {
    "list": [],
    "lines": [],
    "left": 50,
    "missing": ""
   }
  },
  {
   "end": {
    "name": "Femi",
    "letter": "You're the next one. I was told a story, and I'm not repeating it. I'd get it wrong. It's better from the one who was there. Please ask how Femi is. Take your time with it. I couldn't. I never asked if they can sing, and now it bothers me.",
    "seconds": 0.3
   }
  },
  {
   "next": {
    "label": "Femi",
    "word": "they"
   }
  }
 ]
};
