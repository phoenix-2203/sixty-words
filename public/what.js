// What to write, in plain words, right above every box. Not inside of it: there it would be gone as soon as you type.
// Every question of his has an example that fits. They are only examples, and nobody types them for you.

/** Easy starts for the first page. You finish the sentence. */
export const STARTS = {
  thanks: { name: "Say thank you", text: "i want to thank ", like: "my aunt. she let me stay with her for a year" },
  sorry: { name: "Say sorry", text: "i want to say sorry to ", like: "my brother. i shouted at him on sunday" },
  no: { name: "Say no", text: "i have to say no to ", like: "my boss. i can't work on saturday" },
  money: { name: "Ask for my money", text: "i want my money back from ", like: "my cousin. it's been two months" },
  miss: { name: "Say I miss you", text: "i miss ", like: "ada. we haven't talked since she moved" },
};

/** The beginning of a question, and what somebody could answer. */
const ANSWERS = [
  [/^Who would you like|^I only do one/u, "my sister"],
  [/^Who is on your mind/u, "my old teacher"],
  [/^Who was kind/u, "the woman at the bakery"],
  [/^Tell me about/u, "she always sang when she cooked"],
  [/^Who else/u, "my cousin"],
  [/know that\?$/u, "no, i never said it"],
  [/^Have you ever told/u, "once, but only as a joke"],
  [/^What do you remember/u, "the songs we sang in the car"],
  [/^What happened after/u, "i found a job and moved out"],
  [/^What stopped you/u, "i didn't know how to begin"],
  [/^What do you wish you/u, "i wish i had called"],
  [/^What are you afraid/u, "that it's too late"],
  [/^What does the waiting/u, "i can't pay my own rent"],
  [/^What do you hope/u, "that we are still friends"],
  [/^What do you wish/u, "that it hurt me"],
  [/^What do you miss/u, "our walks after work"],
  [/^What reminded you/u, "a song on the radio"],
  [/^What did you notice/u, "how he laughs"],
  [/^What do you like/u, "she never gives up"],
  [/^When did you last/u, "at a wedding, two years ago"],
];
/** His first question fits everybody, so its example goes by what you have told him. */
const SAYS = [
  [/thank|grateful|help(?:ed|s)? me/iu, "thank you for picking me up that night"],
  [/\bmy money\b|\bowes? me\b|\bpay me\b|\bi lent\b/iu, "can you send me half of it this week?"],
  [/\b(?:i|we) (?:still )?owe\b|\bi borrowed\b|\bpay (?:him|her|them|it) back\b|\bmy debt\b/iu, "sorry, i can pay half of it now"],
  [/can'?t|cannot|quit|say no|don'?t want/iu, "i can't do it this week"],
  [/\bmiss\b|moved|called|talked/iu, "i think about you a lot"],
];
export const exampleFor = (question = "", told = "") => (/^What would you say/u.test(question)
  ? SAYS.find(([about]) => about.test(told))?.[1] ?? "sorry that i took so long"
  : ANSWERS.find(([begins]) => begins.test(question))?.[1] ?? "");

/**
 * Would you say that to the person ("sorry i disappeared")? Or is it about them ("she paid for it"), or about what you would say?
 * Only the first kind may stand on the paper for them already.
 */
const ABOUT_THEM = /\b(?:he|she|him|her|his|hers|they|them|their|theirs)\b/iu;
const ABOUT_SAYING = /^\W*(?:that\b|i(?:'?d| would|'?ll| will) (?:just |only |probably |maybe )?(?:say|tell|ask|call|write)\b|idk\b|i (?:really )?(?:don'?t|do not) know\W*$)/iu;
export const isToThem = (text) => !ABOUT_THEM.test(text) && !ABOUT_SAYING.test(text);

const FIRST = ["First, just tell the AI friend: who is it for, and what happened?", "Not the message yet. For example: my aunt let me stay with her for a year, and i never said thank you", "who, and what happened"];

/**
 * The line above the box, a smaller one below it, and what stands in the box as long as it is empty.
 * Never just "him" for the AI friend: the person that it is about is often a "him" too.
 * @param {string} part  first, hello, talk or listen
 * @param {{question?: string, told?: string, start?: string, name?: string, more?: boolean, went?: string}} now  his last line, what you have told him, the easy start, the person, if something new begins, and how the last one went
 */
export function what(part, { question = "", told = "", start = "", name = "", more = false, went = "" } = {}) {
  if (more && went === "unsent" && name) return ["Do you want to try it again?", `Tell the AI friend what you still want to say to ${name}. Or begin with somebody else`, FIRST[2]];
  if (part === "first" || more) return STARTS[start] ? ["Now finish the sentence: who, and why?", `Not the message yet. For example: ${STARTS[start].text}${STARTS[start].like}`, FIRST[2]] : FIRST;
  if (part === "hello") return ["How did it go? Tell the new AI friend", "For example: he laughed. we are fine again", "how it went"];
  if (part === "listen") return ["Tell the AI friend what you can't tell them", "Take your time. Nobody else gets it", "take your time"];
  const like = exampleFor(question, told);
  return ["Your answer to the AI friend", [`Nothing is sent${name && ` to ${name}`}`, like && `For example: ${like}`].filter(Boolean).join(". "), "your answer"];
}
