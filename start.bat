@echo off
setlocal
cd /d "%~dp0"

echo ============================================
echo   HydCommute - Starting Development Server
echo ============================================
echo.

if not exist "node_modules" (
  echo [INFO] node_modules not found. Running setup.bat first...
  call "%~dp0setup.bat"
  if errorlevel 1 exit /b 1
)

echo Launching HydCommute at http://localhost:5173 ...
call npm run dev -- --open
pause
