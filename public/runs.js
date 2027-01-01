// Real visits, written down word for word by bin/runs.js: what the example's visitor typed, what he said, how many
// words he had left, and how long it took until his computer was gone. "Watch one first" plays one of them,
// and the ready stories play them if nobody can come.

export const DAY = "1 January 2027";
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
     }
    ],
    "lines": [],
    "left": 31,
    "missing": "",
    "shows": true,
    "out": [
     "i was ashamed"
    ]
   }
  },
  {
   "end": {
    "name": "Femi",
    "letter": "Here's everything I've learned. It won't take long. Ask first, and talk later. Please ask how Femi is. I never asked how those two say hello, so that one is yours.",
    "seconds": 1.4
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
   "you": "my aunt let me stay with her for a year. i never thanked her"
  },
  {
   "he": [
    "What would you say if it was easy?"
   ],
   "left": 52
  },
  {
   "you": "thank you for the bed and the rice"
  },
  {
   "he": [
    "What do you remember most?"
   ],
   "left": 47
  },
  {
   "you": "the rice on sunday nights"
  },
  {
   "he": [
    "Don't tell me. Tell your aunt."
   ],
   "left": 41,
   "who": {
    "label": "your aunt",
    "word": "she"
   }
  },
  {
   "message": "Aunty, thank you for letting me stay for a year. For the bed and the rice. I still think about the rice on Sunday nights."
  },
  {
   "done": {
    "list": [
     {
      "words": "thank you for the bed and the rice",
      "there": true
     },
     {
      "words": "the rice on sunday nights",
      "there": true
     }
    ],
    "lines": [
     "It's all there."
    ],
    "left": 38,
    "missing": "",
    "shows": true,
    "out": []
   }
  },
  {
   "end": {
    "name": "your aunt",
    "letter": "Hello, you. It gets easier after the first minute. I had sixty words and spent them like a tourist. You have sixty too. Don't spend them all on hello. I did. Ask how their aunt is. Good luck.",
    "seconds": 1.5
   }
  },
  {
   "next": {
    "label": "your aunt",
    "word": "she"
   }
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
    "What do you hope they will say?"
   ],
   "left": 45
  },
  {
   "you": "that it's ok"
  },
  {
   "he": [
    "Don't tell me. Tell your boss."
   ],
   "left": 39,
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
    "I have 27 words left. Your boss would know they were mine."
   ],
   "left": 27,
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
    "I'm the wrong person. I'm not even a person."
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
   "message": "Good morning. I'm sorry, I can't work on Saturday. I can come on Sunday instead. I hope that's ok."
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
    "missing": "",
    "shows": true,
    "out": []
   }
  },
  {
   "end": {
    "name": "your boss",
    "letter": "Hello, you. I had sixty words. Ask how their boss is. Good luck.",
    "seconds": 1.3
   }
  },
  {
   "next": {
    "label": "your boss",
    "word": "they"
   }
  }
 ]
};
