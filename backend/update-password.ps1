# Update Database Password Script
# This script updates the database password in both .env files

Write-Host "=== Update Database Password ===" -ForegroundColor Cyan
Write-Host ""
Write-Host "Enter your PostgreSQL password:" -ForegroundColor Yellow
$password = Read-Host

# Update API Server .env
$apiEnvPath = Join-Path $PSScriptRoot "api-server\.env"
if (Test-Path $apiEnvPath) {
    $content = Get-Content $apiEnvPath
    $content = $content -replace "DATABASE_PASSWORD=.*", "DATABASE_PASSWORD=$password"
    Set-Content $apiEnvPath $content
    Write-Host "✓ Updated API Server .env" -ForegroundColor Green
} else {
    Write-Host "✗ API Server .env not found" -ForegroundColor Red
}

# Update Agents Service .env
$agentsEnvPath = Join-Path $PSScriptRoot "agents-service\.env"
if (Test-Path $agentsEnvPath) {
    $content = Get-Content $agentsEnvPath
    $content = $content -replace "DATABASE_PASSWORD=.*", "DATABASE_PASSWORD=$password"
    Set-Content $agentsEnvPath $content
    Write-Host "✓ Updated Agents Service .env" -ForegroundColor Green
} else {
    Write-Host "✗ Agents Service .env not found" -ForegroundColor Red
}

Write-Host ""
Write-Host "✓ Password updated in both services!" -ForegroundColor Green
Write-Host ""
Write-Host "You can now start the services:" -ForegroundColor Cyan
Write-Host "  Terminal 1: cd api-server && npm run dev" -ForegroundColor White
Write-Host "  Terminal 2: cd agents-service && npm run dev" -ForegroundColor White
Write-Host ""
