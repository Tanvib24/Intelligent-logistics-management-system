# Fix Duplicate IDs in Database
# This script checks for and fixes duplicate IDs in the database

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Fix Duplicate IDs in Database" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Database connection details
$DB_HOST = "localhost"
$DB_PORT = "5432"
$DB_NAME = "logistics_core1"
$DB_USER = "postgres"
$DB_PASSWORD = "Maheen@2115"

# Set password environment variable
$env:PGPASSWORD = $DB_PASSWORD

Write-Host "Step 1: Checking for duplicate IDs..." -ForegroundColor Yellow
Write-Host ""

# Check for duplicates in each table
$tables = @(
    @{Schema="core"; Table="vehicles"; IdColumn="vehicle_id"},
    @{Schema="core"; Table="drivers"; IdColumn="driver_id"},
    @{Schema="warehouse"; Table="warehouses"; IdColumn="warehouse_id"},
    @{Schema="core"; Table="shipments"; IdColumn="shipment_id"},
    @{Schema="core"; Table="users"; IdColumn="user_id"},
    @{Schema="core"; Table="msmes"; IdColumn="msme_id"}
)

$hasDuplicates = $false

foreach ($table in $tables) {
    $query = "SELECT $($table.IdColumn), COUNT(*) as count FROM $($table.Schema).$($table.Table) GROUP BY $($table.IdColumn) HAVING COUNT(*) > 1;"
    
    Write-Host "Checking $($table.Schema).$($table.Table)..." -NoNewline
    
    $result = psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -t -c $query 2>&1
    
    if ($result -match "\w") {
        Write-Host " DUPLICATES FOUND!" -ForegroundColor Red
        Write-Host $result -ForegroundColor Red
        $hasDuplicates = $true
    } else {
        Write-Host " OK" -ForegroundColor Green
    }
}

Write-Host ""

if (-not $hasDuplicates) {
    Write-Host "No duplicate IDs found. Your database is clean!" -ForegroundColor Green
    Write-Host ""
    exit 0
}

Write-Host "========================================" -ForegroundColor Yellow
Write-Host "DUPLICATES DETECTED!" -ForegroundColor Yellow
Write-Host "========================================" -ForegroundColor Yellow
Write-Host ""
Write-Host "This will:" -ForegroundColor Yellow
Write-Host "1. Create a backup of your database" -ForegroundColor Yellow
Write-Host "2. Fix duplicate IDs by generating new UUIDs" -ForegroundColor Yellow
Write-Host "3. Add primary key constraints if missing" -ForegroundColor Yellow
Write-Host ""

$confirm = Read-Host "Do you want to proceed? (yes/no)"

if ($confirm -ne "yes") {
    Write-Host "Operation cancelled." -ForegroundColor Yellow
    exit 0
}

Write-Host ""
Write-Host "Step 2: Creating database backup..." -ForegroundColor Yellow

$backupFile = "backup_before_fix_$(Get-Date -Format 'yyyyMMdd_HHmmss').sql"
$backupPath = Join-Path $PSScriptRoot $backupFile

pg_dump -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f $backupPath 2>&1

if ($LASTEXITCODE -eq 0) {
    Write-Host "Backup created: $backupFile" -ForegroundColor Green
} else {
    Write-Host "Backup failed! Aborting." -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Step 3: Fixing duplicate IDs..." -ForegroundColor Yellow

# Run the fix script
$sqlFile = Join-Path $PSScriptRoot "fix-duplicate-ids.sql"
psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f $sqlFile

if ($LASTEXITCODE -eq 0) {
    Write-Host "Duplicate IDs fixed successfully!" -ForegroundColor Green
} else {
    Write-Host "Fix failed! Check the error messages above." -ForegroundColor Red
    Write-Host "You can restore from backup: $backupFile" -ForegroundColor Yellow
    exit 1
}

Write-Host ""
Write-Host "Step 4: Verifying fix..." -ForegroundColor Yellow
Write-Host ""

# Verify no duplicates remain
foreach ($table in $tables) {
    $query = "SELECT COUNT(*) as total, COUNT(DISTINCT $($table.IdColumn)) as unique_ids FROM $($table.Schema).$($table.Table);"
    
    $result = psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -t -c $query 2>&1
    
    if ($result -match "(\d+)\s*\|\s*(\d+)") {
        $total = $matches[1].Trim()
        $unique = $matches[2].Trim()
        
        if ($total -eq $unique) {
            Write-Host "$($table.Schema).$($table.Table): $total rows, all unique" -ForegroundColor Green
        } else {
            Write-Host "$($table.Schema).$($table.Table): $total rows, $unique unique (STILL HAS DUPLICATES!)" -ForegroundColor Red
        }
    }
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "Fix Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. Restart your backend server" -ForegroundColor White
Write-Host "2. Refresh your frontend browser page" -ForegroundColor White
Write-Host "3. The duplicate key warning should be gone" -ForegroundColor White
Write-Host ""
Write-Host "Backup saved to: $backupFile" -ForegroundColor Cyan
Write-Host ""

# Clear password
$env:PGPASSWORD = ""
