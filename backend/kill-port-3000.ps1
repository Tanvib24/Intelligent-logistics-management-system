# Kill process on port 3000
Write-Host "Finding process on port 3000..." -ForegroundColor Yellow

$process = Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -First 1

if ($process) {
    Write-Host "Found process ID: $process" -ForegroundColor Cyan
    Write-Host "Killing process..." -ForegroundColor Yellow
    Stop-Process -Id $process -Force
    Write-Host "✅ Process killed successfully!" -ForegroundColor Green
    Start-Sleep -Seconds 2
} else {
    Write-Host "No process found on port 3000" -ForegroundColor Yellow
}

Write-Host "`nYou can now restart the backend server with:" -ForegroundColor Cyan
Write-Host "cd msme-smart-logistics/backend/api-server" -ForegroundColor White
Write-Host "npm run dev" -ForegroundColor White
