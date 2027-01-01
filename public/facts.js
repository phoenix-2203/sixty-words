// One true sentence for the message that you are about to send. People are mostly too afraid of the answer,
// and there are studies that show it. The page says it, not the AI friend, so it costs him no words.
//
// Plain code picks the one that fits, from what you have told him. If nothing else fits, it is the one about worries.

/** What you could be afraid of, what was found, and where. */
export const FACTS = {
  ask: ["Afraid of a no?", "In experiments, people who asked for help heard yes far more often than they had expected.", "https://pubmed.ncbi.nlm.nih.gov/18605856/"],
  no: ["Afraid to let them down?", "In experiments, a no to an invitation was taken better than people had feared.", "https://www.apa.org/news/press/releases/2023/12/say-no-invitation"],
  clear: ["Afraid that a no hurts?", "In experiments, a clear no hurt for a shorter time than no answer at all.", "https://en.unimib.it/node/3988"],
  thanks: ["Afraid that it's awkward?", "In experiments, a thank-you letter made people happier than its writer had expected, and it felt less awkward to them.", "https://pubmed.ncbi.nlm.nih.gov/29949445/"],
  miss: ["Afraid that it's weird after so long?", "In experiments, people were happier to hear from somebody than the writer had expected.", "https://www.apa.org/news/press/releases/2022/07/friends-enjoy-being-reached"],
  hello: ["Is it worth a message?", "In experiments, people were happier to hear from somebody than the writer had expected.", "https://www.apa.org/news/press/releases/2022/07/friends-enjoy-being-reached"],
  sorry: ["Afraid to say sorry?", "In experiments, saying sorry felt less bad than people had expected.", "https://www.jbs.cam.ac.uk/insight/2014/the-art-of-apologising"],
  honest: ["Afraid to be honest?", "In experiments, honest talks went better, and hurt less, than people had expected.", "https://news.uchicago.edu/story/people-can-afford-be-more-honest-they-think"],
  worst: ["Afraid of the worst?", "In a study, people who worry a lot wrote their worries down. 91 of 100 did not come true.", "https://pmc.ncbi.nlm.nih.gov/articles/PMC7233480"],
};

const KINDS = [
  ["clear", /\b(?:propos(?:al|als|ed|es|ing)|asked me out|ask(?:s|ing)? me out|(?:wants?|wanted) to (?:marry|date|be with) me|reject\w*|(?:likes?|loves?) me (?:but|and i don'?t)|(?:don'?t|do not|didn'?t) (?:like|love|feel) (?:him|her|them|the same|it) ?(?:back|that way|the same)?|only (?:see|like) (?:you|him|her|them) as a friend|just friends|break(?:ing)? up|end (?:it|things|the relationship)|say no to (?:him|her|them|a (?:guy|man|boy|girl|woman|friend)))\b/iu],
  ["honest", /\b(?:quit|resign|leave|leaving) (?:my|the|this|our) (?:job|work|team|company|band|choir|group|church|class)\b/iu],
  ["ask", /\b(?:(?:he|she|they|who|client|customer|tenant|cousin|friend|brother|sister|uncle|boss) (?:has |still )*(?:never|has ?n'?t|have ?n'?t|did ?n'?t|not) (?:\p{L}+ )?pa(?:id|y)|(?:he|she|they) borrowed|my money|owes? me|pays? me|lend me|(?:i|have|had) lent|lent (?:him|her|them)|borrowed my|borrowed\b.{0,40}\bfrom me|(?:want|need|get|have) my [\p{L}\s]{2,24} back|a favou?r|ask(?:ing)? (?:my )?\p{L}+ (?:if|for(?! (?:his |her )?forgiv)|to(?! forgiv))|help me (?:with|to|find|get|move)|a raise|a loan)\b/iu],
  ["no", /\b(?:say no|(?:can'?t|cannot|won'?t) (?:be|come|make it|work|go|do it|join|attend)|not coming|cancel\w*|turn (?:him|her|them) down|invitation|invited me)\b/iu],
  ["thanks", /\b(?:thank\w*|grateful|gratitude|appreciat\w*|raised me|never told (?:him|her|them) (?:what|how much)|like a (?:mum|mom|mother|dad|father|brother|sister) to me|(?:was|were) (?:always )?there for me|(?:did|done) so much for me|believed in me|because of (?:him|her|them))\b/iu],
  ["honest", /\b(?:i (?:still )?owe(?!.{1,24}\b(?:apology|thank\p{L}*|explanation|answer|visit|call)\b)|i borrowed|lied(?! to me)|lying|the truth|confess\w*)\b/iu], // before "sorry": the money is what it is about
  ["miss", /\b(?:(?:i|really) miss|miss (?:him|her|them|you|my|our|the)|(?:ha(?:ve|s) ?n'?t|not|never) (?:really )?(?:talk(?:ed)?|spoken|called|texted|seen|wrote|written|replied|answered|visited)|(?:not|never) (?:visiting|calling|writing|replying)|lost touch|(?:just )?stopped (?:talking|calling)|drifted apart|fell out|since (?:he|she|they) moved|(?:it'?s|its) been (?:a |so |too )?(?:long|\p{L}+ (?:years?|months?))|after so long)\b/iu],
  ["sorry", /\b(?:sorry|apolog\w*|forgiveness|i (?:hurt|insulted|embarrassed|disappointed|ignored|let) (?:my|him|her|them)|my fault|forgive|shouted|yelled|(?:we|i) (?:had a )?(?:fight|fought|argued)|(?:horrible|terrible|mean|nasty|bad|stupid) things)\b/iu],
  ["hello", /\b(?:say (?:hi|hello)|turn(?:s|ed|ing) \d+|congratulat\w*|happy birthday|merry christmas|happy new year|good news|i (?:got|was|am|'m) (?:just )?(?:promoted|accepted|engaged|hired)|i got (?:a|the|my) (?:job|promotion|visa|degree|scholarship|place)|i (?:passed|graduated))\b/iu],
  ["honest", /\b(?:t(?:ell|elling|old) my (?:\p{L}+ ){1,3}?(?:that|the truth|about|i|i'm|im|i've|he|she|they)\b|admit|i love|i like (?:him|her|them|you)|asham\w*|quit\w*|resign\w*|i(?:'?m| am) leaving|i (?:failed|broke (?!up\b)|forgot)|tell (?:him|her|them) that|telling (?:him|her|them))\b/iu],
  ["hello", /\b(?:merry christmas|happy (?:new year|birthday|holidays|easter|anniversary)|birthday|congratulat\w*|how are you|i (?:got the|have a new) job|i passed|good news|invite (?:him|her|them|my|all)|a party)\b/iu],
];

/** @param {string[]} typed  @returns {[string, string, string] | null} the fear, the sentence, and the address of the study */
export function factFor(typed) {
  const all = typed.join("\n").replace(/[’`]/gu, "'");
  if (!all.trim()) return null;
  return FACTS[KINDS.find(([, about]) => about.test(all))?.[0] ?? "worst"];
}
