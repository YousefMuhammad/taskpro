@echo off
cd /d "%~dp0"
echo Installing TaskPro dependencies...
npm.cmd install
if errorlevel 1 (
  echo Dependency installation failed.
  pause
  exit /b 1
)
echo.
echo Starting TaskPro with the Cloudflare Vite development runtime...
npm.cmd run dev
pause
