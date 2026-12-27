@echo off
rem Windows: double-click this file to open Daedalus.
cd /d "%~dp0"
py -3 app --background 2>nul && exit /b 0
python app --background 2>nul && exit /b 0
echo.
echo Daedalus did not start. It needs Python 3.8 or newer, which is free: https://www.python.org/downloads/
echo If you have Python, type this here to see what is wrong:  python app
cmd /k
