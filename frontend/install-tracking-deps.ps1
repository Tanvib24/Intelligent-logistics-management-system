# Install Leaflet dependencies for tracking system
Write-Host "Installing Leaflet and related dependencies..." -ForegroundColor Cyan

# Navigate to frontend directory
Set-Location -Path $PSScriptRoot

# Install dependencies (without react-leaflet due to React 19 compatibility)
npm install leaflet@^1.9.4 @types/leaflet@^1.9.8

Write-Host "`nDependencies installed successfully!" -ForegroundColor Green
Write-Host "`nNote: Using vanilla Leaflet (not react-leaflet) for React 19 compatibility." -ForegroundColor Yellow
Write-Host "You can now run 'npm run dev' to start the development server." -ForegroundColor Yellow
