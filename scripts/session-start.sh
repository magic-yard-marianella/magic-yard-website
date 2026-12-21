#!/usr/bin/env bash
# Τρέχει στην αρχή κάθε συνεδρίας του Claude Code. Ό,τι τυπώνει, το διαβάζει ο Claude.
set -euo pipefail
cd "$CLAUDE_PROJECT_DIR"

if [ "${CLAUDE_CODE_REMOTE:-}" != true ]; then
  echo 'Περιβάλλον: τοπικό. Ισχύει η ενότητα «Τοπικά» του CLAUDE.md.'
  [ -n "$(git config --local user.email 2>/dev/null)" ] ||
    echo 'Το repo δεν έχει δική του ταυτότητα git. Μην κάνεις commit ή push μέχρι να οριστεί.'
  exit 0
fi

echo 'Περιβάλλον: cloud. Ισχύει η ενότητα «Στο cloud» του CLAUDE.md.'
# Στο cloud ο προεπιλεγμένος author είναι ο Claude. Τα commits ανήκουν στον λογαριασμό του repo.
git config --local user.name magic-yard-marianella
git config --local user.email 371925898+magic-yard-marianella@users.noreply.github.com
if [ -d /opt/node24/bin ]; then
  export PATH="/opt/node24/bin:$PATH"
  [ -z "${CLAUDE_ENV_FILE:-}" ] || echo 'export PATH="/opt/node24/bin:$PATH"' >> "$CLAUDE_ENV_FILE"
fi
npm ci --silent --no-audit --no-fund || echo 'Το npm ci απέτυχε. Τρέξε το ξανά πριν από το build.'
