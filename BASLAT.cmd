@echo off
setlocal
cd /d "%~dp0"
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 20 ? 0 : 1)" >nul 2>&1
if errorlevel 1 (
  echo Node.js 20+ bulunamadi. Yerel mod aciliyor. / Opening local mode.
  start "" "%~dp0web\index.html"
  exit /b 0
)
node server.mjs --open
if errorlevel 1 pause
