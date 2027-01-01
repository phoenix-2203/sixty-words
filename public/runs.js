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
    "What stops you from telling him?"
   ],
   "left": 46
  },
  {
   "you": "i was ashamed"
  },
  {
   "he": [
    "If he sent you this, would you be angry?"
   ],
   "left": 37
  },
  {
   "you": "no, i'd be happy",
   "aside": true
  },
  {
   "he": [
    "Then why would he be?",
    "Tell Femi."
   ],
   "left": 30,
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
    "I have 19 words left. Femi would know they were mine."
   ],
   "left": 19,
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
    "left": 19,
    "missing": "",
    "shows": true,
    "out": [
     "i was ashamed"
    ],
    "plan": null
   }
  },
  {
   "end": {
    "name": "Femi",
    "letter": "Here's everything I've learned. It won't take long. Ask first, and talk later. Please ask how Femi is. Bye.",
    "seconds": 1.7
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
    "What stops you from telling her?"
   ],
   "left": 41
  },
  {
   "you": "i'm always busy",
   "aside": true
  },
  {
   "he": [
    "You've said it already, in 8 words.",
    "Tell your aunt."
   ],
   "left": 31,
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
    "left": 28,
    "missing": "",
    "shows": true,
    "out": [],
    "plan": null
   }
  },
  {
   "end": {
    "name": "your aunt",
    "letter": "You're the next one. I was told a story, and I'm not repeating it. I'd get it wrong. Ask how their aunt is. Take your time with it.",
    "seconds": 1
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
    "What stops you from telling them?"
   ],
   "left": 46
  },
  {
   "you": "no courage",
   "aside": true
  },
  {
   "he": [
    "What's the worst they could say?"
   ],
   "left": 40
  },
  {
   "you": "that they need me there",
   "aside": true
  },
  {
   "he": [
    "And then you say?"
   ],
   "left": 36
  },
  {
   "you": "then i come on sunday",
   "aside": true
  },
  {
   "he": [
    "See? You have an answer.",
    "Tell your boss."
   ],
   "left": 28,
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
    "I have 16 words left. Your boss would know they were mine."
   ],
   "left": 16,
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
   "left": 14,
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
    "Still not me."
   ],
   "left": 11,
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
    "list": [],
    "lines": [],
    "left": 11,
    "missing": "",
    "shows": false,
    "out": [],
    "plan": {
     "fear": "that they need me there",
     "answer": "then i come on sunday"
    }
   }
  },
  {
   "end": {
    "name": "your boss",
    "letter": "Here's everything I've learned. Please ask how their boss is. Bye.",
    "seconds": 1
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
