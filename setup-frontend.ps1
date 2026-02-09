# Frontend Setup Script for Windows
# This script sets up the React + TypeScript frontend

Write-Host "=== MSME Smart Logistics - Frontend Setup ===" -ForegroundColor Cyan
Write-Host ""

# Check if Node.js is installed
Write-Host "Checking Node.js installation..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version
    Write-Host "✓ Node.js found: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ Node.js is not installed!" -ForegroundColor Red
    Write-Host "Please install Node.js from: https://nodejs.org/" -ForegroundColor Yellow
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host ""
Write-Host "Step 1: Creating React + TypeScript project..." -ForegroundColor Yellow
Write-Host ""

# Create Vite project
npm create vite@latest frontend -- --template react-ts

if ($LASTEXITCODE -ne 0) {
    Write-Host "✗ Failed to create project" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host ""
Write-Host "✓ Project created successfully" -ForegroundColor Green
Write-Host ""

Write-Host "Step 2: Installing dependencies..." -ForegroundColor Yellow
Set-Location frontend

# Install base dependencies
npm install

if ($LASTEXITCODE -ne 0) {
    Write-Host "✗ Failed to install dependencies" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host ""
Write-Host "Step 3: Installing additional packages..." -ForegroundColor Yellow

# Install additional dependencies
npm install react-router-dom axios recharts lucide-react clsx tailwind-merge

# Install dev dependencies
npm install -D tailwindcss postcss autoprefixer @types/node

if ($LASTEXITCODE -ne 0) {
    Write-Host "✗ Failed to install additional packages" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host ""
Write-Host "Step 4: Initializing Tailwind CSS..." -ForegroundColor Yellow

# Initialize Tailwind
npx tailwindcss init -p

if ($LASTEXITCODE -ne 0) {
    Write-Host "✗ Failed to initialize Tailwind" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host ""
Write-Host "=== Frontend Setup Complete! ===" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. I will now create all the frontend files" -ForegroundColor White
Write-Host "2. Once done, run: npm run dev" -ForegroundColor White
Write-Host "3. Open: http://localhost:5173" -ForegroundColor White
Write-Host ""

Set-Location ..

Read-Host "Press Enter to continue"
