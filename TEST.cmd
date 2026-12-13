@echo off
setlocal
cd /d "%~dp0"
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 20 ? 0 : 1)" >nul 2>&1
if errorlevel 1 (
  echo Node.js 20+ gerekli. / Node.js 20+ required.
  pause
  exit /b 1
)
node --test
set "testExit=%errorlevel%"
if "%testExit%"=="0" (echo TEST OK) else (echo TEST FAILED)
pause
exit /b %testExit%
