#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
npm run build
folder=$(mktemp -d)
mkdir -p "$folder"/{build,release,node_modules,src}
cp -r build/www "$folder/build/"
cp -r node_modules/ws node_modules/cannon-es "$folder/node_modules/"
# Include both glibc and Alpine builds for x86-64 Pterodactyl hosts.
mkdir -p "$folder/node_modules/@ngrok"
cp -r node_modules/@ngrok/ngrok "$folder/node_modules/@ngrok/"
for libc in gnu musl; do
  dep="@ngrok/ngrok-linux-x64-$libc"
  modules=node_modules
  if [ ! -d "$modules/$dep" ]; then
    temp="$folder/deps-$libc"
    mkdir "$temp"
    cp package.json package-lock.json "$temp/"
    npm ci --prefix "$temp" --omit=dev --include=optional --ignore-scripts --os=linux --cpu=x64 --libc="$libc"
    modules="$temp/node_modules"
  fi
  cp -r "$modules/$dep" "$folder/node_modules/@ngrok/"
done
cp server.js online.json "$folder/"
cp src/{game,rooms,online,tunnel}.js "$folder/src/"
cp README.md LICENSE .env.example "$folder/"
node --input-type=module -e "import {readFileSync} from 'node:fs';const {name,version,engines,type,dependencies:d}=JSON.parse(readFileSync('package.json'));console.log(JSON.stringify({name,version,type,engines,private:true,scripts:{start:'node server.js',ngrok:'node server.js --ngrok'},dependencies:{'cannon-es':d['cannon-es'],ws:d.ws,'@ngrok/ngrok':d['@ngrok/ngrok']}},null,2))" > "$folder/package.json"
dest="$PWD/release/ApexRush-server.zip"
(cd "$folder" && zip -q -r game.zip server.js online.json package.json src node_modules build release README.md LICENSE .env.example)
bytes=$(stat -c %s "$folder/game.zip")
echo "Server ZIP $bytes bytes"
if [ "$bytes" -ge 100000000 ]; then echo "Server ZIP exceeds the 100 MB panel limit" >&2; exit 1; fi
mv "$folder/game.zip"  "$dest"
unzip -tq "$dest"
