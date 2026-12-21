#!/usr/bin/env bash
# Runs at the start of every Claude Code session. Claude reads what it prints.
set -euo pipefail
cd "$CLAUDE_PROJECT_DIR"

if [ "${CLAUDE_CODE_REMOTE:-}" != true ]; then
  echo 'This session runs on a local machine, so you are most likely talking to the son. See CLAUDE.md.'
  [ -n "$(git config --local user.email 2>/dev/null)" ] ||
    echo 'This repository has no Git identity of its own yet. Do not commit or push until it is set.'
  exit 0
fi

echo 'This session runs in the cloud, so you are most likely talking to the shelter owner. See CLAUDE.md.'
# Commits in the cloud are authored by Claude by default. Use the repository's own account.
git config --local user.name magic-yard-marianella
git config --local user.email 371925898+magic-yard-marianella@users.noreply.github.com
if [ -d /opt/node24/bin ]; then
  export PATH="/opt/node24/bin:$PATH"
  [ -z "${CLAUDE_ENV_FILE:-}" ] || echo 'export PATH="/opt/node24/bin:$PATH"' >> "$CLAUDE_ENV_FILE"
fi
npm ci --silent --no-audit --no-fund || echo 'npm ci failed. Run it again before you build.'
