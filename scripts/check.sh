#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

mode="${1:---fast}"
case "$mode" in
  --fast | --full) ;;
  *)
    echo "usage: scripts/check.sh [--fast|--full]" >&2
    exit 2
    ;;
esac

node --test "tests/unit/**/*.test.js" "tests/physics/**/*.test.js"
node scripts/guards/run.mjs .

if [ "$mode" = "--full" ]; then
  export BUILD_SHA="${BUILD_SHA:-$(git rev-parse --short=12 HEAD 2>/dev/null || echo 000000000000)}"
  node scripts/build.mjs dist
  npx --no-install playwright test "${@:2}"
fi
