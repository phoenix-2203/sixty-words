"""Test 1, LETTER, round 2. Throwaway code. Runs inside the sixty-front Sprite.

The model never sees what the visitor typed. It gets only what he would know
about the person: that they asked, what they answered, and when it went quiet.

  python3 letters2.py check
  python3 letters2.py show
  python3 letters2.py practice MODEL LEVEL     8 letters for the practice visitors
  python3 letters2.py run MODEL LEVEL out.json 8 letters for the real test visitors
"""
import json
import os
import re
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.environ.get("ROUND1", os.path.dirname(HERE)))
import letter as r1  # word counting and the Gemini call are the same as in round 1

QUESTION = "Who helped you once?"
MAX_RETRIES = 3
AT_ONCE = int(os.environ.get("AT_ONCE", "4"))

CASES = {
    "answered": """WHAT THIS PERSON GAVE HIM
He asked them who helped them once, and they told him. Begin from what the answer shows about them: how they said it, what they chose to tell, what they left out. Do not say any of it back to them: not the person they named, not what happened, not even in other words. They know what they said. Let it change what he says instead.
If the answer hurts, he does not say he is sorry, he does not look for a good side, and he does not try to mend it. He lets them see that he heard it, and he stays level.""",
    "skipped": """WHAT THIS PERSON GAVE HIM
He asked them who helped them once, and they let the question go by. That is all right with him. If he mentions it, it is in passing, with no complaint and no guess about why. What he does have of them is that they let him help.""",
    "never": """WHAT THIS PERSON GAVE HIM
Nothing. They never asked him for anything, so he never spoke to them. All he had was the sound of somebody typing. He is sorry he never got to know them, and he says so straight out. He does not say what they did. He does not guess who they are. He does not hint that they should have asked. In this letter only, he may say that he heard typing.""",
}

NUMBERS = "two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|forty|fifty|sixty|hundred|thousand"
BANNED = {
    "computer talk": r"\b(ls|cat|tar|xf|files?|folders?|director(?:y|ies)|commands?|terminal|archive|code|click(?:ed)?|cursor|log|note\.txt)\b|\w\.\w|`|(?<!\w)-\w",
    "typing": r"\b(typ(?:e|ed|es|ing)|keys?|keyboard)\b",
    "times or counts": rf"\d|\b({NUMBERS}|twice|thrice|minutes?|seconds?|hours?)\b",
    "words you banned": r"\b(folks?|people often|i am finished|i'm finished|finished|button|pressed)\b",
    "pointing out a mistake": r"\b(mistakes?|mistaken|wrong|errors?|fail(?:ed|ure)?)\b",
    "advice": r"\b(should|remember|make sure|don't forget|do not forget)\b",
}


def spent(v):
    n = 0
    for e in v["events"]:
        if "hint" in e:
            n += r1.count_words(e["hint"])
            if e.get("question"):
                n += r1.count_words(QUESTION)
    return n


def case(v):
    if not any("hint" in e for e in v["events"]):
        return "never"
    return "answered" if any("answer" in e for e in v["events"]) else "skipped"


def full_log(v):
    """The whole session, for people to read. The model does not get this."""
    out, left = [], r1.SIXTY
    last = None
    for e in v["events"]:
        now = r1.seconds(e["t"])
        if last is not None and now - last >= 120:
            out.append(f"          (nothing for {r1.span(now - last)})")
        last = now
        if "hint" in e:
            left -= r1.count_words(e["hint"])
            out.append(f"{e['t']}  visitor asks him for help")
            out.append(f"          hint: {e['hint']}  [{r1.count_words(e['hint'])} words]")
            if e.get("question"):
                left -= r1.count_words(QUESTION)
                out.append(f"          he also asks: {QUESTION}  [{r1.count_words(QUESTION)} words]")
            out.append(f"          [{left} left]")
        elif "answer" in e:
            out.append(f"{e['t']}  visitor answers (free): {e['answer']}")
        else:
            out.append(f"{e['t']}  visitor types: {e['typed']}")
            out.append(f"          screen: {e['screen']}")
    out.append(f"Words left: {left}")
    return "\n".join(out)


def what_he_knows(v):
    """All the model is told about this visitor."""
    out = ["Somebody sat down at the computer."]
    kind, asked_at, asked_before = case(v), None, False
    if kind == "never":
        out.append("He could hear typing from the next room. It would stop for a while and then start again."
                   if any(r1.seconds(b["t"]) - r1.seconds(a["t"]) >= 120 for a, b in zip(v["events"], v["events"][1:]))
                   else "He could hear typing from the next room.")
        out.append("They never asked him for anything, so the two of them never spoke.")
    for e in v["events"]:
        if "hint" in e:
            if not asked_before:
                out.append(f"They asked him for help. He helped, and he asked them: {QUESTION}")
                if kind == "skipped":
                    out.append("They did not answer that. They went on with what they were doing.")
                asked_at, asked_before = r1.seconds(e["t"]), True
            else:
                out.append("Later they asked him for help again, and he helped.")
        elif "answer" in e:
            wait = r1.seconds(e["t"]) - asked_at
            how = "They answered right away" if wait <= 20 else "They were quiet for a long while, and then they answered" if wait >= 90 else "They answered"
            out.append(f'{how}: "{e["answer"]}"')
    out.append("The parcel is open now, and they are about to read this.")
    return "\n".join(out)


def problems(text, v):
    """What the code can check. Whether it is a good letter is for a person to say."""
    found = []
    n = r1.count_words(text)
    if n != v["words_left"]:
        off = n - v["words_left"]
        found.append(f"it has {n} words and must have exactly {v['words_left']}, so {'cut ' + str(off) if off > 0 else 'add ' + str(-off)}")
    low = text.lower().replace("\u2019", "'")
    for name, pattern in BANNED.items():
        if name == "typing" and case(v) == "never":
            continue
        hits = sorted({m.group(0) for m in re.finditer(pattern, low)})
        if hits:
            found.append(f"not allowed ({name}): {', '.join(hits)}")
    hits = [w for w in v["answer_words"] if re.search(rf"\b{re.escape(w)}\b", low)]
    if hits:
        found.append(f"it says their answer back to them: {', '.join(hits)}")
    return found


def check(data):
    assert r1.count_words(QUESTION) == 4
    for v in data["practice"] + data["visitors"]:
        assert r1.SIXTY - spent(v) == v["words_left"], (v["id"], "words left should be", r1.SIXTY - spent(v))
        hints = [e for e in v["events"] if "hint" in e]
        assert all(r1.count_words(e["hint"]) <= r1.MAX_HINT for e in hints), v["id"]
        assert [bool(e.get("question")) for e in hints] == [i == 0 for i in range(len(hints))], v["id"]


def write(base, voice, v, level):
    n = v["words_left"]
    system = open(os.path.join(HERE, f"voice_{voice}.txt")).read().replace("{N}", str(n)).replace("{CASE}", CASES[case(v)])
    contents = [{"role": "user", "parts": [{"text": "WHAT HE KNOWS ABOUT THIS PERSON\n\n" + what_he_knows(v)}]}]
    tries = []
    for _ in range(1 + MAX_RETRIES):
        text, content, info = r1.call(base, system, contents, level)
        info.update(words=r1.count_words(text), problems=problems(text, v), text=text)
        tries.append(info)
        print(f"voice {voice} {v['id']} target {n}: {info['words']} words, {info['seconds']} s, {info['problems'] or 'ok'}", flush=True)
        if not info["problems"]:
            break
        contents = contents + [content, {"role": "user", "parts": [{"text":
            "The code found: " + "; ".join(info["problems"]) + f". Say it again so that it has exactly {n} words and none of that. "
            "Keep what is good. Do not pad it. Send only what he says."}]}]
    return {"voice": voice, "visitor": v["id"], "kind": v["kind"], "target": n, "passed": not tries[-1]["problems"],
            "retries": len(tries) - 1, "letter": tries[-1]["text"], "tries": tries}


def main():
    data = json.load(open(os.path.join(HERE, "visitors.json")))
    check(data)
    mode = sys.argv[1]
    if mode == "check":
        print("consistent:", ", ".join(f"{v['id']}={v['words_left']}" for v in data["visitors"]))
        return
    if mode == "show":
        for v in data["visitors"]:
            print(f"--- {v['id']}: {v['kind']}\n{full_log(v)}\n\nWhat the model was told:\n{what_he_knows(v)}\n")
        return
    r1.MODEL, level = sys.argv[2], sys.argv[3]
    r1.MAX_SERVICE_RETRIES = int(os.environ.get("SERVICE_RETRIES", r1.MAX_SERVICE_RETRIES))
    group = data["practice"] if mode == "practice" else data["visitors"]
    if mode == "practice" and os.environ.get("ONLY"):
        group = [v for v in group if v["id"] in os.environ["ONLY"].split(",")]
    out = sys.argv[4] if mode == "run" else None
    base = r1.gateway()
    now = lambda: time.strftime("%Y-%m-%d %H:%M:%S UTC", time.gmtime())
    saved = json.load(open(out)) if out and os.path.exists(out) else {"started": now(), "model": r1.MODEL, "thinking": level, "results": []}
    assert saved["model"] == r1.MODEL, "one model for all 8"
    done, lock = {(r["voice"], r["visitor"]) for r in saved["results"]}, threading.Lock()

    def job(item):
        voice, v = item
        try:
            r = write(base, voice, v, level)
        except Exception as err:
            print(f"voice {voice} {v['id']} not finished: {str(err)[:200]}", flush=True)
            return
        with lock:
            saved["results"].append(r)
            saved["results"].sort(key=lambda x: (x["visitor"], x["voice"]))
            saved["finished"] = now()
            if out:
                json.dump(saved, open(out, "w"), indent=1, ensure_ascii=False)

    with ThreadPoolExecutor(AT_ONCE) as pool:
        list(pool.map(job, [(voice, v) for v in group for voice in ("1", "2") if (voice, v["id"]) not in done]))
    for r in saved["results"]:
        print(f"\n[{r['visitor']} {r['kind']}, voice {r['voice']}, {r['target']} words, {'ok' if r['passed'] else 'NOT OK'}, {r['retries']} retries]\n{r['letter']}")
    print(f"\n{len(saved['results'])} of {2 * len(group)} letters, {now()}")


if __name__ == "__main__":
    main()
