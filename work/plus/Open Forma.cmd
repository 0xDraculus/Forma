@echo off
setlocal
cd /d "%~dp0"
node bridge\desktop.cjs
if errorlevel 1 pause
