"""Test 2, HINT. Throwaway code. Runs inside the sixty-front Sprite.

  python3 hint.py cases.json results-run3.json          the 20 used for tuning
  python3 hint.py cases-new.json results-new.json       the 20 unseen ones, the real test
"""
import json
import os
import re
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.environ.get("ROUND1", os.path.join(os.path.dirname(HERE), "01-letter")))
import letter as r1  # word counting and the Gemini call are the same as in test 1

MODEL, LEVEL = "gemini-3.5-flash-lite", "minimal"
LIMIT = 8
ASK_AGAIN = 2  # when Google's filter blocks a harmless reply, ask the same thing again
SECONDS_BETWEEN = 4.5  # the free tier allows 15 requests a minute
# Words that would tell the visitor they did badly. The code only flags them, a person still reads all 20.
SHAMING = r"\b(wrong|mistake|mistyped|error|typo|forgot|forget|missed|missing|careful|silly|simply|simple|easy|obvious|obviously|should|already told|pay attention)\b"


def main():
    stages = json.load(open(os.path.join(HERE, "cases.json")))["stages"]
    data = json.load(open(os.path.join(HERE, sys.argv[1])))
    system = open(os.path.join(HERE, "prompt.txt")).read()
    base = r1.gateway()
    r1.MODEL = MODEL
    started, rows = time.strftime("%Y-%m-%d %H:%M:%S UTC", time.gmtime()), []
    for c in data["cases"]:
        stage = stages[c["stage"]]
        ask = (f"What they know so far: {stage['known']}\nWhat they typed last: {c['typed']}\n"
               f"What the screen said: {c['screen']}\nWhat works next: {stage['next']}\nWhat that does: {stage['does']}")
        start = time.time()
        blocked = []
        for _ in range(1 + ASK_AGAIN):
            text, _, info = r1.call(base, system, [{"role": "user", "parts": [{"text": ask}]}], LEVEL)
            if text:
                break
            blocked.append(info["finish"])
        by_model = bool(text)
        text = text or stage["prewritten"]
        n = r1.count_words(text)
        rows.append({**c, "hint": text, "by_model": by_model, "whole_command": stage["next"] in text, "words": n, "inside_limit": 0 < n <= LIMIT,
                     "flagged": sorted({m.group(0).lower() for m in re.finditer(SHAMING, text, re.I)}),
                     "seconds": info["seconds"], "input_tokens": info["input_tokens"],
                     "output_tokens": info["output_tokens"], "thinking_tokens": info["thinking_tokens"],
                     "service_problems": info["service_problems"], "blocked": blocked, "model": info["model"]})
        print(f"{c['id']:2d}. {c['typed']:22s} -> {text}  [{n} words, {info['seconds']} s]{'  OVER' if n > LIMIT else ''}{f'  blocked {len(blocked)}x' if blocked else ''}{'' if by_model else '  PREWRITTEN'} {rows[-1]['flagged'] or ''}", flush=True)
        json.dump({"started": started, "finished": time.strftime("%Y-%m-%d %H:%M:%S UTC", time.gmtime()),
                   "model": MODEL, "thinking": LEVEL, "results": rows}, open(sys.argv[2], "w"), indent=1, ensure_ascii=False)
        time.sleep(max(0, SECONDS_BETWEEN - (time.time() - start)))
    print(f"by the model and inside the limit: {sum(r['by_model'] and r['inside_limit'] for r in rows)} of {len(rows)}; "
          f"prewritten: {sum(not r['by_model'] for r in rows)}; gives the right whole command: {sum(r['whole_command'] for r in rows)}; "
          f"flagged words: {sum(bool(r['flagged']) for r in rows)}; blocked replies: {sum(len(r['blocked']) for r in rows)}")


if __name__ == "__main__":
    main()
