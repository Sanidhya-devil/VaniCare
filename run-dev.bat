@echo off
title VaniCare 1-Click Launcher
echo Starting VaniCare System...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-dev.ps1"
pause
