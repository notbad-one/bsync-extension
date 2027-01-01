#!/usr/bin/env bash
set -euo pipefail

# The caller checks out the selected release tag with full history.
version=$(jq -er .version package.json)
[[ "$TAG" == "v$version" && "$TAG" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] ||
  { echo "::error::Select the matching vX.Y.Z release tag."; exit 1; }
git merge-base --is-ancestor HEAD origin/main ||
  { echo "::error::Release commit is not on main."; exit 1; }
test "$(git rev-parse "refs/tags/$TAG^{commit}")" = "$(git rev-parse HEAD)"

bun scripts/release-public-config.ts export
gh release download "$TAG" --dir .output --pattern "bsync-$version-*.zip" --pattern SHA256SUMS
(cd .output && sha256sum -c SHA256SUMS)
echo "version=$version" >> "$GITHUB_OUTPUT"
