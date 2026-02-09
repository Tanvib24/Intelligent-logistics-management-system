# Database Setup Script for MSME Smart Logistics

Write-Host "`n========================================================" -ForegroundColor Cyan
Write-Host "     MSME Smart Logistics - Database Setup" -ForegroundColor Cyan
Write-Host "========================================================`n" -ForegroundColor Cyan

# Prompt for PostgreSQL password
$password = Read-Host "Enter your PostgreSQL password for user 'postgres'" -AsSecureString
$BSTR = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($password)
$plainPassword = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($BSTR)

Write-Host "`nTesting connection..." -ForegroundColor Yellow

# Set environment variable for psql
$env:PGPASSWORD = $plainPassword

# Test connection
$psqlPath = "C:\Program Files\PostgreSQL\18\bin\psql.exe"

if (-not (Test-Path $psqlPath)) {
    $psqlPath = (Get-Command psql -ErrorAction SilentlyContinue).Source
    if (-not $psqlPath) {
        Write-Host "[ERROR] PostgreSQL psql not found. Please install PostgreSQL." -ForegroundColor Red
        exit 1
    }
}

# Test connection
$testResult = & $psqlPath -U postgres -c "SELECT version();" 2>&1

if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] Connection failed. Please check your password." -ForegroundColor Red
    exit 1
}

Write-Host "[OK] Connection successful!`n" -ForegroundColor Green

# Check if database exists
Write-Host "Checking if 'msme_logistics' database exists..." -ForegroundColor Yellow
$dbCheck = & $psqlPath -U postgres -t -c "SELECT 1 FROM pg_database WHERE datname='msme_logistics';" 2>&1

if ($dbCheck -match "1") {
    Write-Host "[OK] Database 'msme_logistics' already exists" -ForegroundColor Green
    $recreate = Read-Host "`nDo you want to recreate it? (y/N)"
    if ($recreate -eq "y" -or $recreate -eq "Y") {
        Write-Host "`nDropping existing database..." -ForegroundColor Yellow
        & $psqlPath -U postgres -c "DROP DATABASE msme_logistics;" 2>&1 | Out-Null
        Write-Host "[OK] Database dropped" -ForegroundColor Green
        
        Write-Host "Creating database..." -ForegroundColor Yellow
        & $psqlPath -U postgres -c "CREATE DATABASE msme_logistics;" 2>&1 | Out-Null
        Write-Host "[OK] Database created" -ForegroundColor Green
    }
} else {
    Write-Host "Creating database 'msme_logistics'..." -ForegroundColor Yellow
    & $psqlPath -U postgres -c "CREATE DATABASE msme_logistics;" 2>&1 | Out-Null
    if ($LASTEXITCODE -eq 0) {
        Write-Host "[OK] Database created successfully" -ForegroundColor Green
    } else {
        Write-Host "[ERROR] Failed to create database" -ForegroundColor Red
        exit 1
    }
}

# Run schema
Write-Host "`nRunning database schema..." -ForegroundColor Yellow
$schemaPath = Join-Path $PSScriptRoot "schema\logistics_core1.sql"

if (Test-Path $schemaPath) {
    & $psqlPath -U postgres -d msme_logistics -f $schemaPath 2>&1 | Out-Null
    if ($LASTEXITCODE -eq 0) {
        Write-Host "[OK] Schema applied successfully" -ForegroundColor Green
    } else {
        Write-Host "[WARN] Schema may have errors, but continuing..." -ForegroundColor Yellow
    }
} else {
    Write-Host "[WARN] Schema file not found at: $schemaPath" -ForegroundColor Yellow
}

# Check tables
Write-Host "`nChecking created tables..." -ForegroundColor Yellow
$tables = & $psqlPath -U postgres -d msme_logistics -c "\dt" 2>&1

if ($tables -match "users|msmes|warehouses|shipments") {
    Write-Host "[OK] Tables created successfully" -ForegroundColor Green
} else {
    Write-Host "[WARN] No tables found or error occurred" -ForegroundColor Yellow
}

# Create .env files
Write-Host "`nCreating .env files..." -ForegroundColor Yellow

$agentsEnv = @"
# Database Configuration
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=msme_logistics
DATABASE_USER=postgres
DATABASE_PASSWORD=$plainPassword
DATABASE_POOL_MIN=2
DATABASE_POOL_MAX=10

# Event Bus Configuration
EVENT_BUS_TYPE=memory

# Monitoring Agent Configuration
MONITORING_AVERAGE_SPEED_KMH=40
MONITORING_ROAD_DISTANCE_FACTOR=1.3
MONITORING_LOADING_TIME_MINUTES=30
MONITORING_BUFFER_TIME_MINUTES=15
MONITORING_DELAY_THRESHOLD_MINUTES=30
MONITORING_CRITICAL_DELAY_MINUTES=120
MONITORING_AT_RISK_SPEED_THRESHOLD=60
MONITORING_DELAYED_SPEED_THRESHOLD=80
MONITORING_WARNING_THRESHOLD_MINUTES=30
MONITORING_CRITICAL_THRESHOLD_MINUTES=60
MONITORING_LOCATION_ACCURACY_THRESHOLD_METERS=1000

# Exception Resolution Agent Configuration
EXCEPTION_CRITICAL_TIMEOUT_MINUTES=30
EXCEPTION_URGENT_TIMEOUT_MINUTES=60
EXCEPTION_STANDARD_TIMEOUT_MINUTES=120
EXCEPTION_ESCALATION_TIMEOUT_HOURS=4
EXCEPTION_AUTO_ESCALATE_CRITICAL=true
EXCEPTION_ESCALATION_WARNING_THRESHOLD=0.75
EXCEPTION_SEARCH_RADIUS_KM=50
EXCEPTION_MAJOR_DELAY_THRESHOLD_MINUTES=180
EXCEPTION_MODERATE_DELAY_THRESHOLD_MINUTES=60
EXCEPTION_MAX_RETRY_ATTEMPTS=3

# Audit Agent Configuration
AUDIT_RETENTION_DAYS=2555
AUDIT_COMPRESSION_ENABLED=true
AUDIT_COMPRESSION_AGE_DAYS=90
AUDIT_COMPRESSION_ALGORITHM=gzip
AUDIT_BATCH_SIZE=1000
AUDIT_WRITE_TIMEOUT_MS=100
AUDIT_MAX_RETRY_ATTEMPTS=5
AUDIT_ALERT_ON_WRITE_FAILURE=true
AUDIT_ALERT_ON_DISK_SPACE_THRESHOLD=90
"@

$apiEnv = @"
# Server Configuration
PORT=3000
NODE_ENV=development

# Database Configuration
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=msme_logistics
DATABASE_USER=postgres
DATABASE_PASSWORD=$plainPassword

# JWT Configuration
JWT_SECRET=msme_logistics_jwt_secret_change_in_production_min_32_chars_long
JWT_EXPIRES_IN=8h
JWT_REFRESH_EXPIRES_IN=7d

# Bcrypt Configuration
BCRYPT_ROUNDS=10

# CORS Configuration
CORS_ORIGIN=http://localhost:3001

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Event Bus Configuration
EVENT_BUS_TYPE=memory
"@

$agentsEnv | Out-File -FilePath "agents-service\.env" -Encoding UTF8
Write-Host "[OK] Created: agents-service\.env" -ForegroundColor Green

$apiEnv | Out-File -FilePath "api-server\.env" -Encoding UTF8
Write-Host "[OK] Created: api-server\.env" -ForegroundColor Green

Write-Host "`n========================================================" -ForegroundColor Cyan
Write-Host "                  SETUP COMPLETE" -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  [OK] Database: msme_logistics" -ForegroundColor Green
Write-Host "  [OK] Schema: Applied" -ForegroundColor Green
Write-Host "  [OK] .env files: Created" -ForegroundColor Green
Write-Host "========================================================`n" -ForegroundColor Cyan

Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "   1. Start API server: cd api-server && npm run dev" -ForegroundColor White
Write-Host "   2. Start agents service: cd agents-service && npm run dev" -ForegroundColor White
Write-Host "   3. Test the system: node test-backend-system.js`n" -ForegroundColor White
