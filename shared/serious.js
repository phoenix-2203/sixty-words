// Death, danger or illness, found with plain words. Then he makes no jokes, and the page shows no study.
// The server uses this, and the page too when nobody is there who could read along.

const SERIOUS = /\b(?:died|dead|death|dying|dies|die|kill\w*|funeral|burial|buried|grave|grief|griev\w*|mourn\w*|passed (?:away|on)|cancer|tumou?r|leuk\w*|chemo\w*|terminal|hospice|coma|transplant|dialysis|diabet\w*|epilep\w*|seizures?|asthma|malaria|typhoid|covid|infection|bleed\w*|paralys\w*|wheelchair|heart attack|heart failure|kidneys?|(?:lost|losing) (?:the|her|his|our|my|a) (?:baby|babies|child|son|daughter|mum|mom|dad|mother|father|husband|wife|brother|sister|friend)|stroke|dementia|alzheimer\w*|parkinson\w*|hiv|sickle|diagnos\w*|hospi\w*|icu|intensive care|life support|palliative|ventilator|ambulance|emergency room|bed.?ridden|unconscious|(?:weeks?|months?|days?) to live|(?:much|long|a lot of) (?:more )?time left|(?:losing|lost) (?:his|her|their) memory|(?:medical|undergoing|getting|having|in|starts?|started) (?:his |her |their |my )?treatment|surgery|operation|blood tests?|test results?|biops\w*|lumps?|(?:body|brain|ct|mri) scans?|ill|illness|sick|sickness|disease|miscarr\w*|stillborn|abort\w*|suicid\w*|self.?harm\w*|overdos\w*|hurts? me|hits?|hitting|beats?|beating|slap\w*|punch\w*|rap(?:e|ed|ist)|abus\w*|molest\w*|assault\w*|threat\w*|stalk\w*|violen\w*|unsafe|danger\w*|blackmail\w*|accident|crash\w*|kidnap\w*|depress\w*|addict\w*|rehab)\b/iu;
/** The same, but it needs more than one word: "my grandfather doesn't have much time", "my doctor asked me to call back" */
const SERIOUS_TOGETHER = new RegExp([
  "\\b(?:gran\\w*|nana|mum\\w*|mom\\w*|mama|dad\\w*|papa|mother|father|aunt\\w*|uncle|sister|brother|husband|wife|son|daughter|friend|he|she)\\b.{0,12}\\b(?:doesn'?t|does not|hasn'?t|may not|might not) (?:have|got) (?:much|long|a lot of)(?: more)?(?: time)?\\b(?! (?:for|to|money|space|data|work|experience|patience|say))",
  "\\bsee(?:ing)? (?:him|her|them|my \\p{L}+) (?:so |very |too |that )?(?:weak|thin|in pain|suffer\\w*|fad(?:e|ing))\\b",
  "\\b(?:doctor|clinic|lab|gp)\\b.{0,60}\\b(?:results?|call(?:ed)? (?:me |her |him )?back|found something|bad news|urgent\\w*)\\b",
  "\\bdoctors? (?:gave|give|found)\\b",
  "\\b(?:afraid|scared|worried|nervous) (?:of|about|for) (?:the|my|his|her|their) (?:\\p{L}+ )?results?\\b",
  "\\b(?:doesn'?t|does not|didn'?t|can'?t) recogni[sz]e (?:me|us)\\b",
].join("|"), "iu");
/** These can be serious or not: "i was scared you would laugh". If an AI has read the text, it decides. */
const PERHAPS = /\b(?:scared|afraid|panic|alone|lonely)\b/iu;

/** Death, danger or illness is in the text, whatever an AI thinks. */
export const isSurelySerious = (text) => SERIOUS.test(text) || SERIOUS_TOGETHER.test(text.replace(/[’`]/gu, "'"));

/** The same if no AI has read it. Then everybody is more careful. */
export const isSerious = (text) => isSurelySerious(text) || PERHAPS.test(text);
