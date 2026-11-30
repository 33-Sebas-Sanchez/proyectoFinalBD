@echo off
setlocal
cd /d "%~dp0"
echo ==================================================================
echo  Pixecodex - Instalacion y arranque automatico en Windows
echo ==================================================================
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0run-windows.ps1" %*
set "EXIT_CODE=%ERRORLEVEL%"
echo.
if not "%EXIT_CODE%"=="0" (
    echo [ERROR] Revisa el mensaje anterior.
)
pause
exit /b %EXIT_CODE%
