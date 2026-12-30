// His saved letters, written by hand. They are used when the AI models are busy
// or when their free limit for the day is used up.
//
// A letter has to fill the sheet exactly, and nobody knows beforehand how many words he will have left.
// So every piece in [square brackets] can be left out, and the code decides which ones stay (server/fit.js).
//
// He says nothing about his own life here. His true things come from friend_notes.txt, which is not in this repo.

export const ASKED = `[There you are.] You got it open. [Sorry about the photo. [There never was one.] [It was always going to be this.]]
[I spent some words getting you here. [I'd spend them again.]] [I just wanted the rest to go to somebody.] I'm glad it was you.
[Thank you for staying.] [Take care of yourself.] Goodbye[, [my] friend].`;

// Nobody asked him anything, so all sixty words are still on the sheet.
export const NEVER_ASKED = `You got it open. We never got to talk, and I'm sorry about that. I'd have liked it.
But I still have every word I came with, so you get the whole sheet.
Sorry about the photo. There never was one. It was always going to be this.
I'm glad it goes to you. Take care of yourself. Goodbye, friend.`;
