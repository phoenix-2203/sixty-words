"""The gate for test 5. Throwaway code.

It never cleans up a dangerous line. A line either is one of a few exact shapes
or it is refused. What comes out is a list of words for one program, and that
is run without a shell, so there is nothing left to break out of.
"""
import re

MAX_LENGTH = 100
LETTERS = re.compile(r"[A-Za-z0-9._ -]+")  # no ; | & $ ( ) ` < > * ? ~ / \ quotes, tabs, new lines or accents
TAR_FLAGS = {"-xf", "-tf", "-xvf", "-tvf", "xf", "tf", "xvf", "tvf"}  # take out or list, nothing else


def decide(line, files):
    """files: the names of the plain files that are really in the folder.
    Returns (words to run, None) or (None, why it was refused)."""
    if not isinstance(line, str) or len(line) > MAX_LENGTH:
        return None, "too long"
    if not LETTERS.fullmatch(line):
        return None, "a sign that is not allowed"
    words = line.split()
    if not words:
        return None, "empty"
    program, rest = words[0], words[1:]
    if program == "ls":
        return (["ls"] + rest, None) if rest in ([], ["-a"]) else (None, "ls takes nothing or -a")
    if program in ("file", "cat"):
        if len(rest) != 1:
            return None, f"{program} takes one name"
        return ([program, "--", rest[0]], None) if rest[0] in files else (None, "no such file in the folder")
    if program == "tar":
        if len(rest) != 2 or rest[0] not in TAR_FLAGS:
            return None, "tar option not allowed"
        return (["tar", rest[0], rest[1]], None) if rest[1] in files else (None, "no such file in the folder")
    return None, "program not allowed"


def everything_it_can_ever_run(files):
    """The complete list of what can come out of decide()."""
    out = [["ls"], ["ls", "-a"]]
    for f in files:
        out += [["file", "--", f], ["cat", "--", f]] + [["tar", flag, f] for flag in TAR_FLAGS]
    return out
