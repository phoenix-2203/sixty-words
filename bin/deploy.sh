#!/bin/sh
# Puts the version that is on GitHub onto the server.
# Needs the Fly CLI, signed in as the owner. No key or token is in this repo.
set -e
fly sprites exec -s sixty-front -o personal --no-stdin -- sh -lc '
  set -e
  cd ~/app
  git pull -q --ff-only
  echo "version: $(git log --oneline -1)"
  sprite-env service register http --port 8080 --protocol http -- "$(mise which node)" /home/sprite/app/server/main.js > /dev/null
  sprite-env services restart http > /dev/null
  sleep 2
  curl -sf localhost:8080/api/status && echo'
