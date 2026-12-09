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

node --test "tests/unit/**/*.test.js"
node scripts/guards/run.mjs .

if [ "$mode" = "--full" ]; then
  npx --no-install playwright test
fi
