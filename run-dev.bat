@echo off
title VaniCare 1-Click Launcher
echo ============================================================
echo           VaniCare Voice-First OPD Clinical System
echo ============================================================
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-dev.ps1"
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo ============================================================
    echo [ERROR] Launcher exited with code %ERRORLEVEL%.
    echo Please see the error messages above for details.
    echo ============================================================
    echo.
    pause
)
