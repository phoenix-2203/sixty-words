// Decides what a visitor may run on the friend's computer.
//
// A line is one of a few exact shapes or it is refused. Nothing is cleaned up or repaired.
// What comes out is a list of words for one program, run without a shell, so there is
// nothing to break out of.

const MAX_LENGTH = 100;
const PLAIN = /^[A-Za-z0-9._ -]+$/; // no ; | & $ ( ) ` < > * ? ~ / \ quotes, tabs, new lines or accents
const TAR_FLAGS = new Set(["-xf", "-tf", "-xvf", "-tvf", "xf", "tf", "xvf", "tvf"]); // take out or list, nothing else

const refuse = (refused) => ({ refused });
const allow = (...argv) => ({ argv });

/**
 * @param {unknown} line   what the visitor typed
 * @param {Set<string>} files   the plain files that are really in the folder
 * @returns {{argv: string[]} | {refused: string}}
 */
export function readLine(line, files) {
  if (typeof line !== "string" || line.length > MAX_LENGTH) return refuse("too-long");
  if (line.trim() === "") return refuse("empty");
  if (!PLAIN.test(line)) return refuse("sign");

  const [program, ...rest] = line.split(" ").filter(Boolean);
  switch (program) {
    case "ls":
      if (rest.length === 0) return allow("ls");
      return rest.length === 1 && rest[0] === "-a" ? allow("ls", "-a") : refuse("ls");
    case "file":
    case "cat":
      if (rest.length !== 1) return refuse("one-name");
      return files.has(rest[0]) ? allow(program, "--", rest[0]) : refuse("no-file");
    case "tar":
      if (rest.length !== 2 || !TAR_FLAGS.has(rest[0])) return refuse("tar");
      return files.has(rest[1]) ? allow("tar", rest[0], rest[1]) : refuse("no-file");
    default:
      return refuse("program");
  }
}

/** Every command that can ever come out of readLine for these files. The tests compare against it. */
export function everythingAllowed(files) {
  const all = [["ls"], ["ls", "-a"]];
  for (const name of files) {
    all.push(["file", "--", name], ["cat", "--", name]);
    for (const flag of TAR_FLAGS) all.push(["tar", flag, name]);
  }
  return all;
}
