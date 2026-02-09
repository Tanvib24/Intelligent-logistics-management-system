# Database Setup Script for Windows
# This script automates the database setup process

Write-Host "=== MSME Smart Logistics - Database Setup ===" -ForegroundColor Cyan
Write-Host ""

# Check if PostgreSQL is installed
Write-Host "Checking PostgreSQL installation..." -ForegroundColor Yellow
try {
    $psqlVersion = psql --version 2>&1
    Write-Host "✓ PostgreSQL found: $psqlVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ PostgreSQL is not installed!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please install PostgreSQL first:" -ForegroundColor Yellow
    Write-Host "1. Go to: https://www.postgresql.org/download/windows/" -ForegroundColor White
    Write-Host "2. Download PostgreSQL 14 or later" -ForegroundColor White
    Write-Host "3. Run the installer and remember your postgres password" -ForegroundColor White
    Write-Host "4. Run this script again after installation" -ForegroundColor White
    Write-Host ""
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host ""

# Get database password
Write-Host "Enter your PostgreSQL password for user 'postgres':" -ForegroundColor Yellow
$securePassword = Read-Host -AsSecureString
$BSTR = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
$password = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($BSTR)

Write-Host ""
Write-Host "Step 1: Creating database..." -ForegroundColor Yellow

# Set PGPASSWORD environment variable
$env:PGPASSWORD = $password

# Create database
$createDbResult = psql -U postgres -c "CREATE DATABASE msme_logistics;" 2>&1
if ($LASTEXITCODE -eq 0 -or $createDbResult -like "*already exists*") {
    Write-Host "✓ Database 'msme_logistics' ready" -ForegroundColor Green
} else {
    Write-Host "✗ Failed to create database" -ForegroundColor Red
    Write-Host $createDbResult
    exit 1
}

Write-Host ""
Write-Host "Step 2: Loading database schema..." -ForegroundColor Yellow

# Load schema
$schemaPath = Join-Path $PSScriptRoot "schema\logistics_core1.sql"
if (Test-Path $schemaPath) {
    $loadSchemaResult = psql -U postgres -d msme_logistics -f $schemaPath 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✓ Schema loaded successfully" -ForegroundColor Green
    } else {
        Write-Host "✗ Failed to load schema" -ForegroundColor Red
        Write-Host $loadSchemaResult
        exit 1
    }
} else {
    Write-Host "✗ Schema file not found: $schemaPath" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Step 3: Verifying tables..." -ForegroundColor Yellow

# Verify tables
$tablesResult = psql -U postgres -d msme_logistics -c "\dt" 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Tables created successfully" -ForegroundColor Green
    Write-Host $tablesResult
} else {
    Write-Host "✗ Failed to verify tables" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Step 4: Configuring API Server..." -ForegroundColor Yellow

# Configure API Server
$apiServerPath = Join-Path $PSScriptRoot "api-server"
$apiEnvExample = Join-Path $apiServerPath ".env.example"
$apiEnv = Join-Path $apiServerPath ".env"

if (Test-Path $apiEnvExample) {
    if (-not (Test-Path $apiEnv)) {
        Copy-Item $apiEnvExample $apiEnv
        Write-Host "✓ Created .env file for API Server" -ForegroundColor Green
    } else {
        Write-Host "✓ .env file already exists for API Server" -ForegroundColor Green
    }
    
    # Update password in .env
    $envContent = Get-Content $apiEnv
    $envContent = $envContent -replace "DATABASE_PASSWORD=.*", "DATABASE_PASSWORD=$password"
    Set-Content $apiEnv $envContent
    Write-Host "✓ Updated database password in API Server .env" -ForegroundColor Green
} else {
    Write-Host "✗ .env.example not found in api-server" -ForegroundColor Red
}

Write-Host ""
Write-Host "Step 5: Configuring Agents Service..." -ForegroundColor Yellow

# Configure Agents Service
$agentsPath = Join-Path $PSScriptRoot "agents-service"
$agentsEnvExample = Join-Path $agentsPath ".env.example"
$agentsEnv = Join-Path $agentsPath ".env"

if (Test-Path $agentsEnvExample) {
    if (-not (Test-Path $agentsEnv)) {
        Copy-Item $agentsEnvExample $agentsEnv
        Write-Host "✓ Created .env file for Agents Service" -ForegroundColor Green
    } else {
        Write-Host "✓ .env file already exists for Agents Service" -ForegroundColor Green
    }
    
    # Update password in .env
    $envContent = Get-Content $agentsEnv
    $envContent = $envContent -replace "DATABASE_PASSWORD=.*", "DATABASE_PASSWORD=$password"
    Set-Content $agentsEnv $envContent
    Write-Host "✓ Updated database password in Agents Service .env" -ForegroundColor Green
} else {
    Write-Host "✗ .env.example not found in agents-service" -ForegroundColor Red
}

Write-Host ""
Write-Host "Step 6: Testing database connection..." -ForegroundColor Yellow

# Test connection
$testResult = psql -U postgres -d msme_logistics -c "SELECT COUNT(*) FROM users;" 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Database connection successful!" -ForegroundColor Green
} else {
    Write-Host "✗ Database connection failed" -ForegroundColor Red
    Write-Host $testResult
}

# Clear password from environment
$env:PGPASSWORD = ""

Write-Host ""
Write-Host "=== Database Setup Complete! ===" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. Start API Server:" -ForegroundColor White
Write-Host "   cd api-server" -ForegroundColor Gray
Write-Host "   npm run dev" -ForegroundColor Gray
Write-Host ""
Write-Host "2. Start Agents Service (in a new terminal):" -ForegroundColor White
Write-Host "   cd agents-service" -ForegroundColor Gray
Write-Host "   npm run dev" -ForegroundColor Gray
Write-Host ""
Write-Host "3. Test the system:" -ForegroundColor White
Write-Host "   curl http://localhost:3000/health" -ForegroundColor Gray
Write-Host ""

Read-Host "Press Enter to exit"
