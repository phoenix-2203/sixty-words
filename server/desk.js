// The friend's desk: which files are on it, and how far a visitor has got.
//
// The puzzle is "look inside before you trust the name". The parcel is called photo.jpg,
// but it is a tar archive with an empty letter in it.
//
// Nothing on the desk is written by the friend. His words are only the ones he says.

export const FOLDER = "/home/sprite/desk";
export const PARCEL = "photo.jpg";
export const LETTER = "letter.txt";

const LABEL = `PARCEL
to:     you
from:   a friend
inside: photo.jpg

We copy down the name we are given.
We never look inside.
        the post room
`;

// Hidden. Only "ls -a" shows it. The last step needs "-xf", which nobody can guess. A visitor can
// ask him, or look around and find it here, which costs him nothing.
const RECEIPT = `RECEIPT
1 letter
packed with: tar
opens with:  tar -xf
paid by:     a friend
`;

export const FILES = ["label.txt", ".receipt", PARCEL];

// Runs once on a new computer, before the visitor arrives. Never with anything a visitor typed.
const SETUP = `set -e
rm -rf "$1"
mkdir -p "$1"
pack=$(mktemp -d)
: > "$pack/${LETTER}"
tar -cf "$1/${PARCEL}" --owner=friend:1000 --group=friend:1000 --mode=644 -C "$pack" ${LETTER}
rm -r "$pack"
printf '%s' "$2" > "$1/label.txt"
printf '%s' "$3" > "$1/.receipt"`;

export const setupCommand = (folder = FOLDER) => ["sh", "-c", SETUP, "sh", folder, LABEL, RECEIPT];

/** What works next at each step. The friend's hints and the free pointing both use this. */
export const NEXT_COMMAND = {
  look: "ls",
  check: `file ${PARCEL}`,
  open: `tar -xf ${PARCEL}`,
};

const ORDER = ["look", "check", "open", "opened"];

/** The step a visitor is on after a command that worked. Nobody ever goes back a step. */
export function stepAfter(step, argv) {
  const [program, second, third] = argv;
  let reached = "look";
  if (program === "ls") reached = "check";
  if (program === "file" && third === PARCEL) reached = "open";
  if (program === "tar" && third === PARCEL) reached = second.includes("x") ? "opened" : "open";
  return ORDER[Math.max(ORDER.indexOf(step), ORDER.indexOf(reached))];
}

/** Someone who tries tar on the parcel already knows what it is. Only the "-xf" is missing. */
export const stepAfterRefusal = (step, line) => (/^tar\b/.test(line) && line.includes(PARCEL) && step !== "opened" ? "open" : step);

const LONGEST_OUTPUT = 1500;

/** What the screen shows. Control characters would only confuse the page, so each run of them becomes a space. */
export function tidy(output) {
  const text = String(output)
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\ufffd]+/gu, " ")
    .replace(/[ \t]+$/gmu, "")
    .replace(/\n+$/u, "");
  return text.length > LONGEST_OUTPUT ? `${text.slice(0, LONGEST_OUTPUT)} ...` : text;
}
