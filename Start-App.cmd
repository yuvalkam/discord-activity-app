@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>&1
if errorlevel 1 (
  echo Node.js is required. Install Node.js 22 or newer, then try again.
  pause
  exit /b 1
)
node.exe "%~dp0scripts\start-app.cjs"
if errorlevel 1 (
  echo.
  echo The application could not start. Check the error above.
  pause
  exit /b 1
)
