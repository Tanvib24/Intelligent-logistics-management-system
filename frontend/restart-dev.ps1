# Restart the development server
Write-Host "Stopping any running dev servers..." -ForegroundColor Yellow

# Kill any node processes running on port 5173
$processes = Get-NetTCPConnection -LocalPort 5173 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique
if ($processes) {
    foreach ($proc in $processes) {
        Stop-Process -Id $proc -Force -ErrorAction SilentlyContinue
        Write-Host "Stopped process $proc" -ForegroundColor Green
    }
}

Write-Host "`nStarting development server..." -ForegroundColor Cyan
npm run dev
