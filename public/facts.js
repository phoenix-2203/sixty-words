// One true sentence for the message that you are about to send. People are mostly too afraid of the answer,
// and there are experiments that show it. The page says it, not the AI friend, so it costs him no words.
//
// Plain code picks the one that fits, from what you have told him. If none fits, there is none.

/** What you could be afraid of, what was found, and where. */
export const FACTS = {
  ask: ["Afraid of a no?", "people who asked for help heard yes far more often than they had expected.", "https://pubmed.ncbi.nlm.nih.gov/18605856/"],
  no: ["Afraid to let them down?", "a no to an invitation was taken better than people had feared.", "https://www.apa.org/news/press/releases/2023/12/say-no-invitation"],
  thanks: ["Afraid that it's awkward?", "a thank-you letter made people happier than its writer had expected, and it felt less awkward to them.", "https://pubmed.ncbi.nlm.nih.gov/29949445/"],
  miss: ["Afraid that it's weird after so long?", "people were happier to hear from somebody than the writer had expected.", "https://www.apa.org/news/press/releases/2022/07/friends-enjoy-being-reached"],
  hello: ["Is it worth a message?", "people were happier to hear from somebody than the writer had expected.", "https://www.apa.org/news/press/releases/2022/07/friends-enjoy-being-reached"],
  honest: ["Afraid to be honest?", "honest talks went better, and hurt less, than people had expected.", "https://news.uchicago.edu/story/people-can-afford-be-more-honest-they-think"],
};

const KINDS = [
  ["ask", /\b(?:my money|owes? me|pays? me|lend me|lent (?:him|her|them)|borrowed my|(?:want|need|get|have) my [\p{L}\s]{2,24} back|a favou?r|ask (?:him|her|them|my \p{L}+) (?:for|to)|help me (?:with|to|find|get|move))\b/iu],
  ["no", /\b(?:say no|(?:can'?t|cannot|won'?t) (?:come|make it|work|go|do it|join|attend)|not coming|cancel\w*|turn (?:him|her|them) down|invitation|invited me)\b/iu],
  ["thanks", /\b(?:thank\w*|grateful|appreciat\w*)\b/iu],
  ["miss", /\b(?:(?:i|really) miss|miss (?:him|her|them|you|my|our|the)|(?:have ?n'?t|not|never) (?:really )?(?:talk(?:ed)?|spoken|called|texted|seen)|lost touch|stopped (?:talking|calling)|since (?:he|she|they) moved|(?:it'?s|its) been (?:a |so |too )?(?:long|\p{L}+ (?:years?|months?))|after so long)\b/iu],
  ["honest", /\b(?:sorry|apologi[sz]\w*|i (?:still )?owe|lied|lying|the truth|confess\w*|my fault|admit|i love|asham\w*|quit\w*|resign\w*|i(?:'?m| am) leaving|i (?:failed|broke (?!up\b)|forgot))\b/iu],
  ["hello", /\b(?:merry christmas|happy (?:new year|birthday|holidays|easter|anniversary)|birthday|congratulat\w*|how are you)\b/iu],
];

/** @param {string[]} typed  @returns {[string, string] | null} the sentence, and the address of the study */
export function factFor(typed) {
  const all = typed.join("\n").replace(/[’`]/gu, "'");
  const kind = KINDS.find(([, about]) => about.test(all))?.[0];
  return kind ? FACTS[kind] : null;
}
