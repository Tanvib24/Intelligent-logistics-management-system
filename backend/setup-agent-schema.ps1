# ============================================================================
# Setup Agent State Schema - PowerShell Script
# ============================================================================
# This script creates the agent state tables in the PostgreSQL database.
# ============================================================================

Write-Host "=== Agent State Schema Setup ===" -ForegroundColor Cyan
Write-Host ""

# Load environment variables from .env file
$envFile = Join-Path $PSScriptRoot "api-server\.env"
if (Test-Path $envFile) {
    Write-Host "Loading environment variables from .env..." -ForegroundColor Yellow
    Get-Content $envFile | ForEach-Object {
        if ($_ -match '^\s*([^#][^=]+)=(.*)$') {
            $key = $matches[1].Trim()
            $value = $matches[2].Trim()
            [Environment]::SetEnvironmentVariable($key, $value, "Process")
        }
    }
} else {
    Write-Host "Warning: .env file not found at $envFile" -ForegroundColor Yellow
}

# Get database connection details
$dbHost = $env:DB_HOST
$dbPort = $env:DB_PORT
$dbName = $env:DB_NAME
$dbUser = $env:DB_USER
$dbPassword = $env:DB_PASSWORD

if (-not $dbHost -or -not $dbName -or -not $dbUser) {
    Write-Host "Error: Database connection details not found in environment variables" -ForegroundColor Red
    Write-Host "Please ensure DB_HOST, DB_NAME, and DB_USER are set in .env file" -ForegroundColor Red
    exit 1
}

Write-Host "Database: $dbName" -ForegroundColor Green
Write-Host "Host: $dbHost" -ForegroundColor Green
Write-Host "User: $dbUser" -ForegroundColor Green
Write-Host ""

# Set PGPASSWORD environment variable
$env:PGPASSWORD = $dbPassword

# Run the schema script
$schemaFile = Join-Path $PSScriptRoot "schema\agent-state-schema.sql"

if (-not (Test-Path $schemaFile)) {
    Write-Host "Error: Schema file not found at $schemaFile" -ForegroundColor Red
    exit 1
}

Write-Host "Running agent state schema script..." -ForegroundColor Yellow
Write-Host ""

try {
    $result = psql -h $dbHost -p $dbPort -U $dbUser -d $dbName -f $schemaFile 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Host "=== Schema Setup Complete ===" -ForegroundColor Green
        Write-Host ""
        Write-Host "Created tables:" -ForegroundColor Cyan
        Write-Host "  - tracking.agent_metrics" -ForegroundColor White
        Write-Host "  - tracking.agent_proposals" -ForegroundColor White
        Write-Host "  - tracking.audit_records" -ForegroundColor White
        Write-Host ""
        Write-Host "The agents can now persist their state to the database." -ForegroundColor Green
    } else {
        Write-Host ""
        Write-Host "Error: Schema setup failed" -ForegroundColor Red
        Write-Host $result -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host ""
    Write-Host "Error: Failed to execute schema script" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
} finally {
    # Clear PGPASSWORD
    $env:PGPASSWORD = $null
}
