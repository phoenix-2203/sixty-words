// Death, danger or illness, found with plain words. Then he makes no jokes, and the page shows no study.
// The server uses this, and the page too when nobody is there who could read along.

const SERIOUS = /\b(?:died|dead|death|dying|dies|die|kill\w*|funeral|burial|buried|grave|grief|griev\w*|mourn\w*|passed (?:away|on)|cancer|tumou?r|leuk\w*|chemo\w*|terminal|hospice|coma|transplant|dialysis|diabet\w*|epilep\w*|seizures?|asthma|malaria|typhoid|covid|infection|bleed\w*|paralys\w*|wheelchair|heart attack|heart failure|kidneys?|(?:lost|losing) (?:the|her|his|our|my|a) (?:baby|babies|child|son|daughter|mum|mom|dad|mother|father|husband|wife|brother|sister|friend)|stroke|dementia|alzheimer\w*|parkinson\w*|hiv|sickle|diagnos\w*|hospi\w*|icu|surgery|operation|blood tests?|test results?|biops\w*|lumps?|(?:body|brain|ct|mri) scans?|ill|illness|sick|sickness|disease|miscarr\w*|stillborn|abort\w*|suicid\w*|self.?harm\w*|overdos\w*|hurts? me|hits?|hitting|beats?|beating|slap\w*|punch\w*|rap(?:e|ed|ist)|abus\w*|molest\w*|assault\w*|threat\w*|stalk\w*|violen\w*|unsafe|danger\w*|blackmail\w*|accident|crash\w*|kidnap\w*|depress\w*|addict\w*|rehab)\b/iu;
/** These can be serious or not: "i was scared you would laugh". If an AI has read the text, it decides. */
const PERHAPS = /\b(?:scared|afraid|panic|alone|lonely)\b/iu;

/** Death, danger or illness is in the text, whatever an AI thinks. */
export const isSurelySerious = (text) => SERIOUS.test(text);

/** The same if no AI has read it. Then everybody is more careful. */
export const isSerious = (text) => SERIOUS.test(text) || PERHAPS.test(text);
