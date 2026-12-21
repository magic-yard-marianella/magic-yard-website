#!/usr/bin/env bash
# Τρέχει μόνο στο GitHub Actions. Ενώνει το branch με το main, ελέγχει το αποτέλεσμα
# και μόνο αν περάσει το βάζει στο main.
set -euo pipefail

token=$GH_TOKEN
unset GH_TOKEN # να μην το βλέπουν τα πακέτα του npm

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

  # Το GITHUB_TOKEN δεν μπορεί να ανεβάσει αλλαγές σε workflows. Εδώ το commit μόνο εγκρίνεται,
  # και μπαίνει στο main με git push από τον υπολογιστή.
  if ! git diff --quiet "$base" HEAD -- .github/workflows; then
    if [ "$sha" != "$GITHUB_SHA" ]; then
      echo "::error::Αλλάζει workflow και το branch είναι πίσω από το main. Χρειάζεται rebase."
      exit 1
    fi
    GH_TOKEN=$token gh api --silent "repos/$GITHUB_REPOSITORY/statuses/$sha" \
      -f state=success -f context=validated
    echo "::notice::Πέρασε τον έλεγχο. Αλλάζει workflow, οπότε θέλει: git push origin HEAD:main"
    exit 0
  fi

  # Το ruleset του main δέχεται μόνο commits με status "validated". Το status θέλει commit που
  # υπάρχει ήδη στο GitHub, γι' αυτό ανεβαίνει πρώτα σε προσωρινό branch.
  git push --quiet --force "$remote" "HEAD:refs/heads/$temp"
  GH_TOKEN=$token gh api --silent "repos/$GITHUB_REPOSITORY/statuses/$sha" \
    -f state=success -f context=validated

  if git push "$remote" HEAD:refs/heads/main; then
    # Σβήνει το branch, εκτός αν ανέβηκε κάτι νεότερο στο μεταξύ.
    git push --quiet --force-with-lease="$GITHUB_REF:$GITHUB_SHA" "$remote" ":$GITHUB_REF" ||
      echo "Το $GITHUB_REF δεν σβήστηκε"
    exit 0
  fi

  # Αν το main προχώρησε στο μεταξύ, ξαναπροσπαθεί με το νέο. Αλλιώς το λάθος είναι άλλο.
  git fetch --quiet "$remote" main
  [ "$(git rev-parse FETCH_HEAD)" != "$base" ] || exit 1
  echo "Το main άλλαξε, προσπάθεια $((attempt + 1))"
done
exit 1
