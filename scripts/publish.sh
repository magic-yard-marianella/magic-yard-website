#!/usr/bin/env bash
# Runs only in GitHub Actions. Merges the branch with main, checks the result and
# pushes it to main only if the checks pass.
set -euo pipefail

token=$GH_TOKEN
unset GH_TOKEN # keep it away from npm packages

remote=${PUBLISH_REMOTE:-"https://x-access-token:${token}@github.com/${GITHUB_REPOSITORY}.git"}
temp="publish/${GITHUB_RUN_ID}"
trap 'git push --quiet "$remote" ":refs/heads/$temp" 2>/dev/null || true' EXIT

git config user.name 'github-actions[bot]'
git config user.email '41898282+github-actions[bot]@users.noreply.github.com'

for attempt in 1 2 3; do
  git fetch --quiet "$remote" main
  base=$(git rev-parse FETCH_HEAD)
  git merge --no-edit "$base"
  npm ci
  npm run build
  sha=$(git rev-parse HEAD)

  # GITHUB_TOKEN can't push workflow changes. Approve the commit here, so that it can
  # be pushed to main from a developer's machine.
  if ! git diff --quiet "$base" HEAD -- .github/workflows; then
    if [ "$sha" != "$GITHUB_SHA" ]; then
      echo "::error::This changes a workflow and the branch is behind main. Rebase it."
      exit 1
    fi
    GH_TOKEN=$token gh api --silent "repos/$GITHUB_REPOSITORY/statuses/$sha" \
      -f state=success -f context=validated
    echo "::notice::The checks passed. This changes a workflow, so finish with: git push origin HEAD:main"
    exit 0
  fi

  # The ruleset for main accepts only commits with the "validated" status. GitHub must
  # already have a commit before it can take a status, so push it to a temporary branch first.
  git push --quiet --force "$remote" "HEAD:refs/heads/$temp"
  GH_TOKEN=$token gh api --silent "repos/$GITHUB_REPOSITORY/statuses/$sha" \
    -f state=success -f context=validated

  if git push "$remote" HEAD:refs/heads/main; then
    GH_TOKEN=$token gh workflow run publish.yml --ref main --repo "$GITHUB_REPOSITORY"
    # Delete the branch, unless something newer was pushed to it in the meantime.
    git push --quiet --force-with-lease="$GITHUB_REF:$GITHUB_SHA" "$remote" ":$GITHUB_REF" ||
      echo "$GITHUB_REF was not deleted"
    exit 0
  fi

  # Try again only if main moved in the meantime. Otherwise something else is wrong.
  git fetch --quiet "$remote" main
  [ "$(git rev-parse FETCH_HEAD)" != "$base" ] || exit 1
  echo "main changed, starting attempt $((attempt + 1))"
done
exit 1
