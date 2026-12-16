#!/usr/bin/env bash
set -euo pipefail

ACTION="${1:-install}"
shift || true

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MANAGER="$SCRIPT_DIR/manage-ide-wallpapers.cjs"

if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js 18+ is required. Install from https://nodejs.org and try again." >&2
  exit 1
fi

exec node "$MANAGER" "$ACTION" "$@"
