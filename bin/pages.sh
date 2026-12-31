#!/bin/sh
# Puts the free copy of the page on GitHub Pages (the branch gh-pages). It costs nothing and needs no server.
set -e
cd "$(dirname "$0")/.."
folder=$(mktemp -d)
node bin/copy.js "$folder"
version=$(git log -1 --format=%h)
cd "$folder"
git init -q -b gh-pages
git add -A
git -c user.name="$(git -C "$OLDPWD" log -1 --format=%an)" -c user.email="$(git -C "$OLDPWD" log -1 --format=%ae)" commit -q -m "A copy of the page, made from $version"
git push -q --force "$(git -C "$OLDPWD" remote get-url origin)" gh-pages
rm -rf "$folder"
echo "the copy is on the branch gh-pages: $version"
