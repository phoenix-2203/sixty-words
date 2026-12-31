// Everything he can say that was written by hand. Every word of it costs him one of his sixty.
//
// {who} and {Who} are the person it is for: "your brother", "Femi". {is} is "is" or "are".
// {gone} is somebody who has died. {n} is what he has left once he has said the line.
//
// His humour is dry and only about himself and his few words. Never about the visitor, their money,
// their family or their problem. When it is about death, danger or illness, he makes no jokes at all.

/** The next friend has read the letter, so he begins with the person. */
export const HELLO = "How {is} {who}?";

// ---- questions that need no AI, so nobody waits for them ----

export const EASY = "What would you say if it was easy?";
export const NEWS = "What did you do first?";
export const WHO = "Who would you like to tell?";
export const NOTHING = "Who is on your mind today?"; // "idk", "test", "hi"
export const ALONE = "Who was kind to you lately?"; // "i have nobody"
export const OTHER = "I only do one thing. Who is it for?"; // somebody wants him to do their homework
export const ABOUT_THEM = "Tell me about {gone}.";
export const WHO_ELSE = "Who else would like to hear that?";

// ---- from here on they write, and he doesn't ----

export const TURNS = {
  light: ["Don't tell me. Tell {who}.", "I'm only practice. Tell {who}.", "That one is for {who}."],
  serious: ["Tell {who} that. I'll wait.", "You can write to {who} here.", "Take your time. Then tell {who}."],
  nobody: ["Write it anyway. The name can wait."],
};

// ---- "Write it for me" ----

export const REFUSALS = {
  /** The first no turns them to the real person. */
  light: [
    "Mine would start with “you don't know me”. Yours won't.",
    "I'd have to ask your name first. {Who} wouldn't.",
    "Not me. I'll be gone in a minute. {Who} won't.",
    "I'm a few minutes old. {Who} would notice.",
    "Not me. I'm new. You and {who} aren't.",
  ],
  /** If they ask again, or if he doesn't know who it is for. */
  again: [
    "I tried it in my head. It began with “Dear Sir”.",
    "I'd get the facts right and everything else wrong.",
    "I have {n} words left, and they all sound like me.",
    "I'm the wrong person. I'm not even a person.",
  ],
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
