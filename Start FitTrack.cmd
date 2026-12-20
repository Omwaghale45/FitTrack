@echo off
cd /d "%~dp0"
set "FIT=%LOCALAPPDATA%\FitTrack"
if not exist "%FIT%\php\php.exe" (
 echo PHP is missing from %FIT%.
 pause
 exit /b 1
)
start "" /min "%FIT%\php\php.exe" -S 127.0.0.1:8087 index.php
timeout /t 1 /nobreak >nul
start "" http://127.0.0.1:8087/
