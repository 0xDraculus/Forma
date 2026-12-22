@echo off
setlocal
cd /d "%~dp0"
node bridge\desktop.cjs --stop
if errorlevel 1 pause
