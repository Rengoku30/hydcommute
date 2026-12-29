@echo off
setlocal
cd /d "%~dp0"

echo ============================================
echo   HydCommute - Setup & Dependency Install
echo ============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed or not in PATH.
  echo Please install Node.js LTS from https://nodejs.org/ and re-run setup.bat.
  pause
  exit /b 1
)

echo Installing npm packages...
call npm install
if errorlevel 1 (
  echo.
  echo [ERROR] npm install failed. Check the output above.
  pause
  exit /b 1
)

echo.
echo [SUCCESS] Dependencies installed! Run start.bat to launch HydCommute.
pause
