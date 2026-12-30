"""Test 1, LETTER. Throwaway code. Runs inside the sixty-front Sprite.

No key is used or stored here. The Sprite calls Gemini through the Fly
connector, which adds the credential on Fly's side.

  python3 letter.py check                 check the logs only, no API calls
  python3 letter.py show                  print the logs as the model sees them
  python3 letter.py practice A low P0     one letter from a practice log
  python3 letter.py run low results.json  all 16 letters

LETTER_MODEL picks the model. The first 5 letters used gemini-helium, the other
11 used gemini-4-hydrogen after Helium's free daily limit ran out.
"""
import json
import os
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
MODEL = os.environ.get("LETTER_MODEL", "gemini-4-hydrogen")
MAX_RETRIES = 3  # one first try, then up to three corrections
AT_ONCE = 4
MAX_SERVICE_RETRIES = 3  # failed calls also seem to use up the free daily quota
SIXTY = 60
MAX_HINT = 8

NEVER_ASKED = {
    "A": "This visitor never asked you for help. So the letter must also say plainly that you never got to know them. No blame in it.\n",
    "B": "- This visitor never pressed ASK HIM. He admits it straight out: he never got to know them. He is not hurt, and he does not hint that they should have asked.\n",
}


def count_words(text):
    """Split on spaces. A long dash between words separates them. Bare punctuation is not a word."""
    for dash in ("\u2014", "\u2013"):
        text = text.replace(dash, " ")
    return sum(1 for t in text.split() if any(c.isalnum() for c in t))


def seconds(t):
    h, m, s = map(int, t.split(":"))
    return h * 3600 + m * 60 + s


def span(n):
    return f"{n // 60} min {n % 60} s" if n >= 60 else f"{n} s"


def render(log):
    """The log as plain text. This is exactly what the model is given."""
    out, left, last, asks = [], SIXTY, None, 0
    for e in log["events"]:
        now = seconds(e["t"])
        if last is not None and now - last >= 120:
            out.append(f"          (nothing typed for {span(now - last)})")
        last = now
        if "hint" in e:
            n = count_words(e["hint"])
            left -= n
            asks += 1
            out.append(f"{e['t']}  visitor pressed ASK HIM")
            out.append(f"          teacher's hint: {e['hint']}  [{n} words, {left} left]")
        else:
            out.append(f"{e['t']}  visitor typed: {e['typed']}")
            out.append(f"          screen: {e['screen']}")
    total = seconds(log["events"][-1]["t"]) - seconds(log["events"][0]["t"])
    out.append("")
    out.append(f"ASK HIM pressed: {asks if asks else 'never'}{' times' if asks else ''}")
    out.append(f"Time from first command to last: {span(total)}")
    out.append(f"Words left: {left}")
    return "\n".join(out), left, asks


def check(logs):
    for log in logs:
        _, left, asks = render(log)
        assert left == log["words_left"], (log["id"], "hints leave", left, "expected", log["words_left"])
        assert (asks == 0) == (left == SIXTY), log["id"]
        for e in log["events"]:
            if "hint" in e:
                assert 0 < count_words(e["hint"]) <= MAX_HINT, (log["id"], e["hint"])
        times = [seconds(e["t"]) for e in log["events"]]
        assert times == sorted(times), (log["id"], "times out of order")


def gateway():
    found = json.loads(subprocess.check_output(["sprite-env", "connectors", "find", "gemini"]))
    assert found["match"] == "connected", found["match"]
    return found["connector"]["gateway_base_url"]


def call(base, system, contents, level):
    body = json.dumps({
        "systemInstruction": {"parts": [{"text": system}]},
        "contents": contents,
        "generationConfig": {"maxOutputTokens": 8192, **({"thinkingConfig": {"thinkingLevel": level.upper()}} if level != "none" else {})},
    }).encode()
    waits, problems = 0, []
    while True:
        req = urllib.request.Request(
            f"{base}/v1beta/models/{MODEL}:generateContent", data=body,
            headers={"Content-Type": "application/json"}, method="POST")
        start = time.time()
        try:
            with urllib.request.urlopen(req, timeout=170) as r:
                data = json.load(r)
            break
        except urllib.error.HTTPError as err:
            detail = err.read().decode(errors="replace")
            if err.code not in (429, 500, 502, 503, 504) or "PerDay" in detail or waits >= MAX_SERVICE_RETRIES:
                raise RuntimeError(f"Gemini error {err.code}: {detail[:300]}")
            problem = str(err.code)
            print(f"   {err.code} body: {detail[:160]!r}", flush=True)
        except OSError as err:  # timeouts and dropped connections
            if waits >= MAX_SERVICE_RETRIES:
                raise
            problem = type(err).__name__
        # No letter came back, so this is not one of the three word-count retries.
        waits += 1
        problems.append(problem)
        print(f"   service trouble ({problem}), trying the same request again in 15 s", flush=True)
        time.sleep(15)
    took = round(time.time() - start, 2)
    cand = data["candidates"][0]
    content = cand.get("content", {})
    text = "".join(p.get("text", "") for p in content.get("parts", []) if not p.get("thought")).strip()
    use = data.get("usageMetadata", {})
    return text, content, {
        "seconds": took,
        "input_tokens": use.get("promptTokenCount", 0),
        "output_tokens": use.get("candidatesTokenCount", 0),
        "thinking_tokens": use.get("thoughtsTokenCount", 0),
        "finish": cand.get("finishReason"),
        "model": data.get("modelVersion"),
        "service_problems": problems,
    }


def write_letter(base, which, log, level):
    text, n, asks = render(log)
    template = open(os.path.join(HERE, f"prompt_{which.lower()}.txt")).read()
    system = template.replace("{N}", str(n)).replace("{NEVER_ASKED}", NEVER_ASKED[which] if asks == 0 else "")
    contents = [{"role": "user", "parts": [{"text": "THE LOG\n\n" + text}]}]
    tries = []
    for attempt in range(1 + MAX_RETRIES):
        letter, content, info = call(base, system, contents, level)
        info["words"] = count_words(letter)
        info["text"] = letter
        tries.append(info)
        print(f"{which} {log['id']} target {n}: try {attempt + 1} gave {info['words']} words in {info['seconds']} s", flush=True)
        if info["words"] == n:
            break
        off = info["words"] - n
        fix = f"Cut {off}" if off > 0 else f"Add {-off}"
        contents = contents + [content, {"role": "user", "parts": [{"text":
            f"The code counted {info['words']} words. It must be exactly {n}. {fix} word{'s' if abs(off) != 1 else ''} "
            "and change as little else as you can. Send only the letter."}]}]
    return {"prompt": which, "log": log["id"], "target": n, "passed": tries[-1]["words"] == n,
            "retries": len(tries) - 1, "letter": tries[-1]["text"], "tries": tries}


def main():
    data = json.load(open(os.path.join(HERE, "logs.json")))
    check(data["practice"] + data["logs"])
    mode = sys.argv[1]
    if mode == "check":
        print("logs are consistent:", ", ".join(f"{l['id']}={l['words_left']}" for l in data["logs"]))
    elif mode == "show":
        for log in data["logs"]:
            print(f"--- {log['id']}\n{render(log)[0]}\n")
    elif mode == "practice":
        log = next(l for l in data["practice"] if l["id"] == sys.argv[4])
        r = write_letter(gateway(), sys.argv[2], log, sys.argv[3])
        print(json.dumps({k: r[k] for k in ("passed", "retries", "letter")}, indent=1, ensure_ascii=False))
        print([{k: t[k] for k in ("words", "seconds", "input_tokens", "output_tokens", "thinking_tokens", "finish")} for t in r["tries"]])
    elif mode == "run":
        base, level, out = gateway(), sys.argv[2], sys.argv[3]
        now = lambda: time.strftime("%Y-%m-%d %H:%M:%S UTC", time.gmtime())
        jobs = [(w, l) for w in ("A", "B") for l in data["logs"]]
        # If a run is cut off, carry on with the missing letters. A finished letter is never rewritten.
        saved = json.load(open(out)) if os.path.exists(out) else {"started": now(), "model": MODEL, "thinking": level, "results": []}
        done = {(r["prompt"], r["log"]) for r in saved["results"]}
        lock = threading.Lock()

        def job(item):
            which, log = item
            try:
                r = write_letter(base, which, log, level)
            except Exception as err:
                print(f"{which} {log['id']} not finished: {err}", flush=True)
                return
            with lock:
                saved["results"].append(r)
                saved["results"].sort(key=lambda x: (x["prompt"], x["log"]))
                saved["finished"] = now()
                json.dump(saved, open(out, "w"), indent=1, ensure_ascii=False)

        with ThreadPoolExecutor(AT_ONCE) as pool:
            list(pool.map(job, [j for j in jobs if (j[0], j[1]["id"]) not in done]))
        print(f"{len(saved['results'])} of {len(jobs)} letters done at {now()}")


if __name__ == "__main__":
    main()
