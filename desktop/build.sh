#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
npm run build
mkdir -p release
cp desktop/main.go build/launcher.go
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 "${GO:-go}" build -trimpath -ldflags='-s -w -H=windowsgui' -o build/launcher.exe build/launcher.go
node desktop/icon.mjs
file release/ApexRush.exe
