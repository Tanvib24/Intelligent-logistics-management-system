# MSME Smart Logistics Backend - Quick Start Script
# This script helps you quickly set up the backend services

Write-Host "=== MSME Smart Logistics Backend - Quick Start ===" -ForegroundColor Cyan
Write-Host ""

# Check if Node.js is installed
Write-Host "Checking prerequisites..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version
    Write-Host "✓ Node.js installed: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ Node.js not found. Please install Node.js 18+ from https://nodejs.org/" -ForegroundColor Red
    exit 1
}

# Check if PostgreSQL is installed
try {
    $pgVersion = psql --version
    Write-Host "✓ PostgreSQL installed: $pgVersion" -ForegroundColor Green
} catch {
    Write-Host "⚠ PostgreSQL not found. You'll need to install it manually." -ForegroundColor Yellow
    Write-Host "  Download from: https://www.postgresql.org/download/windows/" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "=== Step 1: API Server Setup ===" -ForegroundColor Cyan

# API Server
Set-Location api-server

if (!(Test-Path ".env")) {
    Write-Host "Creating .env file from example..." -ForegroundColor Yellow
    Copy-Item ".env.example" ".env"
    Write-Host "✓ .env file created. Please edit it with your database credentials." -ForegroundColor Green
    Write-Host "  File location: backend/api-server/.env" -ForegroundColor Yellow
} else {
    Write-Host "✓ .env file already exists" -ForegroundColor Green
}

if (!(Test-Path "node_modules")) {
    Write-Host "Installing API Server dependencies..." -ForegroundColor Yellow
    npm install
    Write-Host "✓ Dependencies installed" -ForegroundColor Green
} else {
    Write-Host "✓ Dependencies already installed" -ForegroundColor Green
}

Write-Host "Building API Server..." -ForegroundColor Yellow
npm run build
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ API Server built successfully" -ForegroundColor Green
} else {
    Write-Host "✗ API Server build failed" -ForegroundColor Red
    exit 1
}

Set-Location ..

Write-Host ""
Write-Host "=== Step 2: Agents Service Setup ===" -ForegroundColor Cyan

# Agents Service
Set-Location agents-service

if (!(Test-Path ".env")) {
    Write-Host "Creating .env file from example..." -ForegroundColor Yellow
    Copy-Item ".env.example" ".env"
    Write-Host "✓ .env file created. Please edit it with your database credentials." -ForegroundColor Green
    Write-Host "  File location: backend/agents-service/.env" -ForegroundColor Yellow
} else {
    Write-Host "✓ .env file already exists" -ForegroundColor Green
}

if (!(Test-Path "node_modules")) {
    Write-Host "Installing Agents Service dependencies..." -ForegroundColor Yellow
    npm install
    Write-Host "✓ Dependencies installed" -ForegroundColor Green
} else {
    Write-Host "✓ Dependencies already installed" -ForegroundColor Green
}

Write-Host "Building Agents Service..." -ForegroundColor Yellow
npm run build
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Agents Service built successfully" -ForegroundColor Green
} else {
    Write-Host "✗ Agents Service build failed" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Testing agents..." -ForegroundColor Yellow
node test-agents.js
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ All agents working correctly" -ForegroundColor Green
} else {
    Write-Host "✗ Agents test failed" -ForegroundColor Red
}

Set-Location ..

Write-Host ""
Write-Host "=== Setup Complete! ===" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. Set up PostgreSQL database:" -ForegroundColor White
Write-Host "   - Create database: createdb -U postgres msme_logistics" -ForegroundColor Gray
Write-Host "   - Run schema: psql -U postgres -d msme_logistics -f schema/logistics_core1.sql" -ForegroundColor Gray
Write-Host ""
Write-Host "2. Update .env files with your database credentials:" -ForegroundColor White
Write-Host "   - backend/api-server/.env" -ForegroundColor Gray
Write-Host "   - backend/agents-service/.env" -ForegroundColor Gray
Write-Host ""
Write-Host "3. Start the services:" -ForegroundColor White
Write-Host "   Terminal 1: cd api-server && npm run dev" -ForegroundColor Gray
Write-Host "   Terminal 2: cd agents-service && npm run dev" -ForegroundColor Gray
Write-Host ""
Write-Host "4. Test the API:" -ForegroundColor White
Write-Host "   curl http://localhost:3000/health" -ForegroundColor Gray
Write-Host ""
Write-Host "For detailed instructions, see: backend/SETUP_GUIDE.md" -ForegroundColor Yellow
Write-Host ""
