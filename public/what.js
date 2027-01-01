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
  [/^What stops you/u, "i'm afraid of the answer"],
  [/^What's the worst/u, "no, not now"],
  [/^And then you say/u, "ok. i just wanted you to know"],
  [/would you be angry\?$/u, "no, i'd be happy"],
  [/^For how long/u, "maybe a day"],
  [/^If it was you/u, "yes, i would"],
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
  [/asked me out|propos(?:al|ed)|date me|marry me|likes? me\b/iu, "i like you, but only as a friend"],
  [/\b(?:i|we) (?:still )?owe\b|\bi borrowed\b|\bpay (?:him|her|them|it) back\b|\bmy debt\b/iu, "sorry, i can pay half of it now"],
  [/\bmy money\b|\bowes? me\b|\bpay me\b|\bi lent\b|\bborrowed\b.{0,40}\bfrom me\b/iu, "can you send me half of it this week?"],
  [/\bcrush\b|ask (?:him|her|them) out|on a date/iu, "do you want to get a coffee with me?"],
  [/\bmistake\b|\bi (?:broke|lost|ruined|forgot|stole|took|deleted)\b/iu, "it was me. i'm sorry"],
  [/sorry|apologi[sz]|my fault|shouted|horrible|i lied|snapp|i was (?:so )?(?:mean|rude)/iu, "sorry for what i said that night"],
  [/thank|grateful|help(?:ed|s)? me|raised me|never (?:told|said)|let me stay|paid for|was (?:always )?there for me/iu, "thank you for picking me up that night"],
  [/\bask (?:him|her|them|my|the)\b|\bfees\b|\ba (?:loan|raise|favou?r)\b/iu, "can you help me with something?"],
  [/\breturn\b|give (?:it|me|my .{2,20}) back|still has my/iu, "can i have it back?"],
  [/\bi love\b|mean(?:s|t)? (?:a lot |so much )?to me|proud of/iu, "you mean a lot to me"],
  [/\b(?:day|days|time|week) off\b/iu, "can i have friday off?"],
  [/\bkeeps\b|\b(?:he|she|they|who|people) (?:keep|always)\b|to stop\b|too much\b|makes? fun|gossip|eats|too loud|noise|barks|smok|jokes?\b/iu, "please don't do that any more"],
  [/new year|christmas|birthday|congrat|wish (?:him|her|them|my)/iu, "happy new year! how is the family?"],
  [/quit|resign|new job|leaving/iu, "i found something new"],
  [/can'?t|cannot|say no|don'?t want/iu, "i can't do it this week"],
  [/\bmiss\b|moved|called|talk|years|months/iu, "i think about you a lot"],
];
export const exampleFor = (question = "", told = "") => (/^What would you say/u.test(question)
  ? SAYS.find(([about]) => about.test(told))?.[1] ?? "i wanted to tell you this for a while"
  : ANSWERS.find(([begins]) => begins.test(question))?.[1] ?? "");

const FIRST = ["First, just tell the AI friend: who is it for, and what happened?", "Not the message yet. For example: my aunt let me stay with her for a year, and i never said thank you", "who, and what happened"];

/**
 * The line above the box, a smaller one below it, and what stands in the box as long as it is empty.
 * Never just "him" for the AI friend: the person that it is about is often a "him" too.
 * @param {string} part  first, hello, talk or listen
 * @param {{question?: string, told?: string, start?: string, name?: string, more?: boolean}} now  his last line, what you have told him, the easy start, the person, and if something new begins
 */
export function what(part, { question = "", told = "", start = "", name = "", more = false } = {}) {
  if (part === "first" || more) return STARTS[start] ? ["Now finish the sentence: who, and why?", `Not the message yet. For example: ${STARTS[start].text}${STARTS[start].like}`, FIRST[2]] : FIRST;
  if (part === "hello") return ["How did it go? Tell the new AI friend", "For example: we laughed. we are fine again", "how it went"];
  if (part === "listen") return ["Tell the AI friend what you can't tell them", "Take your time. Nobody else gets it", "take your time"];
  const like = exampleFor(question, told);
  return ["Your answer to the AI friend", [`Nothing is sent${name && ` to ${name}`}`, like && `For example: ${like}`].filter(Boolean).join(". "), "your answer"];
}
