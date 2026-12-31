#!/bin/sh
# Puts the version that is on GitHub onto the server. A restart ends every visit,
# so it waits until both places are free, and then until the new pages are really served.
# Needs the Fly CLI, signed in as the owner. No key or token is in this repo.
set -e
fly sprites exec -s sixty-front -o personal --no-stdin -- sh -lc '
  set -e
  free() { curl -sf localhost:8080/api/status | grep -q "\"free\":2"; }
  for i in $(seq 1 30); do free && break; echo "somebody is here, waiting"; sleep 20; done
  free
  cd ~/app
  git pull -q --ff-only
  sprite-env service register http --port 8080 --protocol http -- "$(mise which node)" /home/sprite/app/server/main.js > /dev/null
  old=$(pgrep -f app/server/main.js | head -1)
  sprite-env services restart http > /dev/null
  new() { pid=$(pgrep -f app/server/main.js | head -1); test -n "$pid" && test "$pid" != "$old" && curl -sf localhost:8080/app.js | cmp -s - public/app.js; }
  for i in $(seq 1 40); do new && break; sleep 0.5; done
  new
  echo "running: $(git log --oneline -1)"
  curl -sf localhost:8080/api/status && echo'
