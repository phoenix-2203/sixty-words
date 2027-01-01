// The first line of the next friend. He has read the letter, so he begins with the person.
// The page can show it at once, and the server counts the same words.

const MANY = / and \p{L}+$|(?:parents|sisters|brothers|aunts|aunties|uncles|sons|daughters|nieces|nephews|bosses|kids|children|siblings|cousins|friends|colleagues|co.?workers|neighbou?rs|flatmates|roommates|housemates|teachers|classmates|students|nurses|doctors|clients|customers|tenants|in.laws)$/iu;

/** "your parents" are, "Femi" is. */
export const areMany = (label) => MANY.test(label);

/** Every letter says who to ask about: "Please ask how their brother is." Null if this one doesn't. */
export const whoIn = (letter) => /\bask how (.{1,60}?) (?:is|are)(?=[\s,.]|$)/iu.exec(String(letter ?? ""))?.[1].replace(/^their /iu, "your ") ?? null;

/** @param {{label: string}} who  for example { label: "your brother" } */
export const hello = ({ label }) => `How ${areMany(label) ? "are" : "is"} ${label}?`;
