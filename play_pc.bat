@echo off
title Aetheria: Chien Binh Vo Tan (PC Launcher)
cd /d "%~dp0"
start "" /B powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1" -Port 4173
timeout /t 1 /nobreak >nul
where msedge >nul 2>nul
if %errorlevel%==0 (
  start "" msedge --app=http://127.0.0.1:4173/index.html
  exit /b
)
start "" http://127.0.0.1:4173/index.html
