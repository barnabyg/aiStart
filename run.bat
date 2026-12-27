@echo off
rem Starts the game locally and opens it in the browser. Press Ctrl+C to stop.
cd /d "%~dp0"

where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js is needed to run AI Start. Install it from https://nodejs.org and try again.
  pause
  exit /b 1
)

rem Quick when everything is already installed.
call npm install --no-audit --no-fund
if errorlevel 1 (
  echo Could not install the dependencies. See the error above.
  pause
  exit /b 1
)

call npm run dev -- --open
if errorlevel 1 pause
