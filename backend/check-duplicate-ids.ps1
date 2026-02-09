# Check for Duplicate IDs in Database
# This script only checks for duplicates without making any changes

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Check for Duplicate IDs" -ForegroundColor Cyan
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

# Check for duplicates in each table
$tables = @(
    @{Schema="core"; Table="vehicles"; IdColumn="vehicle_id"; Name="Vehicles"},
    @{Schema="core"; Table="drivers"; IdColumn="driver_id"; Name="Drivers"},
    @{Schema="warehouse"; Table="warehouses"; IdColumn="warehouse_id"; Name="Warehouses"},
    @{Schema="core"; Table="shipments"; IdColumn="shipment_id"; Name="Shipments"},
    @{Schema="core"; Table="users"; IdColumn="user_id"; Name="Users"},
    @{Schema="core"; Table="msmes"; IdColumn="msme_id"; Name="MSMEs"}
)

$hasDuplicates = $false
$duplicateDetails = @()

foreach ($table in $tables) {
    Write-Host "Checking $($table.Name)..." -NoNewline
    
    # Check for duplicates
    $query = "SELECT $($table.IdColumn), COUNT(*) as count FROM $($table.Schema).$($table.Table) GROUP BY $($table.IdColumn) HAVING COUNT(*) > 1;"
    
    $result = psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -t -c $query 2>&1
    
    if ($result -match "\w") {
        Write-Host " DUPLICATES FOUND!" -ForegroundColor Red
        $hasDuplicates = $true
        
        # Get details
        $lines = $result -split "`n" | Where-Object { $_ -match "\w" }
        foreach ($line in $lines) {
            if ($line -match "([a-f0-9-]+)\s*\|\s*(\d+)") {
                $id = $matches[1].Trim()
                $count = $matches[2].Trim()
                $duplicateDetails += @{
                    Table = $table.Name
                    ID = $id
                    Count = $count
                }
                Write-Host "  - ID: $id appears $count times" -ForegroundColor Yellow
            }
        }
    } else {
        Write-Host " OK" -ForegroundColor Green
    }
    
    # Get total count
    $countQuery = "SELECT COUNT(*) as total, COUNT(DISTINCT $($table.IdColumn)) as unique_ids FROM $($table.Schema).$($table.Table);"
    $countResult = psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -t -c $countQuery 2>&1
    
    if ($countResult -match "(\d+)\s*\|\s*(\d+)") {
        $total = $matches[1].Trim()
        $unique = $matches[2].Trim()
        Write-Host "  Total rows: $total, Unique IDs: $unique" -ForegroundColor Gray
    }
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan

if (-not $hasDuplicates) {
    Write-Host "Result: No duplicate IDs found!" -ForegroundColor Green
    Write-Host "Your database is clean." -ForegroundColor Green
} else {
    Write-Host "Result: DUPLICATES DETECTED!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Summary:" -ForegroundColor Yellow
    foreach ($detail in $duplicateDetails) {
        Write-Host "  $($detail.Table): ID $($detail.ID) appears $($detail.Count) times" -ForegroundColor Yellow
    }
    Write-Host ""
    Write-Host "To fix these duplicates, run:" -ForegroundColor Cyan
    Write-Host "  .\fix-duplicate-ids.ps1" -ForegroundColor White
    Write-Host ""
    Write-Host "This will:" -ForegroundColor Cyan
    Write-Host "  1. Create a backup of your database" -ForegroundColor White
    Write-Host "  2. Generate new unique IDs for duplicate entries" -ForegroundColor White
    Write-Host "  3. Add primary key constraints if missing" -ForegroundColor White
}

Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Clear password
$env:PGPASSWORD = ""
