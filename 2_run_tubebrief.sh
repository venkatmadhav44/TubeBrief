#!/usr/bin/env bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo ""
echo "  =========================================================="
echo "    TubeBrief | Step 2: Launch Application"
echo "  =========================================================="
echo ""

# ── Pre-flight ────────────────────────────────────────────────────────────────
if [ ! -d "backend/venv" ]; then
    echo "  [ERROR] backend/venv not found."
    echo "          Please run ./1_install_and_check.sh first."
    exit 1
fi

if [ ! -d "frontend/node_modules" ]; then
    echo "  [ERROR] frontend/node_modules not found."
    echo "          Please run ./1_install_and_check.sh first."
    exit 1
fi

echo "  [OK]    Pre-flight checks passed."
echo ""

# ── Launch backend ────────────────────────────────────────────────────────────
echo "  [START] Launching FastAPI backend on http://localhost:8000 ..."
osascript -e 'tell application "Terminal" to do script "cd \"'"$SCRIPT_DIR"'/backend\" && source venv/bin/activate && uvicorn app.main:app --reload --port 8000"' 2>/dev/null \
  || (cd backend && source venv/bin/activate && uvicorn app.main:app --reload --port 8000 &)

# ── Launch frontend ───────────────────────────────────────────────────────────
echo "  [START] Launching Vite frontend on http://localhost:5173 ..."
osascript -e 'tell application "Terminal" to do script "cd \"'"$SCRIPT_DIR"'/frontend\" && npm run dev"' 2>/dev/null \
  || (cd frontend && npm run dev &)

# ── Wait and open browser ─────────────────────────────────────────────────────
echo ""
echo "  [WAIT]  Waiting 4 seconds for servers to start ..."
sleep 4

echo "  [OPEN]  Opening http://localhost:5173 ..."
if command -v xdg-open &>/dev/null; then
    xdg-open http://localhost:5173
elif command -v open &>/dev/null; then
    open http://localhost:5173
fi

echo ""
echo "  Servers are running. Press Ctrl+C in each terminal to stop."
echo ""
