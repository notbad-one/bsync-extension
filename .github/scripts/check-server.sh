#!/usr/bin/env bash
set -euo pipefail

# Every main push builds an image. An Actions-generated version commit instead
# has a published release at its exact SHA, since a bot push does not start CI.
repo=notbad-one/bsync-server
sha=$(gh api "repos/$repo/commits/main" --jq .sha)
for attempt in {1..20}; do
  run=$(gh api "repos/$repo/actions/workflows/sync-server-image.yml/runs?event=push&branch=main&head_sha=$sha&per_page=1" \
    --jq '.workflow_runs[0] // empty')
  if [[ -n "$run" ]]; then
    if [[ $(jq -r .status <<< "$run") == completed ]]; then
      jq -r .html_url <<< "$run"
      [[ $(jq -r .conclusion <<< "$run") == success ]] || { echo "::error::Relay build failed."; exit 1; }
      exit 0
    fi
  else
    tag=$(gh api "repos/$repo/releases?per_page=1" --jq '.[0].tag_name // empty')
    if [[ -n "$tag" && "$(gh api "repos/$repo/commits/$tag" --jq .sha)" == "$sha" ]]; then
      echo "Verified released relay $tag at $sha."
      exit 0
    fi
  fi
  if [[ "$attempt" != 20 ]]; then sleep 15; fi
done
echo "::error::No successful relay image for $sha."
exit 1
