#!/usr/bin/env bash
set -euo pipefail

if [ $# -lt 1 ]; then
  echo "usage: scripts/smoke-deployed.sh <base-url>" >&2
  exit 2
fi

base="$1"
curl_opts=(-fsS --max-time 20 --retry 3 --retry-delay 5)

fail() {
  echo "$1" >&2
  exit 1
}

page="$(curl "${curl_opts[@]}" "$base")" || fail "cannot fetch $base"

meta="$(grep -oE '<meta name="build" content="[^"]+">' <<<"$page" || true)"
[ -n "$meta" ] || fail "no build meta in $base"
sha="$(sed -E 's/.*content="([^"]+)".*/\1/' <<<"$meta")"

mixed="$(grep -oE '\./v/[^/"]+/' <<<"$page" | grep -vxF "./v/$sha/" || true)"
[ -z "$mixed" ] || fail "page mixes builds: expected $sha, found $mixed"

sw="$(curl "${curl_opts[@]}" "$base"sw.js)" || fail "not served: sw.js"
grep -qF "const BUILD = \"$sha\";" <<<"$sw" || fail "sw.js is not build $sha"
curl "${curl_opts[@]}" -o /dev/null "${base}manifest.webmanifest" || fail "not served: manifest.webmanifest"

refs="$(grep -oE '(src|href)="\./[^"]*"|"\./vendor/[^"]*"' <<<"$page" \
  | sed -E 's/^((src|href)=)?"\.\///; s/"$//' | sort -u || true)"
while IFS= read -r ref; do
  curl "${curl_opts[@]}" -o /dev/null "$base$ref" || fail "not served: $ref"
done <<<"$refs"

echo "smoke ok $sha"
