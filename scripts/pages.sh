#!/usr/bin/env bash
# Publish only the static export. Multiplayer remains on the configured server.
set -euo pipefail
cd "$(dirname "$0")/.."
npm run build
dir=$(mktemp -d)
cp -r build/www/. "$dir/"
touch "$dir/.nojekyll"
sed -i 's|src="/_next/|src="./_next/|g' "$dir/index.html"
git fetch origin main
args=()
if git ls-remote --exit-code origin refs/heads/gh-pages >/dev/null; then
  git fetch origin gh-pages
  args+=(-p "$(git rev-parse FETCH_HEAD)")
fi
export GIT_INDEX_FILE="$dir.index"
tree=$(git --work-tree="$dir" add -f --all && git write-tree)
commit=$(git commit-tree "$tree" "${args[@]}" -m 'Publish Apex Rush web client')
git push origin "$commit:refs/heads/gh-pages"
