@echo off
setlocal EnableExtensions
title Freefall Live (Gemini)
set "PY=C:\Program Files\Freefall\brain\python\python.exe"
if not exist "%PY%" (
  echo Freefall is not installed in C:\Program Files\Freefall.
  echo Install the Freefall MSI first, then run this file again.
  pause
  exit /b 1
)
rem Logs go to a folder you can write to, not Program Files.
if not exist "%USERPROFILE%\Freefall" mkdir "%USERPROFILE%\Freefall"
cd /d "%USERPROFILE%\Freefall"

if not defined GEMINI_API_KEY (
  echo No Gemini key found. Get one at https://aistudio.google.com/apikey
  set /p "GEMINI_API_KEY=Right-click to paste your Gemini key, then press Enter: "
)
if not defined GEMINI_API_KEY (
  echo No key was pasted.
  pause
  exit /b 1
)
set "MODEL=gemini:gemini-3.1-flash-lite"

:ask
echo.
echo ============================================================
echo  Type a task, e.g.:  open notepad
echo  Esc twice = STOP.  Keep your hands off the mouse while it works.
echo ============================================================
set "TASK="
set /p "TASK=What should Freefall do? "
if not defined TASK goto ask
echo.
echo  1 = Dry run (shows the plan, clicks nothing)  ^<- try this first
echo  2 = Live (really clicks and types; asks before going live)
set "MODE="
set /p "MODE=Choose 1 or 2: "
if "%MODE%"=="2" (
  "%PY%" -I -B -m freefall.cli run --live --provider %MODEL% --decider local --text "%TASK%"
) else (
  "%PY%" -I -B -m freefall.cli run --dry-run --provider %MODEL% --decider local --text "%TASK%"
)
goto ask
