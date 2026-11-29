@echo off
setlocal enabledelayedexpansion
title TubeBrief — Run

echo.
echo  ==========================================================
echo    TubeBrief ^| Step 2: Launch Application
echo  ==========================================================
echo.

REM ── Pre-flight checks ────────────────────────────────────────────────────────
if not exist "backend\venv" (
    echo  [ERROR] backend\venv not found.
    echo          Please run 1_install_and_check.bat first.
    echo.
    pause
    exit /b 1
)

if not exist "frontend\node_modules" (
    echo  [ERROR] frontend\node_modules not found.
    echo          Please run 1_install_and_check.bat first.
    echo.
    pause
    exit /b 1
)

echo  [OK]   Pre-flight checks passed.
echo.

REM ── Launch FastAPI backend ────────────────────────────────────────────────────
echo  [START] Launching FastAPI backend on http://127.0.0.1:8000 ...
start "TubeBrief Backend" cmd /k "cd /d "%~dp0backend" && call venv\Scripts\activate.bat && uvicorn app.main:app --reload --host 127.0.0.1 --port 8000"

REM ── Launch Vite frontend ──────────────────────────────────────────────────────
echo  [START] Launching Vite frontend on http://localhost:5173 ...
start "TubeBrief Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"

REM ── Wait and open browser ─────────────────────────────────────────────────────
echo.
echo  [WAIT]  Giving servers 4 seconds to start ...
timeout /t 4 /nobreak >nul

echo  [OPEN]  Opening http://localhost:5173 in your default browser ...
start http://localhost:5173

echo.
echo  Both servers are running in separate windows.
echo  Close those windows (or press Ctrl+C inside them) to stop the app.
echo.
pause
endlocal
