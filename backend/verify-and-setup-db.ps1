# Verify and Setup Database Script
# This script checks if logistics_core1 database exists and sets it up if needed

Write-Host "=== Database Verification and Setup ===" -ForegroundColor Cyan
Write-Host ""

# Add PostgreSQL to PATH
$env:Path += ";C:\Program Files\PostgreSQL\18\bin"

# Get password
Write-Host "Enter your PostgreSQL password:" -ForegroundColor Yellow
$securePassword = Read-Host -AsSecureString
$BSTR = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
$password = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($BSTR)

$env:PGPASSWORD = $password

Write-Host ""
Write-Host "Step 1: Checking if database 'logistics_core1' exists..." -ForegroundColor Yellow

# Check if database exists
$dbExists = psql -U postgres -lqt 2>&1 | Select-String -Pattern "logistics_core1"

if ($dbExists) {
    Write-Host "✓ Database 'logistics_core1' exists" -ForegroundColor Green
    
    Write-Host ""
    Write-Host "Step 2: Checking tables..." -ForegroundColor Yellow
    
    # List tables
    $tables = psql -U postgres -d logistics_core1 -c "\dt" -t 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        if ($tables -match "users|shipments|warehouses") {
            Write-Host "✓ Tables found in database" -ForegroundColor Green
            Write-Host ""
            Write-Host "Table list:" -ForegroundColor Cyan
            psql -U postgres -d logistics_core1 -c "\dt"
        } else {
            Write-Host "⚠️  Database exists but no tables found" -ForegroundColor Yellow
            Write-Host ""
            $loadSchema = Read-Host "Would you like to load the schema now? (y/n)"
            
            if ($loadSchema -eq "y") {
                Write-Host ""
                Write-Host "Loading schema..." -ForegroundColor Yellow
                $schemaPath = Join-Path $PSScriptRoot "schema\logistics_core1.sql"
                
                if (Test-Path $schemaPath) {
                    psql -U postgres -d logistics_core1 -f $schemaPath
                    if ($LASTEXITCODE -eq 0) {
                        Write-Host "✓ Schema loaded successfully" -ForegroundColor Green
                    } else {
                        Write-Host "✗ Failed to load schema" -ForegroundColor Red
                    }
                } else {
                    Write-Host "✗ Schema file not found: $schemaPath" -ForegroundColor Red
                }
            }
        }
    } else {
        Write-Host "✗ Failed to query database" -ForegroundColor Red
    }
    
} else {
    Write-Host "✗ Database 'logistics_core1' does not exist" -ForegroundColor Red
    Write-Host ""
    $createDb = Read-Host "Would you like to create it now? (y/n)"
    
    if ($createDb -eq "y") {
        Write-Host ""
        Write-Host "Creating database..." -ForegroundColor Yellow
        psql -U postgres -c "CREATE DATABASE logistics_core1;"
        
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✓ Database created" -ForegroundColor Green
            
            Write-Host ""
            Write-Host "Loading schema..." -ForegroundColor Yellow
            $schemaPath = Join-Path $PSScriptRoot "schema\logistics_core1.sql"
            
            if (Test-Path $schemaPath) {
                psql -U postgres -d logistics_core1 -f $schemaPath
                if ($LASTEXITCODE -eq 0) {
                    Write-Host "✓ Schema loaded successfully" -ForegroundColor Green
                } else {
                    Write-Host "✗ Failed to load schema" -ForegroundColor Red
                }
            } else {
                Write-Host "✗ Schema file not found: $schemaPath" -ForegroundColor Red
            }
        } else {
            Write-Host "✗ Failed to create database" -ForegroundColor Red
        }
    }
}

Write-Host ""
Write-Host "Step 3: Updating .env files..." -ForegroundColor Yellow

# Update API Server .env
$apiEnvPath = Join-Path $PSScriptRoot "api-server\.env"
if (Test-Path $apiEnvPath) {
    $content = Get-Content $apiEnvPath
    $content = $content -replace "DATABASE_PASSWORD=.*", "DATABASE_PASSWORD=$password"
    Set-Content $apiEnvPath $content
    Write-Host "✓ Updated API Server .env" -ForegroundColor Green
}

# Update Agents Service .env
$agentsEnvPath = Join-Path $PSScriptRoot "agents-service\.env"
if (Test-Path $agentsEnvPath) {
    $content = Get-Content $agentsEnvPath
    $content = $content -replace "DATABASE_PASSWORD=.*", "DATABASE_PASSWORD=$password"
    Set-Content $agentsEnvPath $content
    Write-Host "✓ Updated Agents Service .env" -ForegroundColor Green
}

# Clear password
$env:PGPASSWORD = ""

Write-Host ""
Write-Host "=== Setup Complete! ===" -ForegroundColor Green
Write-Host ""
Write-Host "You can now start the services:" -ForegroundColor Cyan
Write-Host "  .\start-backend.ps1" -ForegroundColor White
Write-Host ""
Write-Host "Or manually:" -ForegroundColor Cyan
Write-Host "  Terminal 1: cd api-server && npm run dev" -ForegroundColor White
Write-Host "  Terminal 2: cd agents-service && npm run dev" -ForegroundColor White
Write-Host ""

Read-Host "Press Enter to exit"
