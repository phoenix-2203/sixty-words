// His letters. A letter has all the words he has left: sixty, minus every word that he has said.
//
// Pieces in [square brackets] can be left out. fit.js decides which ones, so that the words add up exactly.
// {who} is "Femi" or "their brother", {is} is "is" or "are", {he} and {him} follow the person.

export const LETTERS = {
  light: [
    "[Hello, you.] [It gets easier after the first minute.] [I had sixty words[ and spent them like a tourist].] [You have sixty too.] [Don't spend them all on hello.[ I did.]] [Please] ask how {who} {is}. [I never asked what makes {him} laugh[, and I'd have liked to know].] [I don't know how it ends.] [Good luck.]",
    "[Here's everything I've learned.] [It won't take long.] [Ask first, and talk later.[ I did it the other way round.]] [Please] ask how {who} {is}. [I never asked how those two say hello[, so that one is yours].] [I've been here a few minutes and I have opinions already.[ None of them are useful.]] [Good luck.] [Bye.]",
    "[You're the next one.] [I was told a story, and I'm not repeating it.[ I'd get it wrong.]] [It's better from the one who was there.] [Please] ask how {who} {is}. [Take your time with it.[ I couldn't.]] [I never asked if {he} can sing[, and now it bothers me].] [I had a good minute here.[ Maybe four.]] [That's all.]",
  ],
  serious: [
    "[Go slowly here.] [It's about {who}, and that's all I'll say.] [You'll want the reason.[ What I know goes with me.]] [Please] ask how {who} {is}[, the way you'd ask on an ordinary day]. [I never asked what an ordinary day with {him} is like.[ I'd have liked to.]] [If the answer is short, let it be short.] [No hurry.]",
    "[I was told something, and it goes with me.] [You don't need to know it.[ Please don't guess.]] [Please] ask how {who} {is}. [Ask how the person here is, too.] [I never asked what's outside the window here.[ It's a quiet question.]] [Listen more than you talk.] [I had a few minutes, and it was right to spend them here.] [No hurry.] [Thank you.]",
  ],
  /** He never learned who it is for. */
  nobody: [
    "[Somebody was here.] [I never learned who the message was for.[ It's fine not to know.]] [Please] ask how the day was. [If you hear a name, write it down.[ If you don't, don't dig.]] [I never asked what it sounds like here.[ I'd start with that.]] [I only had a few minutes.] [You may get more.] [No hurry.] [Thank you.]",
  ],
  /** For the visitor, who couldn't tell the person. */
  forYou: [
    "This letter is for you[, and nobody else]. [You couldn't tell {who}, so you told me.] [I've left your words alone.] [You don't have to do anything now[, or later].] [What you told me goes with me.] [I said very little.[ It wasn't the moment for my words.]] [I have no advice.[ I've only been here a few minutes.]] [Take your time.] [Goodbye.]",
  ],
};
