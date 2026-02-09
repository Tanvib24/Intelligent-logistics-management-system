# Check User MSME Association
# Usage: .\check-user-msme.ps1 <email> [msme_id]

param(
    [Parameter(Mandatory=$true)]
    [string]$Email,
    
    [Parameter(Mandatory=$false)]
    [string]$MsmeId
)

$env:PGPASSWORD = "Maheen@2115"

Write-Host "`n=== Checking User MSME Association ===" -ForegroundColor Cyan

if ($MsmeId) {
    # Associate user with MSME
    Write-Host "`nAssociating user with MSME..." -ForegroundColor Yellow
    
    # Verify MSME exists
    $msmeCheck = psql -h localhost -U postgres -d logistics_core1 -t -c "SELECT name FROM core.msmes WHERE msme_id = '$MsmeId';"
    
    if ([string]::IsNullOrWhiteSpace($msmeCheck)) {
        Write-Host "❌ MSME not found: $MsmeId" -ForegroundColor Red
        exit 1
    }
    
    # Update user
    $result = psql -h localhost -U postgres -d logistics_core1 -t -c "UPDATE core.users SET msme_id = '$MsmeId' WHERE email = '$Email' RETURNING name;"
    
    if ([string]::IsNullOrWhiteSpace($result)) {
        Write-Host "❌ User not found: $Email" -ForegroundColor Red
        exit 1
    }
    
    Write-Host "✅ User successfully associated with MSME!" -ForegroundColor Green
    Write-Host "   User: $($result.Trim())" -ForegroundColor White
    Write-Host "   MSME: $($msmeCheck.Trim())" -ForegroundColor White
    Write-Host "`n💡 User needs to log out and log back in for changes to take effect." -ForegroundColor Yellow
    
} else {
    # Check user details
    Write-Host "`nUser Details:" -ForegroundColor Yellow
    psql -h localhost -U postgres -d logistics_core1 -c "SELECT user_id, email, name, role, msme_id FROM core.users WHERE email = '$Email';"
    
    Write-Host "`nAvailable MSMEs:" -ForegroundColor Yellow
    psql -h localhost -U postgres -d logistics_core1 -c "SELECT msme_id, name, type FROM core.msmes ORDER BY name;"
    
    Write-Host "`n💡 To associate this user with an MSME, run:" -ForegroundColor Cyan
    Write-Host "   .\check-user-msme.ps1 $Email <msme_id>" -ForegroundColor White
}

$env:PGPASSWORD = $null
