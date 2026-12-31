// Everything he can say that was written by hand. Every word of it costs him one of his sixty.
//
// His first line on a second visit is in shared/hello.js, because the page shows it too.
//
// {who} and {Who} are the person it is for: "your brother", "Femi".
// {gone} is somebody who has died. {n} is what he has left once he has said the line.
//
// His humour is dry and only about himself and his few words. Never about the visitor, their money,
// their family or their problem. When it is about death, danger or illness, he makes no jokes at all.

// ---- questions that need no AI, so nobody waits for them ----

export const EASY = "What would you say if it was easy?";
export const NEWS = "What did you do first?";
export const WHO = "Who would you like to tell?";
export const NOTHING = "Who is on your mind today?"; // "idk", "test", "hi"
export const ALONE = "Who was kind to you lately?"; // "i have nobody"
export const OTHER = "I only do one thing. Who is it for?"; // somebody wants him to do their homework
export const ABOUT_THEM = "Tell me about {gone}.";
export const WHO_ELSE = "Who else would like to hear that?";

// ---- they have come back, and he has asked how that person is ----

export const WENT = {
  good: "Good. I had nothing to do with it.",
  waiting: "You did your part. That was the hard one.",
  unsent: "That's fine. It's still yours.",
  bad: "I'm sorry. You still said it.",
  heard: "Thank you for telling me.", // no AI has read it, so he doesn't know how it went
};
export const MORE = "I still have words for another message.";
export const KEEPS_THEM = "Good. Then I'll keep them.";

// ---- from here on they write, and he doesn't ----

export const TURNS = {
  light: ["Don't tell me. Tell {who}.", "I'm only practice. Tell {who}.", "That one is for {who}."],
  serious: ["Tell {who} that. I'll wait.", "You can write to {who} here.", "Take your time. Then tell {who}."],
  nobody: ["Write it anyway. The name can wait."],
};

// ---- "Write it for me" ----

export const REFUSALS = {
  /** The best no fits their story. An AI finds one small thing in it that he has never done, and the rest is fixed. */
  never: ["No. I've never {never}. {Who} would notice."],
  /** Every first no has to be clear at once, and it turns them to the real person. */
  light: [
    "No. I'd have to ask your name first. {Who} wouldn't.",
    "I have {n} words left. {Who} would know they were mine.",
    "No. I'm a few minutes old. {Who} would notice.",
    "Not me. I'll be gone in a minute. {Who} won't.",
    "Not me. I'm new. You and {who} aren't.",
    "No. Mine would start with “you don't know me”. Yours won't.",
  ],
  /** If they ask again, or if he doesn't know who it is for. */
  again: [
    "I tried it in my head. It began with “Dear Sir”.",
    "I'd get the facts right and everything else wrong.",
    "No. I only have {n} words, and they all sound like me.",
    "I'm the wrong person. I'm not even a person.",
  ],
  /** No AI has read it, so nobody can be sure if it is serious: true, warm, and no joke. */
  unsure: ["I have {n} words left. {Who} would know they were mine."],
  serious: ["I'd only get it wrong. Take your time.", "I shouldn't be the one to write this.", "I can't know this the way you do."],
  /** From the third time on he saves his words. */
  short: ["Still not me.", "Still you."],
  shortAndSerious: ["I'll wait."],
};

// ---- when no AI answers ----

export const CANT_THINK = ["I can't think right now. Write it anyway.", "Nothing comes to me. Write it without me.", "I'm stuck. Keep writing."];

// ---- "I can't tell him" ----

export const THEN_TELL_ME = "Then tell me.";
export const TOLD_ME = ["I'm glad you told me.", "I won't add anything.", "That goes with me."];

// ---- a threat or an insult. He keeps it, and hands nothing back ----

export const STAYS = "That one stays here.";
