# Quick Start Script for Backend Services
# This script starts both API Server and Agents Service

Write-Host "=== MSME Smart Logistics - Backend Startup ===" -ForegroundColor Cyan
Write-Host ""

# Check if .env files exist
$apiEnv = Join-Path $PSScriptRoot "api-server\.env"
$agentsEnv = Join-Path $PSScriptRoot "agents-service\.env"

if (-not (Test-Path $apiEnv)) {
    Write-Host "✗ API Server .env file not found!" -ForegroundColor Red
    Write-Host "Run: copy api-server\.env.example api-server\.env" -ForegroundColor Yellow
    exit 1
}

if (-not (Test-Path $agentsEnv)) {
    Write-Host "✗ Agents Service .env file not found!" -ForegroundColor Red
    Write-Host "Run: copy agents-service\.env.example agents-service\.env" -ForegroundColor Yellow
    exit 1
}

# Check if password is still default
$apiContent = Get-Content $apiEnv
if ($apiContent -match "DATABASE_PASSWORD=your_password_here") {
    Write-Host "⚠️  Warning: Database password not updated!" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Please update your password first:" -ForegroundColor White
    Write-Host "  Option 1: Run .\update-password.ps1" -ForegroundColor Gray
    Write-Host "  Option 2: Edit api-server\.env and agents-service\.env manually" -ForegroundColor Gray
    Write-Host ""
    $continue = Read-Host "Continue anyway? (y/n)"
    if ($continue -ne "y") {
        exit 0
    }
}

Write-Host "Starting backend services..." -ForegroundColor Green
Write-Host ""
Write-Host "This will open two new terminal windows:" -ForegroundColor White
Write-Host "  1. API Server (port 3000)" -ForegroundColor Gray
Write-Host "  2. Agents Service" -ForegroundColor Gray
Write-Host ""

# Start API Server in new window
$apiPath = Join-Path $PSScriptRoot "api-server"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$apiPath'; Write-Host '=== API Server ===' -ForegroundColor Cyan; npm run dev"

Start-Sleep -Seconds 2

# Start Agents Service in new window
$agentsPath = Join-Path $PSScriptRoot "agents-service"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$agentsPath'; Write-Host '=== Agents Service ===' -ForegroundColor Cyan; npm run dev"

Write-Host "✓ Services starting in separate windows..." -ForegroundColor Green
Write-Host ""
Write-Host "Wait a few seconds, then test:" -ForegroundColor Cyan
Write-Host "  curl http://localhost:3000/health" -ForegroundColor White
Write-Host ""
Write-Host "To stop services: Close the terminal windows or press Ctrl+C in each" -ForegroundColor Gray
Write-Host ""
