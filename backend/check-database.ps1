# Check Database Script
# This script checks if the database has all required tables

Write-Host "=== Database Check ===" -ForegroundColor Cyan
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
Write-Host "Checking database 'logistics_core1'..." -ForegroundColor Yellow
Write-Host ""

# List all tables
Write-Host "Tables in database:" -ForegroundColor Cyan
$tables = psql -U postgres -d logistics_core1 -c "\dt" 2>&1

if ($LASTEXITCODE -eq 0) {
    Write-Host $tables
    Write-Host ""
    
    # Count tables
    Write-Host "Checking for required tables..." -ForegroundColor Yellow
    $requiredTables = @(
        "users",
        "msmes",
        "warehouses",
        "drivers",
        "vehicles",
        "shipments",
        "stock_movements",
        "audit_log"
    )
    
    foreach ($table in $requiredTables) {
        $check = psql -U postgres -d logistics_core1 -c "SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = '$table');" -t 2>&1
        if ($check -match "t") {
            Write-Host "  ✓ $table" -ForegroundColor Green
        } else {
            Write-Host "  ✗ $table (missing)" -ForegroundColor Red
        }
    }
    
    Write-Host ""
    Write-Host "Checking row counts..." -ForegroundColor Yellow
    foreach ($table in $requiredTables) {
        $count = psql -U postgres -d logistics_core1 -c "SELECT COUNT(*) FROM $table;" -t 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-Host "  $table : $count rows" -ForegroundColor Gray
        }
    }
    
} else {
    Write-Host "✗ Failed to connect to database" -ForegroundColor Red
    Write-Host $tables
}

# Clear password
$env:PGPASSWORD = ""

Write-Host ""
Read-Host "Press Enter to exit"
