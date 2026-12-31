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
export const WHO = "Who would you like to tell?";
export const NOTHING = "Who is on your mind today?"; // "idk", "test", "hi"
export const ALONE = "Who was kind to you lately?"; // "i have nobody"
export const OTHER = "I only do one thing. Who is it for?"; // somebody wants him to do their homework
export const ABOUT_THEM = "Tell me about {gone}.";
export const WHO_ELSE = "Who else would like to hear that?";

/**
 * His second question. An AI reads the talk and picks the one that fits (content/prompts.js), but it never writes one:
 * when it did, it asked "What made you two laugh?" though nobody had laughed.
 * [line, when it fits, may he ask it on a serious day?]
 */
export const SECOND = {
  know: ["{Does} {he} know that?", "they have just said a feeling or a fact that the person may not know yet", true],
  told: ["Have you ever told {him}?", "they carry a thank you, a sorry or a feeling, and haven't said if the person knows it", true],
  remember: ["What do you remember most?", "somebody did something kind for them, or they had a time together"],
  after: ["What happened after that?", "somebody helped them, and they haven't said how it went on"],
  stopped: ["What stopped you until now?", "they keep putting it off, avoid the person or owe something, and haven't said why"],
  wish: ["What do you wish you had done?", "they are sorry about something that they did or didn't do"],
  afraid: ["What are you afraid {he} will say?", "they have to say no, to ask for something, or to tell a truth that the person may not like"],
  costs: ["What does the waiting cost you?", "somebody owes them money, a thing, a repair or an answer"],
  hope: ["What do you hope {he} will say?", "they have good news, an invitation, or would like to meet again"],
  knew: ["What do you wish {he} knew?", "they are angry with the person or hurt by them"],
  miss: ["What do you miss most?", "they miss the person or an old friendship"],
  reminded: ["What reminded you of {him}?", "it is about somebody from long ago"],
  noticed: ["What did you notice first?", "they are in love, or they like somebody new"],
  like: ["What do you like about {him}?", "it is a birthday or a compliment, or they are proud of somebody"],
  talked: ["When did you last talk?", "nothing else fits", true],
};

// ---- they have come back, and he has asked how that person is ----

export const WENT = {
  good: "Good. That was all you.",
  waiting: "You did your part. That was the hard one.",
  unsent: "That's fine. It's still yours.",
  bad: "I'm sorry. You still said it.",
  heard: "Thank you for telling me.", // no AI has read it, so he doesn't know how it went
};
/** They show him the answer. His question stands under this line, word for word, and costs him nothing. */
export const ASKED = "{Who} asked:";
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
  /** The first no is always this one, because everybody understands it at once. */
  first: ["I have {n} words left. {Who} would know they were mine."],
  firstForNobody: ["No. I only have {n} words, and they all sound like me."],
  /**
   * If they ask again. These are about him and never about their story: a thank you can be a goodbye,
   * and then every joke about it would be terrible.
   */
  again: [
    "No. I'd have to ask your name first. {Who} wouldn't.",
    "No. I'm a few minutes old. {Who} would notice.",
    "No. Mine would start with “you don't know me”. Yours won't.",
    "No. You'd have to explain me to {who} first.",
    "I'd sound like somebody who has never met {who}. I haven't.",
    "I tried it in my head. It began with “Dear Sir”.",
    "I'd get the facts right and everything else wrong.",
    "I'm the wrong person. I'm not even a person.",
  ],
  /** Also when no AI has read it, because then nobody can be sure that it is not serious. */
  serious: ["I'd only get it wrong. Take your time.", "I shouldn't be the one to write this.", "I can't know this the way you do."],
  /** From the third time on he saves his words. */
  short: ["Still not me.", "Still you."],
  shortAndSerious: ["I'll wait."],
};

// ---- when no AI answers ----

export const CANT_THINK = ["I can't think right now. Write it anyway.", "Nothing comes to me. Write it without me.", "I'm stuck. Keep writing."];

// ---- "I'm done": he has read the message next to everything that they typed ----

/** Their own words stand under it, word for word. They cost him nothing. */
export const TOLD = "You told me:";
export const KNOWS = "{Do} {who} know?";
export const DO_THEY_KNOW = "Do they know?"; // nobody has said a name
export const ALL_THERE = "It's all there.";

// ---- "I can't tell him" ----

export const THEN_TELL_ME = "Then tell me.";
export const TOLD_ME = ["I'm glad you told me.", "I won't add anything.", "That goes with me."];

// ---- a threat or an insult. He keeps it, and hands nothing back ----

export const STAYS = "That one stays here.";
