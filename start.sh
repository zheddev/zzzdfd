#!/usr/bin/env bash
# Starts both the backend (Express + Telegram bot) and frontend (Next.js dev
# server), installing dependencies first if needed. Safe to run repeatedly -
# it won't start a second copy if one is already running.
#
# Usage: ./start.sh
# Stop with: ./stop.sh

set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LOG_DIR="$ROOT_DIR/logs"
mkdir -p "$LOG_DIR"

BACKEND_ENTRY="$ROOT_DIR/backend/src/index.js"
FRONTEND_BIN="$ROOT_DIR/frontend/node_modules/.bin/next"

# --- install dependencies if missing ---
if [ ! -d "$ROOT_DIR/backend/node_modules" ]; then
  echo "Installing backend dependencies..."
  (cd "$ROOT_DIR/backend" && npm install)
fi

if [ ! -d "$ROOT_DIR/frontend/node_modules" ]; then
  echo "Installing frontend dependencies..."
  (cd "$ROOT_DIR/frontend" && npm install)
fi

# --- sanity-check env files exist ---
if [ ! -f "$ROOT_DIR/backend/.env" ]; then
  echo "Missing backend/.env"
  echo "Run: cp backend/.env.example backend/.env   then fill in TELEGRAM_BOT_TOKEN"
  exit 1
fi

if [ ! -f "$ROOT_DIR/frontend/.env.local" ]; then
  echo "Missing frontend/.env.local"
  echo "Run: cp frontend/.env.local.example frontend/.env.local   then fill in NEXT_PUBLIC_PROJECT_ID"
  exit 1
fi

# --- start backend ---
# Matched by absolute path via pgrep -f, so this is specific to this project
# (not just any "node" process) and doesn't depend on tracking a PID file.
if pgrep -f "node $BACKEND_ENTRY" > /dev/null 2>&1; then
  echo "Backend already running."
else
  echo "Starting backend..."
  nohup node "$BACKEND_ENTRY" > "$LOG_DIR/backend.log" 2>&1 &
  disown
fi

# --- start frontend ---
if pgrep -f "$FRONTEND_BIN dev" > /dev/null 2>&1; then
  echo "Frontend already running."
else
  echo "Starting frontend..."
  nohup "$FRONTEND_BIN" dev "$ROOT_DIR/frontend" > "$LOG_DIR/frontend.log" 2>&1 &
  disown
fi

sleep 2
echo ""
echo "Backend:  http://localhost:4000   (logs: logs/backend.log)"
echo "Frontend: http://localhost:3000   (logs: logs/frontend.log)"
echo ""
echo "Run ./stop.sh to stop both."
