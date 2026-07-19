#!/usr/bin/env bash
# Stops the backend and frontend started by ./start.sh.
#
# Usage: ./stop.sh

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_ENTRY="$ROOT_DIR/backend/src/index.js"
FRONTEND_BIN="$ROOT_DIR/frontend/node_modules/.bin/next"

if pgrep -f "node $BACKEND_ENTRY" > /dev/null 2>&1; then
  pkill -f "node $BACKEND_ENTRY"
  echo "Stopped backend."
else
  echo "Backend not running."
fi

if pgrep -f "$FRONTEND_BIN dev" > /dev/null 2>&1; then
  pkill -f "$FRONTEND_BIN dev"
  echo "Stopped frontend."
else
  echo "Frontend not running."
fi
