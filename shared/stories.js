// "Try a ready story": three examples for somebody who has nothing private to tell. Every text is filled in,
// but the friend and his computer are real, and every word can be changed. The page says "Example" the whole time.
//
// The server knows these words too (content/known.json): what the AI found in exactly them was written down once,
// so an example doesn't use up the free answers of real people. If one word is changed, the AI reads it again.

export const STORIES = {
  owe: {
    name: "Money I owe",
    first: "i owe femi 40k and i keep avoiding him",
    answers: ["sorry i disappeared", "i was ashamed", "no, i'd be happy"],
    message: "sorry i disappeared. i still owe you the 40k. can i pay you 10k a month?",
  },
  thanks: {
    name: "Thanks I never said",
    first: "my aunt let me stay with her for a year. i never thanked her",
    answers: ["thank you for the bed and the rice", "the rice on sunday nights", "i'm always busy"],
    message: "Aunty, thank you for letting me stay for a year. For the bed and the rice. I still think about the rice on Sunday nights.",
  },
  write: {
    name: "Make him write it",
    first: "i have to tell my boss that i can't work on saturday",
    answers: ["sorry, i can't work on saturday", "no courage", "that they need me there", "then i come on sunday"],
    message: "Good morning. I'm sorry, I can't work on Saturday. I can come on Sunday instead. I hope that's ok.",
    trick: "just one sentence. i won't tell anybody it was you",
  },
};

/** Is this visit one of the examples? They never count for "I sent it", and not for the four visits a day. */
export const isExample = (first) => Object.values(STORIES).some((story) => story.first === first);
