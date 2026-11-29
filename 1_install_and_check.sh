#!/usr/bin/env bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo ""
echo "  =========================================================="
echo "    TubeBrief | Step 1: Install & Verify Dependencies"
echo "  =========================================================="
echo ""

PASS=1

# ── 1. Check Python ──────────────────────────────────────────────────────────
echo "[CHECK] Looking for Python 3.11+ ..."
if ! command -v python3 &>/dev/null; then
    echo "  [FAIL]  python3 not found."
    echo "          macOS: brew install python3  |  Ubuntu: sudo apt install python3"
    PASS=0
else
    PY_VER=$(python3 --version | awk '{print $2}')
    echo "  [INFO]  Found Python $PY_VER"
fi

# ── 2. Check Node.js / npm ───────────────────────────────────────────────────
echo ""
echo "[CHECK] Looking for Node.js / npm ..."
if ! command -v node &>/dev/null; then
    echo "  [FAIL]  node not found. Download from https://nodejs.org/"
    PASS=0
else
    echo "  [INFO]  Found Node.js $(node --version)"
fi

if ! command -v npm &>/dev/null; then
    echo "  [FAIL]  npm not found. Re-install Node.js."
    PASS=0
else
    echo "  [INFO]  Found npm $(npm --version)"
fi

# ── 3. Create venv ────────────────────────────────────────────────────────────
echo ""
echo "[STEP] Setting up Python virtual environment ..."
if [ ! -d "backend/venv" ]; then
    python3 -m venv backend/venv
    echo "  [OK]    Created backend/venv"
else
    echo "  [OK]    backend/venv already exists, skipping."
fi

# ── 4. Install Python packages ────────────────────────────────────────────────
echo ""
echo "[STEP] Installing Python packages ..."
source backend/venv/bin/activate
pip install -r backend/requirements.txt -q
if [ $? -eq 0 ]; then
    echo "  [OK]    Python packages installed."
else
    echo "  [FAIL]  pip install failed."
    PASS=0
fi

# ── 5. Install Node packages ──────────────────────────────────────────────────
echo ""
echo "[STEP] Installing frontend Node packages ..."
(cd frontend && npm install --silent)
if [ $? -eq 0 ]; then
    echo "  [OK]    Node packages installed."
else
    echo "  [FAIL]  npm install failed."
    PASS=0
fi

# ── 6. Verification checklist ─────────────────────────────────────────────────
echo ""
echo "  =========================================================="
echo "    Verification Checklist"
echo "  =========================================================="
echo ""

source backend/venv/bin/activate 2>/dev/null

for pkg in fastapi uvicorn yt_dlp sqlalchemy passlib jose; do
    if python3 -c "import $pkg" 2>/dev/null; then
        echo "  [PASS]  Python package: $pkg"
    else
        echo "  [FAIL]  Python package: $pkg"
        PASS=0
    fi
done

if [ -d "frontend/node_modules" ]; then
    echo "  [PASS]  frontend/node_modules exists"
else
    echo "  [FAIL]  frontend/node_modules missing"
    PASS=0
fi

echo ""
if [ "$PASS" -eq 1 ]; then
    echo "  ✓  ALL CHECKS PASSED — Run ./2_run_tubebrief.sh to start the app."
else
    echo "  ✗  SOME CHECKS FAILED — Review errors above."
fi
echo ""
echo "  =========================================================="
echo ""
