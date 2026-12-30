// What a model may never put into his letter. The code reads every letter before a visitor does.
// These lists can't tell if a letter is good. They stop the things that would break it.

import { whole } from "./fit.js";

const NEVER = {
  "computer words": /\b(ls|tar|xf|files?|folders?|commands?|terminal|keyboards?|typ(e|ed|es|ing)|screens?|computers?|laptops?|software|programs?|websites?|servers?|robots?|ai|cod(e|es|ing)|click(ed|s)?)\b/giu,
  "numbers or his word count": /\d+|\bsixty\b|\bwords? left\b/giu,
  "how they answered": /\b((the way|when) you (say|said|put|wrote|answered|told)|how you (say|said|put|wrote|answered|told)|you (joked|laughed|skipped|didn't|did not|never|barely|hardly|answered|could have|should)|jok(e|es|ed|ing)|silen(ce|t)|your (answer|reply|silence|joke|words)|(the|that|my) question)\b/giu,
  "a lesson or a card": /\b(remember|don't forget|never forget|make sure|should|you'll be (fine|okay|ok|alright)|for a reason|better place|(stay|be) strong|stronger|keep going|you've got this|proud of you|one day at a time|cherish|treasure|journey|memories|in (your|our) hearts?|lives? on|heals?|kindness|life (is|has|goes|will|can)|in life|the world|we all|everyone|everybody|people (who|like|often|always|usually|never|will|can|forget|come|leave)|a person|what matters|little things|small things|here for you|always be)\b/giu,
  "signs that nobody writes by hand": /[—–;:*_"“”#<>{}|]/gu,
};

const wordsOf = (text) => new Set((text ?? "").toLowerCase().match(/[\p{L}\p{N}]+/gu));

/** Why he may not send this letter, or null if he may. Words that the visitor used themselves are allowed. */
export function problemWithLetter(letter, answer) {
  const text = whole(letter)?.replace(/’/gu, "'");
  if (!text) return "brackets that make no sense";
  const theirs = wordsOf(answer);
  for (const [problem, pattern] of Object.entries(NEVER)) {
    const found = text.match(pattern) ?? [];
    if (found.some((match) => !theirs.has(match.toLowerCase()))) return problem;
  }
  return null;
}
