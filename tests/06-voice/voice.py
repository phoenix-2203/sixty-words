"""Test 6, VOICE. Throwaway code. Runs inside the sixty-front Sprite.

  python3 voice.py MODEL "the line" out.mp3

Every call is charged to the Deepgram credit, so this makes exactly one call
and refuses to run if the recording already exists. No key is used here: the
Fly connector adds it on Fly's side.
"""
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request


def main():
    model, line, out = sys.argv[1:4]
    if os.path.exists(out):
        raise SystemExit("already recorded, not calling again")
    found = json.loads(subprocess.check_output(["sprite-env", "connectors", "find", "deepgram"]))
    assert found["match"] == "connected"
    url = f"{found['connector']['gateway_base_url']}/v1/speak?model={model}&encoding=mp3"
    req = urllib.request.Request(url, data=json.dumps({"text": line}).encode(), headers={"Content-Type": "application/json"}, method="POST")
    start = time.monotonic()
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            first = r.read(1)
            first_byte = time.monotonic() - start
            audio = first + r.read()
            total = time.monotonic() - start
            headers = {k.lower(): v for k, v in r.headers.items()}
    except urllib.error.HTTPError as err:
        raise SystemExit(f"refused: {err.code} {err.read().decode(errors='replace')[:300]}")
    open(out, "wb").write(audio)
    print(json.dumps({"at": time.strftime("%Y-%m-%d %H:%M:%S UTC", time.gmtime()), "model": headers.get("dg-model-name", model), "line": line,
                      "characters_sent": len(line), "characters_billed": headers.get("dg-char-count"), "first_byte_s": round(first_byte, 3),
                      "total_s": round(total, 3), "bytes": len(audio), "type": headers.get("content-type")}))


if __name__ == "__main__":
    main()
