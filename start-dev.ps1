# VaniCare 1-Click Development Launcher
# Starts FastAPI backend (port 8000) & Vite frontend (port 5173) simultaneously

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "       Starting VaniCare Voice-First OPD Clinical System    " -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path

# Locate backend and frontend directories
if (Test-Path "$ScriptDir\vanicare\backend") {
    $BackendDir = "$ScriptDir\vanicare\backend"
    $FrontendDir = "$ScriptDir\vanicare\frontend"
} elseif (Test-Path "$ScriptDir\backend") {
    $BackendDir = "$ScriptDir\backend"
    $FrontendDir = "$ScriptDir\frontend"
} else {
    $BackendDir = "C:\scaler\vanicare\backend"
    $FrontendDir = "C:\scaler\vanicare\frontend"
}

# Locate Python executable
$PythonExe = "$BackendDir\.venv\Scripts\python.exe"
if (-not (Test-Path $PythonExe)) {
    $PythonExe = "python"
}

Write-Host "[1/3] Launching FastAPI Backend on http://localhost:8000..." -ForegroundColor Green
$BackendProcess = Start-Process -FilePath $PythonExe -ArgumentList "run.py" -WorkingDirectory $BackendDir -PassThru

Write-Host "[2/3] Launching Vite Frontend on http://localhost:5173..." -ForegroundColor Green
$FrontendProcess = Start-Process -FilePath "cmd.exe" -ArgumentList "/c npm run dev" -WorkingDirectory $FrontendDir -PassThru

Write-Host "[3/3] Waiting for servers to initialize..." -ForegroundColor Yellow
Start-Sleep -Seconds 3

Write-Host ""
Write-Host "============================================================" -ForegroundColor Green
Write-Host " VaniCare is Running!" -ForegroundColor Green
Write-Host " - Split View (40/60): http://localhost:5173/?view=split" -ForegroundColor White
Write-Host " - Patient Voice Kiosk: http://localhost:5173/?view=patient" -ForegroundColor White
Write-Host " - Doctor Dashboard:   http://localhost:5173/?view=doctor" -ForegroundColor White
Write-Host " - Backend Swagger UI: http://localhost:8000/docs" -ForegroundColor White
Write-Host " - WebSocket API:      ws://localhost:8000/ws/{session_id}" -ForegroundColor White
Write-Host "============================================================" -ForegroundColor Green
Write-Host "Opening VaniCare in your default browser..." -ForegroundColor Cyan
Start-Process "http://localhost:5173/?view=split"

Write-Host "Servers are running in background. Press Ctrl+C to terminate." -ForegroundColor Gray

try {
    Wait-Process -Id $BackendProcess.Id, $FrontendProcess.Id
} finally {
    Write-Host "`nStopping servers..." -ForegroundColor Yellow
    Stop-Process -Id $BackendProcess.Id -ErrorAction SilentlyContinue
    Stop-Process -Id $FrontendProcess.Id -ErrorAction SilentlyContinue
}
