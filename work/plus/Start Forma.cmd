@echo off
setlocal
cd /d "%~dp0"
if "%~1"=="" (
  node bridge\desktop.cjs --auto
) else (
  node bridge\start.cjs %*
)
pause
