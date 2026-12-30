#!/bin/sh
# Puts the version that is on GitHub onto the server. A restart ends every play,
# so it waits until both desks are free.
# Needs the Fly CLI, signed in as the owner. No key or token is in this repo.
set -e
fly sprites exec -s sixty-front -o personal --no-stdin -- sh -lc '
  set -e
  free() { curl -sf localhost:8080/api/status | grep -q "\"free\":2"; }
  for i in $(seq 1 30); do free && break; echo "someone is at a desk, waiting"; sleep 20; done
  free
  cd ~/app
  git pull -q --ff-only
  echo "version: $(git log --oneline -1)"
  sprite-env service register http --port 8080 --protocol http -- "$(mise which node)" /home/sprite/app/server/main.js > /dev/null
  sprite-env services restart http > /dev/null
  sleep 2
  curl -sf localhost:8080/api/status && echo'
