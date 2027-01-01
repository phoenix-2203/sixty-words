#!/bin/sh
# Runs on the server, twice an hour, as a Sprites automation. On 1 January Fly.io had stopped the server completely,
# and when a visitor woke it, our program was not started again: seven minutes of "service_unreachable".
# So this looks if the page answers, and if not, it registers and starts the program once more.
ok() { curl -sf -m 5 localhost:8080/api/status > /dev/null; }
for i in 1 2 3; do ok && exit 0; sleep 2; done
node=$(ls -d /usr/local/share/mise/installs/node/*/bin/node | tail -1)
/.sprite/bin/sprite-env service register http --port 8080 --protocol http -- "$node" /home/sprite/app/server/main.js > /dev/null
/.sprite/bin/sprite-env services start http > /dev/null
for i in 1 2 3 4 5 6 7 8 9 10; do ok && echo "started again" && exit 0; sleep 1; done
echo "still no answer"; exit 1
