#!/usr/bin/env bash
set -euo pipefail

if [ $# -lt 1 ]; then
  echo "usage: scripts/release-check.sh <tag> [<main-ref>]" >&2
  exit 2
fi

tag="$1"
main_ref="${2:-origin/main}"
final_re='^v[0-9]+\.[0-9]+\.[0-9]+$'
rc_re='^v[0-9]+\.[0-9]+\.[0-9]+-rc\.[0-9]+$'

fail() {
  echo "$1" >&2
  exit 1
}

if ! git rev-parse -q --verify "refs/tags/$tag" >/dev/null; then
  fail "tag $tag does not exist"
fi

if [[ "$tag" =~ $final_re ]]; then
  tag_commit="$(git rev-parse "$tag^{commit}")"
  main_commits="$(git rev-list --first-parent "$main_ref")"
  if grep -qx "$tag_commit" <<<"$main_commits"; then
    echo "deploy"
    exit 0
  fi
  fail "tag $tag is not on $main_ref"
fi

if [[ "$tag" =~ $rc_re ]]; then
  echo "no-deploy"
  exit 0
fi

fail "tag $tag is not a release tag (vX.Y.Z or vX.Y.Z-rc.N)"
