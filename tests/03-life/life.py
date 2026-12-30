"""Test 3, LIFE. Throwaway code. Runs inside the sixty-front Sprite.

It uses only sixty-front's own narrow token, which can touch nothing but Sprites
named teacher-*. The token is read from a private file and never printed.

  python3 life.py base                 make teacher-1, put a parcel on it, checkpoint it
  python3 life.py cycles out.json 3    10 times: create a teacher from the checkpoint, use it, delete it.
                                       They are numbered from 3. Run 1 used teacher-2 every time.
  python3 life.py scratch out.json 24  3 times: the same without a checkpoint, on a temporary disk
"""
import json
import os
import sys
import time
import urllib.error
import urllib.request

API = "https://api.sprites.dev/v1"
TOKEN = open(os.path.expanduser("~/.teacher-token")).read().strip()
BASE, CHECKPOINT = "teacher-1", "ready"
CYCLES = 10
SECONDS_BETWEEN_CREATES = 7  # the free plan allows 10 creations a minute

SETUP = r"""
set -e
mkdir -p ~/desk ~/web /tmp/p
printf 'There is a parcel on this computer. It is for you.\n' > ~/desk/note.txt
printf 'This is a test letter, not a real one.\n' > /tmp/p/letter.txt
tar -cf ~/desk/.parcel -C /tmp/p letter.txt
printf '<!doctype html><title>teacher</title><p>The teacher is here. This is a test page.</p>\n' > ~/web/index.html
sprite-env service register http --port 8080 --protocol http -- python3 -m http.server 8080 --directory /home/sprite/web
file ~/desk/.parcel
"""


def api(method, path, body=None, timeout=120):
    """Returns (status, parsed events or object, seconds). Never raises on an HTTP error."""
    req = urllib.request.Request(API + path, method=method, data=json.dumps(body).encode() if body is not None else None,
                                 headers={"Authorization": "Bearer " + TOKEN, "Sprites-Api-Version": "2026-12-01",
                                          "Content-Type": "application/json"})
    start = time.monotonic()
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            status, raw = r.status, r.read().decode()
    except urllib.error.HTTPError as err:
        status, raw = err.code, err.read().decode(errors="replace")
    took = time.monotonic() - start
    events = []
    for line in raw.splitlines():
        try:
            events.append(json.loads(line))
        except ValueError:
            pass
    if not events and raw.strip():
        try:
            events = [json.loads(raw)]
        except ValueError:
            events = [{"raw": raw[:300]}]
    return status, events, round(took, 3)


def run(name, command, timeout_ms=60000):
    status, events, took = api("POST", f"/sprites/{name}/exec", {"command": command, "stream": False, "timeout_ms": timeout_ms})
    last = next((e for e in reversed(events) if "exit_status" in e or "exit_status" in (e.get("data") or {} if isinstance(e.get("data"), dict) else {})), {})
    if "exit_status" not in last and isinstance(last.get("data"), dict):
        last = last["data"]
    return status, last, events, took


def base():
    status, events, took = api("GET", f"/sprites/{BASE}")
    if status == 404:
        status, events, took = api("POST", "/sprites", {"name": BASE, "config": {"max_cpus": 1, "max_ram_gb": 1}})
        print("create base:", status, took, "s", json.dumps(events[-1])[:300] if status >= 400 else "")
        if status >= 400:
            raise SystemExit(1)
    status, last, events, took = run(BASE, SETUP)
    print("set up:", status, "exit", last.get("exit_status"), took, "s", (last.get("stdout") or "").strip()[-200:], (last.get("stderr") or "").strip()[-300:])
    if last.get("exit_status") != 0:
        print(json.dumps(events)[:800])
        raise SystemExit(1)
    status, events, took = api("POST", f"/sprites/{BASE}/checkpoint", {"id": CHECKPOINT, "comment": "parcel on the desk"})
    print("checkpoint:", status, took, "s", json.dumps(events[-1])[:300])


def cycles(out, first):
    rows, last_create = [], 0.0
    started = time.strftime("%Y-%m-%d %H:%M:%S UTC", time.gmtime())
    for n in range(1, CYCLES + 1):
        time.sleep(max(0, SECONDS_BETWEEN_CREATES - (time.monotonic() - last_create)))
        last_create = time.monotonic()
        name = f"teacher-{first + n - 1}"
        row, begin = {"n": n, "name": name, "ok": False, "at": time.strftime("%H:%M:%S UTC", time.gmtime())}, time.monotonic()
        rows.append(row)
        status, events, row["create_s"] = api("POST", f"/sprites/{BASE}/fork", {"id": CHECKPOINT, "new_sprite_name": name})
        row["create_status"] = status
        made = status == 200 and not any("error" in e for e in events)
        if not made:
            row["problem"] = "create: " + json.dumps(events[-1:])[:300]
        else:
            # The command proves the copy is real: it reads the parcel that was put on teacher-1.
            status, last, events, row["command_s"] = run(name, "hostname && tar -xOf /home/sprite/desk/.parcel letter.txt")
            row["ready_after_s"] = round(time.monotonic() - begin, 3)
            row["output"] = (last.get("stdout") or "").strip()
            right = last.get("exit_status") == 0 and row["output"] == f"{name}\nThis is a test letter, not a real one."
            if not right:
                row["problem"] = "command: " + json.dumps(events[-1:])[:300]
            gone_from = time.monotonic()
            status, events, row["delete_s"] = api("DELETE", f"/sprites/{name}")
            row["delete_status"] = status
            while time.monotonic() - gone_from < 60:
                status, events, _ = api("GET", f"/sprites/{name}")
                if status == 404:
                    break
                time.sleep(0.2)
            row["gone_status"], row["gone_after_s"] = status, round(time.monotonic() - gone_from, 3)
            row["ok"] = right and row["delete_status"] == 204 and status == 404
        print(json.dumps(row), flush=True)
        json.dump({"started": started, "finished": time.strftime("%Y-%m-%d %H:%M:%S UTC", time.gmtime()), "results": rows},
                  open(out, "w"), indent=1)
    print(f"{sum(r['ok'] for r in rows)} of {CYCLES} worked")


def scratch(out, first):
    rows = []
    for n in range(3):
        name, begin = f"teacher-{first + n}", time.monotonic()
        status, events, create = api("POST", "/sprites", {"name": name, "config": {"max_cpus": 1, "max_ram_gb": 1, "ephemeral_disk": True}})
        row = {"name": name, "create_status": status, "create_s": create}
        rows.append(row)
        if status >= 400:
            row["problem"] = json.dumps(events[-1:])[:300]
        else:
            status, last, events, row["set_up_s"] = run(name, SETUP + "\ntar -xOf ~/desk/.parcel letter.txt")
            row["ready_after_s"] = round(time.monotonic() - begin, 3)
            row["ok"] = last.get("exit_status") == 0 and "This is a test letter" in (last.get("stdout") or "")
            row["delete_status"] = api("DELETE", f"/sprites/{name}")[0]
        print(json.dumps(row), flush=True)
        json.dump({"at": time.strftime("%Y-%m-%d %H:%M:%S UTC", time.gmtime()), "results": rows}, open(out, "w"), indent=1)
        time.sleep(SECONDS_BETWEEN_CREATES)


if __name__ == "__main__":
    if sys.argv[1] == "base":
        base()
    else:
        {"cycles": cycles, "scratch": scratch}[sys.argv[1]](sys.argv[2], int(sys.argv[3]))
