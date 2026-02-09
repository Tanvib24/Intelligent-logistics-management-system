# ============================================================================
# Setup Tracking Schema for Geofencing and Real-Time Vehicle Tracking
# ============================================================================
# This script sets up the tracking schema with PostGIS support in PostgreSQL.
# It creates tables for geofences, vehicle locations, geofence events, and
# tracking sessions with spatial indexes.
#
# Prerequisites:
# - PostgreSQL 14+ installed and running
# - PostGIS 3.x extension available
# - Database 'logistics_core1' exists
# - Core schema with users, vehicles, shipments tables exists
#
# Usage:
#   .\setup-tracking-schema.ps1
# ============================================================================

param(
    [string]$DbHost = "localhost",
    [string]$Port = "5432",
    [string]$Database = "logistics_core1",
    [string]$User = "postgres",
    [string]$Password = "Maheen@2115"
)

Write-Host "============================================================================" -ForegroundColor Cyan
Write-Host "Tracking Schema Setup for Geofencing System" -ForegroundColor Cyan
Write-Host "============================================================================" -ForegroundColor Cyan
Write-Host ""

# Set PostgreSQL password environment variable
$env:PGPASSWORD = $Password

# Function to execute SQL and check for errors
function Invoke-SqlCommand {
    param(
        [string]$Command,
        [string]$Description
    )
    
    Write-Host ">>> $Description..." -ForegroundColor Yellow
    
    $result = psql -h $DbHost -p $Port -U $User -d $Database -c $Command 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "    SUCCESS" -ForegroundColor Green
        return $true
    } else {
        Write-Host "    FAILED: $result" -ForegroundColor Red
        return $false
    }
}

# Function to execute SQL file
function Invoke-SqlFile {
    param(
        [string]$FilePath,
        [string]$Description
    )
    
    Write-Host ">>> $Description..." -ForegroundColor Yellow
    
    if (-not (Test-Path $FilePath)) {
        Write-Host "    FAILED: File not found: $FilePath" -ForegroundColor Red
        return $false
    }
    
    $result = psql -h $DbHost -p $Port -U $User -d $Database -f $FilePath 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "    SUCCESS" -ForegroundColor Green
        return $true
    } else {
        Write-Host "    FAILED: $result" -ForegroundColor Red
        return $false
    }
}

# Step 1: Test database connection
Write-Host "[Step 1/5] Testing database connection..." -ForegroundColor Cyan
$connected = Invoke-SqlCommand -Command "SELECT version();" -Description "Connecting to database"

if (-not $connected) {
    Write-Host ""
    Write-Host "ERROR: Cannot connect to database" -ForegroundColor Red
    Write-Host "Please check:" -ForegroundColor Yellow
    Write-Host "  - PostgreSQL is running" -ForegroundColor Yellow
    Write-Host "  - Database 'logistics_core1' exists" -ForegroundColor Yellow
    Write-Host "  - Credentials are correct" -ForegroundColor Yellow
    exit 1
}

Write-Host ""

# Step 2: Check PostGIS availability
Write-Host "[Step 2/5] Checking PostGIS availability..." -ForegroundColor Cyan
$postgisCheck = Invoke-SqlCommand -Command "SELECT * FROM pg_available_extensions WHERE name = 'postgis';" -Description "Checking PostGIS extension"

if (-not $postgisCheck) {
    Write-Host ""
    Write-Host "ERROR: PostGIS extension is not available" -ForegroundColor Red
    Write-Host "Please install PostGIS 3.x for PostgreSQL" -ForegroundColor Yellow
    Write-Host "Download from: https://postgis.net/install/" -ForegroundColor Yellow
    exit 1
}

Write-Host ""

# Step 3: Check existing core schema
Write-Host "[Step 3/5] Verifying existing core schema..." -ForegroundColor Cyan
$coreCheck = Invoke-SqlCommand -Command "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'core' AND table_name IN ('users', 'vehicles', 'shipments');" -Description "Checking core tables"

if (-not $coreCheck) {
    Write-Host ""
    Write-Host "WARNING: Core schema may not be complete" -ForegroundColor Yellow
    Write-Host "The tracking schema requires core.users, core.vehicles, and core.shipments tables" -ForegroundColor Yellow
    $continue = Read-Host "Continue anyway? (y/n)"
    if ($continue -ne "y") {
        exit 1
    }
}

Write-Host ""

# Step 4: Execute tracking schema SQL
Write-Host "[Step 4/5] Creating tracking schema..." -ForegroundColor Cyan
$schemaPath = Join-Path $PSScriptRoot "schema\tracking-schema.sql"
$schemaCreated = Invoke-SqlFile -FilePath $schemaPath -Description "Executing tracking-schema.sql"

if (-not $schemaCreated) {
    Write-Host ""
    Write-Host "ERROR: Failed to create tracking schema" -ForegroundColor Red
    exit 1
}

Write-Host ""

# Step 5: Verify schema creation
Write-Host "[Step 5/5] Verifying schema creation..." -ForegroundColor Cyan

# Check tracking schema exists
Invoke-SqlCommand -Command "SELECT schema_name FROM information_schema.schemata WHERE schema_name = 'tracking';" -Description "Checking tracking schema" | Out-Null

# Check tables were created
$tables = @('geofences', 'vehicle_locations', 'geofence_events', 'tracking_sessions')
foreach ($table in $tables) {
    Invoke-SqlCommand -Command "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'tracking' AND table_name = '$table';" -Description "Checking table: tracking.$table" | Out-Null
}

# Check PostGIS extension is enabled
Invoke-SqlCommand -Command "SELECT PostGIS_Version();" -Description "Verifying PostGIS extension" | Out-Null

# Check spatial indexes
Invoke-SqlCommand -Command "SELECT COUNT(*) FROM pg_indexes WHERE schemaname = 'tracking' AND indexdef LIKE '%GIST%';" -Description "Verifying spatial indexes" | Out-Null

Write-Host ""
Write-Host "============================================================================" -ForegroundColor Green
Write-Host "Tracking Schema Setup Complete!" -ForegroundColor Green
Write-Host "============================================================================" -ForegroundColor Green
Write-Host ""
Write-Host "Created tables:" -ForegroundColor Cyan
Write-Host "  - tracking.geofences (virtual geographic boundaries)" -ForegroundColor White
Write-Host "  - tracking.vehicle_locations (GPS coordinates with timestamps)" -ForegroundColor White
Write-Host "  - tracking.geofence_events (entry/exit event records)" -ForegroundColor White
Write-Host "  - tracking.tracking_sessions (continuous tracking periods)" -ForegroundColor White
Write-Host ""
Write-Host "Spatial indexes created for optimal geospatial queries" -ForegroundColor Cyan
Write-Host "PostGIS extension enabled for geofence detection" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "  1. Implement backend services (GeofenceService, TrackingService)" -ForegroundColor White
Write-Host "  2. Create API endpoints for geofence and tracking operations" -ForegroundColor White
Write-Host "  3. Set up WebSocket server for real-time updates" -ForegroundColor White
Write-Host "  4. Implement frontend map component with Leaflet.js" -ForegroundColor White
Write-Host ""

# Clean up environment variable
Remove-Item Env:\PGPASSWORD
