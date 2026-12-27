@echo off
setlocal
cd /d "%~dp0"
where cl.exe >nul 2>&1 || (echo MSVC Developer Command Prompt required & exit /b 1)
cl /nologo /std:c++17 /utf-8 /EHsc /W4 session_test.cpp /Fe:session_test.exe || exit /b 1
session_test.exe || exit /b 1
cl /nologo /std:c++17 /utf-8 /EHsc /W4 fixture.cpp user32.lib /Fe:JarvisFixture.exe /link /SUBSYSTEM:WINDOWS || exit /b 1
echo Built offline simulation. Real UI Automation is excluded.
