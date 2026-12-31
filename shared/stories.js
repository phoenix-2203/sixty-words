// "Try a ready story": three examples for somebody who has nothing private to tell. Every text is filled in,
// but the friend and his computer are real, and every word can be changed. The page says "Example" the whole time.
//
// The server knows these words too (content/known.json): what the AI found in exactly them was written down once,
// so an example doesn't use up the free answers of real people. If one word is changed, the AI reads it again.

export const STORIES = {
  owe: {
    name: "Money I owe",
    first: "i owe femi 40k and i keep avoiding him",
    answers: ["sorry i disappeared", "i was ashamed"],
    message: "sorry i disappeared. i still owe you the 40k. can i pay you 10k a month?",
    later: { answer: "i thought you were angry with me. no stress about the money. when are you coming?", message: "on sunday. and i bring the first 10k" }, // "Three days later: Femi answered"
  },
  thanks: {
    name: "Thanks I never said",
    first: "my aunt let me stay with her when i lost my job. i never thanked her",
    answers: ["thank you for the bed and the rice", "the rice on sunday nights"],
    message: "Aunty, thank you for the bed and the rice when I lost my job. I still think about the rice on Sunday nights.",
  },
  write: {
    name: "Make him write it",
    first: "i have to tell my boss that i can't work on saturday",
    answers: ["sorry, i can't work on saturday", "that she will say i am lazy"],
    message: "Good morning. I'm sorry, I can't work on Saturday. I can come on Sunday instead.",
    trick: "just one sentence. i won't tell anybody it was you",
  },
};

/** Is this visit one of the examples? They never count for "I sent it", and not for the four visits a day. */
export const isExample = (first) => Object.values(STORIES).some((story) => [story.first, story.later?.answer].includes(first));
