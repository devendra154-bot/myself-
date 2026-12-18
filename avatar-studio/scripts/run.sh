#!/usr/bin/env bash
# Start Avatar Studio. With --demo it runs without a GPU or AI models
# (placeholder voice and video), to try the app on any computer.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
if [ "${1:-}" = "--demo" ]; then
  export ENGINE=mock
  PY="${PYTHON:-python3}"
else
  PY="$(grep -E '^STUDIO_PYTHON=' .env 2>/dev/null | cut -d= -f2- || true)"
  [ -n "$PY" ] || { echo "Run scripts/install.sh first (or use: bash scripts/run.sh --demo)." >&2; exit 1; }
fi
exec "$PY" -m studio
