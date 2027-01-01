#!/usr/bin/env bash
set -euo pipefail

manifest=package.json
fail() { echo "::error::$*" >&2; exit 1; }

# Only an explicit dispatch on main can create a version. Tag builds are read-only.
if [[ "$GITHUB_REF_TYPE" == tag ]]; then
  [[ "$BUMP" == none ]] || fail "Select bump=none on an existing tag."
  git merge-base --is-ancestor HEAD origin/main || fail "Release commit is not on main."
elif [[ "$GITHUB_REF" != refs/heads/main ]]; then
  fail "Select main or an existing release tag."
fi

case "$BUMP" in
  none) ;;
  major|minor|patch)
    bun run version:extension -- "$BUMP"
    ;;
  *) fail "Unknown version bump." ;;
esac

version=$(jq -er '.version' "$manifest")
[[ "$version" =~ ^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$ ]] || fail "Expected X.Y.Z in $manifest."
tag="v$version"
if [[ "$GITHUB_REF_TYPE" == tag ]]; then
  [[ "$GITHUB_REF_NAME" == "$tag" ]] || fail "Tag must match $manifest ($tag)."
  [[ "$(git rev-parse "refs/tags/$tag^{commit}")" == "$(git rev-parse HEAD)" ]] || fail "Tag moved."
elif git show-ref --verify --quiet "refs/tags/$tag"; then
  fail "$tag already exists. Select that tag with bump=none to retry."
fi

latest=$(git tag --sort=-v:refname | grep -E '^v[0-9]+\.[0-9]+\.[0-9]+$' | sed -n '1p' || true)
[[ -z "$latest" || "$(printf '%s\n' "$latest" "$tag" | sort -V | tail -1)" == "$tag" ]] ||
  fail "$tag is older than $latest."

if [[ "$GITHUB_REF_TYPE" == branch && "$DRY_RUN" == false ]]; then
  git add "$manifest" release-config.json
  if ! git diff --cached --quiet; then
    git -c user.name='github-actions[bot]' \
      -c user.email='41898282+github-actions[bot]@users.noreply.github.com' \
      commit -m "chore: release $tag"
  fi
  git tag "$tag"
fi

echo "version=$version" >> "$GITHUB_OUTPUT"
echo "tag=$tag" >> "$GITHUB_OUTPUT"
echo "revision=$(git rev-parse HEAD)" >> "$GITHUB_OUTPUT"
