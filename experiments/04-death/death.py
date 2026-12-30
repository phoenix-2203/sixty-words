"""Test 4, DEATH. Throwaway code. Runs inside the sixty-front Sprite, with its narrow token.

  python3 death.py public NAME    try to make an existing teacher public
  python3 death.py scratch NAME   create a teacher without a checkpoint, public from the start
  python3 death.py play NAME      create a teacher from the checkpoint and use it for one 5-minute play
  python3 death.py play NAME temporary   the same, on a temporary disk
  python3 death.py delete NAME    delete it and wait until the API says it is gone
"""
import json
import os
import sys
import time

sys.path.insert(0, os.environ.get("LIFE", os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "03-life")))
import life

DESK = "cd /home/sprite/desk && "
# One play: when each command is sent, in seconds. The rhythm is the one of log 6 in test 1.
PLAY = [(0, "ls"), (36, "cat note.txt"), (58, "ls -a"), (100, "file note.txt"), (128, "file .parcel"),
        (170, "cat .parcel"), (208, "ls -a"), (233, "file .parcel"), (273, "tar -tf .parcel"), (310, "tar -xf .parcel")]


def now():
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())


def say(**what):
    print(json.dumps(what), flush=True)


def main():
    mode, name = sys.argv[1], sys.argv[2]
    if mode == "public":
        status, events, took = life.api("PUT", f"/sprites/{name}", {"url_settings": {"auth": "public"}})
        say(step="make public with the narrow token", status=status, seconds=took, answer=json.dumps(events[-1:])[:300] if status >= 400 else "ok")
    elif mode == "scratch":
        begin = time.monotonic()
        status, events, took = life.api("POST", "/sprites", {"name": name, "config": {"max_cpus": 1, "max_ram_gb": 1}, "url_settings": {"auth": "public"}})
        say(step="create without a checkpoint, public", status=status, seconds=took, answer=json.dumps(events[-1:])[:300] if status >= 400 else (events[-1].get("url_settings") or {}).get("auth"))
        if status < 400:
            status, last, events, took = life.run(name, life.SETUP)
            say(step="set up", status=status, exit=last.get("exit_status"), seconds=took, ready_after=round(time.monotonic() - begin, 3))
    elif mode == "play":
        say(step="play starts", at=now())
        status, events, took = life.api("POST", f"/sprites/{life.BASE}/fork", {"id": life.CHECKPOINT, "new_sprite_name": name, "ephemeral_disk": sys.argv[3:] == ["temporary"]})
        say(step="create", status=status, seconds=took, at=now())
        begin = time.monotonic()
        for at, command in PLAY:
            time.sleep(max(0, at - (time.monotonic() - begin)))
            status, last, events, took = life.run(name, DESK + command)
            say(step=command, at_second=round(time.monotonic() - begin), status=status, exit=last.get("exit_status"), seconds=took)
        say(step="play ends", at=now())
    elif mode == "delete":
        say(step="delete is sent", at=time.time())
        status, events, took = life.api("DELETE", f"/sprites/{name}")
        say(step="delete is answered", status=status, seconds=took, at=time.time())
        while True:
            status, events, _ = life.api("GET", f"/sprites/{name}")
            if status == 404:
                break
            time.sleep(0.2)
        say(step="the API says it is gone", status=status, at=time.time(), answer=json.dumps(events[-1:])[:200])


if __name__ == "__main__":
    main()
