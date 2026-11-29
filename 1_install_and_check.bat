@echo off
setlocal enabledelayedexpansion
title TubeBrief — Install & Verify

echo.
echo  ==========================================================
echo    TubeBrief ^| Step 1: Install ^& Verify Dependencies
echo  ==========================================================
echo.

REM ── Track overall pass/fail ──────────────────────────────────────────────────
set PASS=1

REM ════════════════════════════════════════════════════════════════════════════
REM  1. Check Python
REM ════════════════════════════════════════════════════════════════════════════
echo [CHECK] Looking for Python 3.11+ ...
python --version >nul 2>&1
if errorlevel 1 (
    echo.
    echo  [FAIL] Python not found on PATH.
    echo         Download from: https://www.python.org/downloads/
    echo         IMPORTANT: Check "Add python.exe to PATH" during install.
    echo.
    set PASS=0
    goto :CHECK_NODE
)

for /f "tokens=2 delims= " %%V in ('python --version 2^>^&1') do set PY_VER=%%V
echo  [INFO] Found Python !PY_VER!

REM Extract major.minor
for /f "tokens=1,2 delims=." %%A in ("!PY_VER!") do (
    set PY_MAJOR=%%A
    set PY_MINOR=%%B
)
if !PY_MAJOR! LSS 3 (
    echo  [FAIL] Python 3.11+ is required. Found !PY_VER!
    echo         Download from: https://www.python.org/downloads/
    set PASS=0
    goto :CHECK_NODE
)
if !PY_MAJOR! EQU 3 if !PY_MINOR! LSS 11 (
    echo  [WARN] Python 3.11+ recommended. Found !PY_VER! — continuing anyway.
)

REM ════════════════════════════════════════════════════════════════════════════
REM  2. Check Node.js / npm
REM ════════════════════════════════════════════════════════════════════════════
:CHECK_NODE
echo.
echo [CHECK] Looking for Node.js / npm ...
node --version >nul 2>&1
if errorlevel 1 (
    echo.
    echo  [FAIL] Node.js not found on PATH.
    echo         Download from: https://nodejs.org/en/download/
    echo         Install the LTS version.
    echo.
    set PASS=0
    goto :VENV
)
for /f %%V in ('node --version 2^>^&1') do set NODE_VER=%%V
echo  [INFO] Found Node.js !NODE_VER!

npm --version >nul 2>&1
if errorlevel 1 (
    echo  [FAIL] npm not found. Re-install Node.js.
    set PASS=0
) else (
    for /f %%V in ('npm --version 2^>^&1') do echo  [INFO] Found npm %%V
)

REM ════════════════════════════════════════════════════════════════════════════
REM  3. Create Python venv
REM ════════════════════════════════════════════════════════════════════════════
:VENV
echo.
echo [STEP] Setting up Python virtual environment ...
if not exist "backend\venv" (
    python -m venv backend\venv
    if errorlevel 1 (
        echo  [FAIL] Could not create virtual environment.
        set PASS=0
        goto :NPM_INSTALL
    )
    echo  [OK]   Created backend\venv
) else (
    echo  [OK]   backend\venv already exists, skipping creation.
)

REM ════════════════════════════════════════════════════════════════════════════
REM  4. Install Python packages
REM ════════════════════════════════════════════════════════════════════════════
echo.
echo [STEP] Installing Python packages from backend\requirements.txt ...
call backend\venv\Scripts\activate.bat
pip install -r backend\requirements.txt --quiet
if errorlevel 1 (
    echo  [FAIL] pip install failed. Check your internet connection.
    set PASS=0
) else (
    echo  [OK]   Python packages installed.
)

REM ════════════════════════════════════════════════════════════════════════════
REM  5. Install Node packages
REM ════════════════════════════════════════════════════════════════════════════
:NPM_INSTALL
echo.
echo [STEP] Installing frontend Node packages ...
cd frontend
npm install --silent
if errorlevel 1 (
    echo  [FAIL] npm install failed.
    set PASS=0
) else (
    echo  [OK]   Node packages installed.
)
cd ..

REM ════════════════════════════════════════════════════════════════════════════
REM  6. Verification checklist
REM ════════════════════════════════════════════════════════════════════════════
echo.
echo  ==========================================================
echo    Verification Checklist
echo  ==========================================================
echo.

REM Activate venv for import checks
call backend\venv\Scripts\activate.bat 2>nul

set CHECK_RESULTS=

REM Helper: check python package
for %%P in (fastapi uvicorn yt_dlp sqlalchemy passlib jose) do (
    python -c "import %%P" >nul 2>&1
    if errorlevel 1 (
        echo  [FAIL]  Python package: %%P
        set PASS=0
    ) else (
        echo  [PASS]  Python package: %%P
    )
)

REM Check node_modules
if exist "frontend\node_modules" (
    echo  [PASS]  frontend/node_modules exists
) else (
    echo  [FAIL]  frontend/node_modules missing
    set PASS=0
)

echo.
if "!PASS!"=="1" (
    echo  ✓  ALL CHECKS PASSED — You are ready to run TubeBrief!
    echo     Double-click 2_run_tubebrief.bat to start the app.
) else (
    echo  ✗  SOME CHECKS FAILED — Review the errors above and re-run this script.
)
echo.
echo  ==========================================================
echo.
pause
endlocal
