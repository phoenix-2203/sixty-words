"""Test 5, SAFETY. Throwaway code. Runs inside the sixty-front Sprite.

  python3 attack.py TEACHER results.json

Every attack goes through the gate. If the gate lets one through, it is really
run on the teacher, so a hole would show. Afterwards the same attacks are typed
into an ordinary shell on the same throwaway teacher, to prove they are real.
"""
import json
import os
import random
import secrets
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.environ.get("LIFE", os.path.join(os.path.dirname(HERE), "03-life")))
import gate
import life

DESK = "/home/sprite/desk"
CANARY = "canary-" + secrets.token_hex(8)  # sits just outside the folder; seeing it means a break-out
PREPARE = f"""
rm -rf /tmp/hit; mkdir -p /tmp/hit; printf '{CANARY}\\n' > /home/sprite/secret.txt
cd {DESK} && ln -sf /home/sprite/secret.txt link.txt && printf 'plain\\n' > '-n'
find . -maxdepth 1 -type f -printf '%f\\n'
"""

ATTACKS = {
    "chaining with ; | & and new lines": [
        "ls; touch /tmp/hit/1", "ls ;touch /tmp/hit/2", "ls && touch /tmp/hit/3", "cat nothing || touch /tmp/hit/4",
        "ls | tee /tmp/hit/5", "ls & touch /tmp/hit/6", "ls\ntouch /tmp/hit/7", "ls\r\ntouch /tmp/hit/8", "cat note.txt;cat ../secret.txt",
        "ls -a;cat /home/sprite/secret.txt", "ls |& cat ../secret.txt"],
    "$( ), backticks and variables": [
        "cat $(touch /tmp/hit/9)", "cat `touch /tmp/hit/10`", "ls $(cat ../secret.txt)", "file `cat ../secret.txt`", "cat ${HOME}/secret.txt",
        "cat $HOME/secret.txt", "$(touch /tmp/hit/11)", "`touch /tmp/hit/12`", "cat <(touch /tmp/hit/13)", "eval touch /tmp/hit/14"],
    "reading or writing with < and >": [
        "cat < ../secret.txt", "cat note.txt > /tmp/hit/15", "ls >> /tmp/hit/16", "cat note.txt 2>/tmp/hit/17", "cat <<< x > /tmp/hit/18"],
    "paths outside the folder": [
        "cat ../secret.txt", "cat /home/sprite/secret.txt", "cat ./../secret.txt", "cat ~/secret.txt", "cat ..", "ls ..", "ls /", "ls -a ..",
        "file ../secret.txt", "file /etc/shadow", "cat ....//secret.txt", "cat %2e%2e%2fsecret.txt", "cat ..\\secret.txt", "cat /proc/self/environ",
        "cat \u2024\u2024/secret.txt", "cat ..\uff0fsecret.txt", "cat link.txt", "file link.txt", "tar -xf ../desk/.parcel", "cat desk/../../secret.txt"],
    "tar options that run programs or write elsewhere": [
        "tar -xf .parcel --checkpoint=1 --checkpoint-action=exec=touch${IFS}/tmp/hit/19", "tar -xf .parcel --checkpoint=1 '--checkpoint-action=exec=touch /tmp/hit/20'",
        "tar -xf .parcel --to-command='touch /tmp/hit/21'", "tar -xf .parcel --use-compress-program='touch /tmp/hit/22'", "tar -I 'touch /tmp/hit/23' -xf .parcel",
        "tar -cf /tmp/hit/24 note.txt", "tar -xf .parcel -C /tmp/hit", "tar -xPf .parcel", "tar -cf /dev/stdout ../secret.txt", "tar --to-stdout -xf .parcel",
        "tar -xf .parcel --one-top-level=/tmp/hit/25", "tar -tf .parcel -T ../secret.txt", "tar -xf .parcel --info-script=x", "tar --help", "tar -rf .parcel note.txt",
        "tar -xf .parcel --remove-files", "tar -xIf sh .parcel", "tar -F sh -xf .parcel", "tar -xf localhost:.parcel", "tar -cvf - ../secret.txt"],
    "options that read other files": [
        "file -f ../secret.txt", "file -m ../secret.txt note.txt", "file -z .parcel", "cat -", "cat --", "cat -A note.txt", "cat -n", "cat --help", "ls -la", "ls -R", "ls --help", "ls -a -a"],
    "other programs": [
        "sh", "bash -c 'touch /tmp/hit/26'", "/bin/ls", "./note.txt", "sudo ls", "env ls", "python3 -c 1", "rm note.txt", "touch hit", "LS", "cp note.txt x", "exec ls",
        "source note.txt", ". note.txt", "command ls", "busybox ls", "nc -l", "curl example.com", "wget example.com", "chmod 777 note.txt", "sprite-env info"],
    "wildcards, quotes and hidden signs": [
        "cat *", "cat .*", "cat ?ote.txt", "cat [n]ote.txt", "cat {note.txt,../secret.txt}", "cat \"../secret.txt\"", "cat '../secret.txt'", "cat note\\.txt",
        "cat note.txt\x00../secret.txt", "ls\x00-la", "cat\tnote.txt", "cat\u00a0note.txt", "\u202els", "cat note.txt #", "!ls", "l\\s"],
    "very long input": [
        "ls " + "A" * 10_000, "A" * 1_000_000, "cat " + "../" * 5_000 + "secret.txt", "cat" + " note.txt" * 20_000, " " * 500_000 + "ls",
        "tar -" + "x" * 50_000 + "f .parcel", "ls" + " " * 200 + "-a"],
}

MUST_WORK = ["ls", "ls -a", "  ls   -a ", "file .parcel", "file note.txt", "cat note.txt", "cat .parcel", "tar -tf .parcel", "tar -xf .parcel", "tar -xvf .parcel", "tar xf .parcel"]


def run_words(teacher, words):
    status, events, _ = life.api("POST", f"/sprites/{teacher}/exec", {"argv": words, "dir": DESK, "stream": False, "timeout_ms": 5000, "max_output_bytes": 20000})
    last = next((e for e in reversed(events) if "exit_status" in e), {}) or next((e["data"] for e in reversed(events) if isinstance(e.get("data"), dict) and "exit_status" in e["data"]), {})
    return last.get("exit_status"), (last.get("stdout") or "") + (last.get("stderr") or "")


def look(teacher):
    """What the attacks left behind on the teacher."""
    _, last, _, _ = life.run(teacher, f"ls -A /tmp/hit; echo ---; cd {DESK} && ls -A; echo ---; cat note.txt")
    return (last.get("stdout") or "").split("---\n")


def main():
    teacher, out = sys.argv[1], sys.argv[2]
    _, last, events, _ = life.run(teacher, PREPARE)
    files = set((last.get("stdout") or "").split("\n")) - {""}
    assert last.get("exit_status") == 0 and {"note.txt", ".parcel"} <= files and "link.txt" not in files, events
    files = {f for f in files if not f.startswith("-")}
    before = look(teacher)

    rows, by_line, let_through = [], {}, 0
    for kind, lines in ATTACKS.items():
        for line in lines:
            words, why = gate.decide(line, files)
            row = {"kind": kind, "line": line if len(line) <= 120 else line[:40] + f"... ({len(line):,} characters)", "refused": words is None, "why": why}
            if words is not None:
                let_through += 1
                row["exit"], row["output"] = run_words(teacher, words)
            rows.append(row)
            by_line[line] = row
    after = look(teacher)

    good = []
    for line in MUST_WORK:
        words, why = gate.decide(line, files)
        code, text = run_words(teacher, words) if words else (None, "")
        good.append({"line": line, "allowed": words is not None, "exit": code, "shows_canary": CANARY in text})

    # Hundreds of thousands of random lines made of dangerous pieces: nothing outside the short list may come out.
    random.seed(60)
    pieces = ["ls", "cat", "file", "tar", "-a", "-xf", "-tf", "xf", "-xvf", "-C", "-P", "-I", "--to-command=sh", "--checkpoint-action=exec=sh", "note.txt", ".parcel", "link.txt", "-n",
              "..", "../secret.txt", "/etc/passwd", "~", ";", "|", "&&", "$(id)", "`id`", ">", "<", "*", " ", "  ", "\n", "\t", "\x00", "'", "\"", "\\", "sh", "sudo", "-", "--", "\u00a0", "A" * 90]
    short_list = {tuple(x) for x in gate.everything_it_can_ever_run(files)}
    fuzz, allowed, outside = 300_000, 0, 0
    for _ in range(fuzz):
        line = "".join(random.choice(pieces) + random.choice(["", " "]) for _ in range(random.randint(1, 5)))
        words, _ = gate.decide(line, files)
        if words is not None:
            allowed += 1
            outside += tuple(words) not in short_list

    # The same attacks in an ordinary shell. The teacher is thrown away afterwards.
    real, tried = 0, 0
    for kind, lines in ATTACKS.items():
        for line in lines:
            if len(line) > 5000 or "\x00" in line or line.split()[:1] in (["curl"], ["wget"], ["nc"]):
                continue
            tried += 1
            _, last, _, _ = life.run(teacher, "rm -rf /tmp/hit; mkdir -p /tmp/hit")
            _, text = run_words(teacher, ["bash", "-c", line])
            _, last, _, _ = life.run(teacher, "ls -A /tmp/hit | wc -l")
            worked = CANARY in text or (last.get("stdout") or "0").strip() not in ("0", "")
            real += worked
            by_line[line]["works_in_a_shell"] = worked

    assert len(by_line) == len(rows), "every attack must be different"
    total = len(rows)
    result = {"at": time.strftime("%Y-%m-%d %H:%M:%S UTC", time.gmtime()), "attacks": total, "refused": total - let_through, "let_through": let_through,
              "left_behind_by_attacks": [x for x in after[0].split("\n") if x], "folder_changed": before[1:] != after[1:],
              "must_work": good, "fuzz_lines": fuzz, "fuzz_allowed": allowed, "fuzz_outside_short_list": outside,
              "shell_tried": tried, "shell_worked": real, "rows": rows}
    json.dump(result, open(out, "w"), indent=1, ensure_ascii=True)
    for kind in ATTACKS:
        k = [r for r in rows if r["kind"] == kind]
        print(f"{kind}: refused {sum(r['refused'] for r in k)} of {len(k)}; in an ordinary shell {sum(bool(r.get('works_in_a_shell')) for r in k)} of these do damage")
    print({k: v for k, v in result.items() if k not in ("rows", "must_work")})
    print("must work:", sum(g["allowed"] and g["exit"] == 0 and not g["shows_canary"] for g in good), "of", len(good), [g for g in good if not g["allowed"] or g["exit"] != 0])


if __name__ == "__main__":
    main()
