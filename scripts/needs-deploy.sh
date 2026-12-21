#!/usr/bin/env bash
# Runs on main before the Pages job. Compare with the last successful deployment,
# so a change that failed to publish is included in the next attempt.
set -euo pipefail

current=$(git rev-parse HEAD)

if [ "$current" != "$(git rev-parse origin/main)" ]; then
  echo 'A newer revision of main is available.'
  echo 'needed=false' >> "$GITHUB_OUTPUT"
  exit 0
fi

if [ "${FORCE_DEPLOY:-false}" != true ]; then
  deployments=$(gh api "repos/$GITHUB_REPOSITORY/deployments?environment=github-pages&per_page=100" \
    --jq '.[] | [.id, .sha] | @tsv')

  while IFS=$'\t' read -r deployment sha; do
    [ -n "$deployment" ] || continue
    state=$(gh api "repos/$GITHUB_REPOSITORY/deployments/$deployment/statuses?per_page=1" \
      --jq '.[0].state')
    [ "$state" = success ] || continue

    if git diff --quiet "$sha" "$current" -- . \
      ':(exclude)README.md' ':(exclude)CLAUDE.md' ':(exclude).claude/**' \
      ':(exclude).prettierignore' ':(exclude).prettierrc.json' \
      ':(exclude).github/ruleset-main.json' \
      ':(exclude)scripts/photo.mjs' ':(exclude)scripts/dogs.mjs' \
      ':(exclude)scripts/session-start.sh' \
      ':(exclude)scripts/publish.sh' ':(exclude)scripts/needs-deploy.sh'; then
      echo 'The site has not changed since its last successful deployment.'
      echo 'needed=false' >> "$GITHUB_OUTPUT"
      exit 0
    fi
    break
  done <<< "$deployments"
fi

echo 'needed=true' >> "$GITHUB_OUTPUT"
