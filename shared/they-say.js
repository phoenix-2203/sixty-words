// "she will say i don't respect her": what somebody is afraid of comes out of that person's window as if she had said it:
// "you don't respect me". Plain code, and only for the picture: what they typed stands on the page as they typed it.

const SAY = /^\W*(?:that )?(?:he|she|they|it|people)(?:['’](?:ll|d)|\s+(?:will|would|might|may|could|can|go))?\s+(?:just |probably |only |always )?(?:says?|tells? me|replies|reply|answers?)(?: that| to)?[\s,:“"]+/iu;
/** From their side: "i" is "you", and "her" is "me". */
const ROUND = { i: "you", "i'm": "you're", im: "you're", "i've": "you've", ive: "you've", "i'll": "you'll", "i'd": "you'd", am: "are", me: "you", my: "your", mine: "yours", myself: "yourself", he: "i", she: "i", they: "i", him: "me", them: "me", his: "my", their: "my" };
/** "that they need me there": she would say "i need you there". But "that she will be angry" is nothing that she says. */
const AS_SAID = /^that (?:he|she|they) (?:needs?|wants?|trust(?:s|ed)?|never|always|don'?t|doesn'?t|can'?t|has|have|paid|told|gave|thought|expected)\b/iu;
const A_VERB = { is: "am", was: "was", has: "have", does: "do", "doesn't": "don't", doesnt: "dont", "isn't": "am not", "hasn't": "haven't", are: "am", were: "was", needs: "need", wants: "want", trusts: "trust" };
const LONGEST = 34; // characters that fit on the small card

const turn = (text) => {
  const words = text.split(/\s+/u);
  let sure = true, they = false;
  const turned = words.map((word, i) => {
    const small = word.toLowerCase().replace(/[’`]/gu, "'").replace(/[.,!?]+$/u, ""), end = word.slice(small.length);
    const after = they;
    they = ["he", "she", "they"].includes(small);
    if (after) return (Object.hasOwn(A_VERB, small) ? A_VERB[small] : /[^s]s$/u.test(small) ? (sure = false, word) : word.slice(0, small.length)) + end;
    if (small === "was" && /^i$/iu.test(words[i - 1] ?? "")) return `were${end}`;
    if (small === "her") return (words[i + 1] && !end ? "my" : "me") + end;
    if (/^(?:he|she|they)'/u.test(small)) sure = false; // "she's" can be "i am" or "i have"
    return Object.hasOwn(ROUND, small) ? ROUND[small] + end : word;
  });
  return sure ? turned.join(" ") : "";
};

/**
 * @param {string} words  their answer
 * @param {string} asked  his question before it
 * @returns {string}  what that person could say, or "" if it isn't clear or too long for a small card
 */
export function theySay(words, asked) {
  const worst = /^What's the worst/u.test(asked);
  if (!worst && !(/^What stops you/u.test(asked) && SAY.test(words))) return "";
  const text = words.replace(/\s+/gu, " ").trim();
  const said = SAY.test(text) ? turn(text.replace(SAY, "")) : AS_SAID.test(text) ? turn(text.replace(/^that /iu, "")) : /\b(?:he|she|they|him|her|them|his|their)\b/iu.test(text) ? "" : text.replace(/^that /iu, "");
  const clean = said.replace(/["”]+$/u, "").trim();
  return clean.length <= LONGEST ? clean : "";
}
