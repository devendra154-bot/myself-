@echo off
title Freefall - Gemini setup
echo.
echo  ==========================================
echo    Freefall setup (free Google Gemini)
echo  ==========================================
echo.
echo  1. Open https://aistudio.google.com/apikey and copy your key.
echo  2. Right-click in this window to paste it, then press Enter.
echo.
set "GKEY="
set /p "GKEY=Paste your Gemini key here: "
if "%GKEY%"=="" (
  echo.
  echo  No key was pasted. Close this window and try again.
  pause
  exit /b 1
)
setx GEMINI_API_KEY "%GKEY%" >nul
if errorlevel 1 goto fail
setx FREEFALL_PROVIDER "gemini:gemini-3.1-flash-lite" >nul
if errorlevel 1 goto fail
set "GKEY="
cls
echo.
echo  ==========================================
echo    DONE - setup saved.
echo  ==========================================
echo.
echo  Now:
echo   1. Close all Freefall windows.
echo   2. RESTART your PC.
echo   3. Open Freefall from the Start menu.
echo   4. Type:  open notepad   and press Enter.
echo.
pause
exit /b 0
:fail
echo.
echo  Something went wrong while saving. Take a photo of this window
echo  (do not show your key) and send it.
pause
exit /b 1
