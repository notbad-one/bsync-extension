#!/usr/bin/env bash
set -euo pipefail

bun install --frozen-lockfile
bun run tools:versions
bun run compile
bun test
bun run zip
bun run validate:artifact -- chrome
bun run zip:firefox
bun run validate:artifact -- firefox
bun run lint:firefox

version=$(jq -er .version package.json)
base="bsync-$version"
rebuild=$(mktemp -d)
trap 'rm -rf "$rebuild"' EXIT
unzip -q ".output/$base-sources.zip" -d "$rebuild/source"
unzip -q ".output/$base-firefox.zip" -d "$rebuild/submitted"
(
  cd "$rebuild/source"
  set -a
  # The source archive records only public build inputs.
  # shellcheck disable=SC1091
  . ./BUILD_ENVIRONMENT.txt
  set +a
  bun install --frozen-lockfile
  bun run compile
  bun run build:firefox
  diff -qr "$rebuild/submitted" .output/firefox-mv3
)
(cd .output && sha256sum "$base-chrome.zip" "$base-firefox.zip" "$base-sources.zip" > SHA256SUMS)
