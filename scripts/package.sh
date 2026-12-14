#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
npm run build
test -f release/ApexRush.apk
folder=$(mktemp -d)
mkdir -p "$folder"/{build,release,node_modules,src}
cp -r build/www "$folder/build/"
cp -r node_modules/ws "$folder/node_modules/"
cp server.js "$folder/"
cp src/{game,rooms}.js "$folder/src/"
cp release/ApexRush.apk "$folder/release/"
cp README.md "$folder/"
node --input-type=module -e "import {readFileSync} from 'node:fs';const {name,version,engines,type,dependencies:{ws}}=JSON.parse(readFileSync('package.json'));console.log(JSON.stringify({name,version,type,engines,private:true,scripts:{start:'node server.js'},dependencies:{ws}},null,2))" > "$folder/package.json"
dest="$PWD/release/ApexRush-server.zip"
(cd "$folder" && zip -q -r game.zip server.js package.json src node_modules build release README.md)
mv "$folder/game.zip" "$dest"
unzip -tq "$dest"
