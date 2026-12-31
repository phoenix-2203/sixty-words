// The first line of the next friend. He has read the letter, so he begins with the person.
// The page can show it at once, and the server counts the same words.

const MANY = /(?:parents|kids|children|siblings|cousins|friends|colleagues|co.?workers|neighbou?rs|flatmates|roommates|housemates|teachers|classmates|students|in.laws)$/iu;

/** "your parents" are, "Femi" is. */
export const areMany = (label) => MANY.test(label);

/** @param {{label: string}} who  for example { label: "your brother" } */
export const hello = ({ label }) => `How ${areMany(label) ? "are" : "is"} ${label}?`;
