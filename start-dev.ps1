# VaniCare 1-Click Development Launcher
# Starts FastAPI backend (port 8000) & Vite frontend (port 5173) simultaneously
# Includes automatic dependency installer and environment self-healing for fresh clones

$Host.UI.RawUI.WindowTitle = "VaniCare 1-Click Launcher"
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "       Starting VaniCare Voice-First OPD Clinical System    " -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path

# 1. Locate backend and frontend directories
if (Test-Path "$ScriptDir\backend") {
    $BackendDir = "$ScriptDir\backend"
    $FrontendDir = "$ScriptDir\frontend"
} elseif (Test-Path "$ScriptDir\vanicare\backend") {
    $BackendDir = "$ScriptDir\vanicare\backend"
    $FrontendDir = "$ScriptDir\vanicare\frontend"
} else {
    $BackendDir = Resolve-Path ".\backend" -ErrorAction SilentlyContinue
    if (-not $BackendDir) { $BackendDir = Resolve-Path ".\vanicare\backend" -ErrorAction SilentlyContinue }
    $FrontendDir = Resolve-Path ".\frontend" -ErrorAction SilentlyContinue
    if (-not $FrontendDir) { $FrontendDir = Resolve-Path ".\vanicare\frontend" -ErrorAction SilentlyContinue }
}

if (-not $BackendDir -or -not $FrontendDir) {
    Write-Host "`n[ERROR] Could not locate VaniCare backend/frontend directories!" -ForegroundColor Red
    Write-Host "Script directory: $ScriptDir" -ForegroundColor Yellow
    Read-Host "Press Enter to exit..."
    exit 1
}

# 2. Check Node.js and npm prerequisites
$NodeCheck = Get-Command "node" -ErrorAction SilentlyContinue
$NpmCheck = Get-Command "npm" -ErrorAction SilentlyContinue
if (-not $NodeCheck -or -not $NpmCheck) {
    Write-Host "`n[ERROR] Node.js or npm was not found in your system PATH!" -ForegroundColor Red
    Write-Host "VaniCare frontend requires Node.js (version 18, 20, or 22)." -ForegroundColor Yellow
    Write-Host "Please download and install Node.js LTS from: https://nodejs.org/" -ForegroundColor Cyan
    Write-Host "After installing, please close this window and double-click run.bat again.`n" -ForegroundColor Yellow
    Read-Host "Press Enter to exit..."
    exit 1
}

# 3. Check Python prerequisite
$SystemPython = $null
if (Get-Command "python" -ErrorAction SilentlyContinue) {
    $SystemPython = "python"
} elseif (Get-Command "py" -ErrorAction SilentlyContinue) {
    $SystemPython = "py"
}

$VenvPython = "$BackendDir\.venv\Scripts\python.exe"

if (-not $SystemPython -and -not (Test-Path $VenvPython)) {
    Write-Host "`n[ERROR] Python was not found in your system PATH!" -ForegroundColor Red
    Write-Host "VaniCare backend requires Python (version 3.11, 3.12, or 3.13)." -ForegroundColor Yellow
    Write-Host "Please download and install Python from: https://www.python.org/downloads/" -ForegroundColor Cyan
    Write-Host "IMPORTANT: Check 'Add python.exe to PATH' during installation!" -ForegroundColor Yellow
    Write-Host "After installing, please close this window and double-click run.bat again.`n" -ForegroundColor Yellow
    Read-Host "Press Enter to exit..."
    exit 1
}

# 4. Auto-install frontend dependencies on fresh clones
if (-not (Test-Path "$FrontendDir\node_modules")) {
    Write-Host "`n[SETUP 1/2] Fresh clone detected: Installing frontend dependencies (npm install)..." -ForegroundColor Yellow
    Push-Location $FrontendDir
    npm install
    $NpmExit = $LASTEXITCODE
    Pop-Location
    if ($NpmExit -ne 0) {
        Write-Host "`n[ERROR] 'npm install' failed with exit code $NpmExit." -ForegroundColor Red
        Read-Host "Press Enter to exit..."
        exit 1
    }
    Write-Host "[SETUP] Frontend dependencies successfully installed!`n" -ForegroundColor Green
}

# 5. Auto-create backend virtual environment on fresh clones
if (-not (Test-Path $VenvPython) -and $SystemPython) {
    Write-Host "[SETUP 2/2] Fresh clone detected: Creating Python virtual environment and installing packages..." -ForegroundColor Yellow
    Push-Location $BackendDir
    & $SystemPython -m venv ".venv"
    if (Test-Path ".venv\Scripts\pip.exe") {
        & ".venv\Scripts\pip.exe" install -r "requirements.txt"
        $PipExit = $LASTEXITCODE
    } else {
        $PipExit = 1
    }
    Pop-Location
    if ($PipExit -ne 0) {
        Write-Host "`n[ERROR] Failed to install backend packages into .venv." -ForegroundColor Red
        Read-Host "Press Enter to exit..."
        exit 1
    }
    Write-Host "[SETUP] Backend virtual environment configured successfully!`n" -ForegroundColor Green
}

$PythonExe = if (Test-Path $VenvPython) { $VenvPython } else { $SystemPython }

# 6. Launch servers
Write-Host "[1/3] Launching FastAPI Backend on http://localhost:8000..." -ForegroundColor Green
$BackendProcess = Start-Process -FilePath $PythonExe -ArgumentList "run.py" -WorkingDirectory $BackendDir -PassThru

Write-Host "[2/3] Launching Vite Frontend on http://localhost:5173..." -ForegroundColor Green
$FrontendProcess = Start-Process -FilePath "cmd.exe" -ArgumentList "/c npm run dev" -WorkingDirectory $FrontendDir -PassThru

Write-Host "[3/3] Waiting for servers to initialize..." -ForegroundColor Yellow

# 7. Monitor readiness for up to 15 seconds
$Ready = $false
for ($i = 0; $i -lt 15; $i++) {
    Start-Sleep -Seconds 1

    if ($BackendProcess.HasExited) {
        Write-Host "`n[ERROR] Backend process terminated unexpectedly with exit code $($BackendProcess.ExitCode)!" -ForegroundColor Red
        Write-Host "To debug, open terminal and run: cd '$BackendDir'; $PythonExe run.py" -ForegroundColor Yellow
        Read-Host "Press Enter to exit..."
        exit 1
    }
    if ($FrontendProcess.HasExited) {
        Write-Host "`n[ERROR] Frontend process terminated unexpectedly with exit code $($FrontendProcess.ExitCode)!" -ForegroundColor Red
        Write-Host "To debug, open terminal and run: cd '$FrontendDir'; npm run dev" -ForegroundColor Yellow
        Read-Host "Press Enter to exit..."
        exit 1
    }

    try {
        $res = Invoke-WebRequest -Uri "http://localhost:8000/health" -UseBasicParsing -TimeoutSec 1 -ErrorAction SilentlyContinue
        if ($res -and $res.StatusCode -eq 200) {
            $Ready = $true
            break
        }
    } catch {}
}

Write-Host ""
Write-Host "============================================================" -ForegroundColor Green
Write-Host "                 VaniCare is Running!                       " -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Green
Write-Host " - Split Screen (40/60): http://localhost:5173/?view=split" -ForegroundColor Cyan
Write-Host " - Patient Voice Kiosk:  http://localhost:5173/?view=patient" -ForegroundColor Cyan
Write-Host " - Doctor Dashboard:     http://localhost:5173/?view=doctor" -ForegroundColor Cyan
Write-Host " - Backend Swagger Docs: http://localhost:8000/docs" -ForegroundColor Gray
Write-Host " - Backend Health:       http://localhost:8000/health" -ForegroundColor Gray
Write-Host "============================================================" -ForegroundColor Green
Write-Host "Opening VaniCare in your default browser..." -ForegroundColor Cyan
Start-Process "http://localhost:5173/?view=split"

Write-Host "`nServers are running in background. Press Ctrl+C in this window to stop both servers." -ForegroundColor Gray

try {
    Wait-Process -Id $BackendProcess.Id, $FrontendProcess.Id
} finally {
    Write-Host "`nStopping servers..." -ForegroundColor Yellow
    Stop-Process -Id $BackendProcess.Id -ErrorAction SilentlyContinue
    Stop-Process -Id $FrontendProcess.Id -ErrorAction SilentlyContinue
    Write-Host "All servers stopped cleanly.`n" -ForegroundColor Green
}
