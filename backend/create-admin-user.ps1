# Create Admin User
# This script creates an admin user via the API

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Create Admin User" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if backend is running
Write-Host "Checking if backend is running..." -NoNewline
try {
    $response = Invoke-WebRequest -Uri "http://localhost:3000/health" -Method GET -UseBasicParsing -ErrorAction SilentlyContinue -TimeoutSec 2
    Write-Host " OK" -ForegroundColor Green
} catch {
    Write-Host " NOT RUNNING" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please start the backend server first:" -ForegroundColor Yellow
    Write-Host "  cd msme-smart-logistics/backend/api-server" -ForegroundColor White
    Write-Host "  npm start" -ForegroundColor White
    Write-Host ""
    exit 1
}

Write-Host ""
Write-Host "Enter admin user details:" -ForegroundColor Yellow
Write-Host ""

# Get user input
$name = Read-Host "Name (e.g., Admin User)"
if ([string]::IsNullOrWhiteSpace($name)) {
    $name = "Admin User"
}

$email = Read-Host "Email (e.g., admin@example.com)"
if ([string]::IsNullOrWhiteSpace($email)) {
    $email = "admin@example.com"
}

$password = Read-Host "Password (e.g., Admin@123)" -AsSecureString
$passwordPlain = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($password))
if ([string]::IsNullOrWhiteSpace($passwordPlain)) {
    $passwordPlain = "Admin@123"
}

Write-Host ""
Write-Host "Creating admin user..." -ForegroundColor Yellow

# Create request body
$body = @{
    name = $name
    email = $email
    password = $passwordPlain
    role = "admin"
} | ConvertTo-Json

# Make API request
try {
    $response = Invoke-RestMethod -Uri "http://localhost:3000/api/auth/register" `
        -Method POST `
        -Body $body `
        -ContentType "application/json"
    
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "Admin User Created Successfully!" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "Login Credentials:" -ForegroundColor Cyan
    Write-Host "  Email:    $email" -ForegroundColor White
    Write-Host "  Password: $passwordPlain" -ForegroundColor White
    Write-Host "  Role:     Admin" -ForegroundColor White
    Write-Host ""
    Write-Host "Login URL:" -ForegroundColor Cyan
    Write-Host "  http://localhost:5173" -ForegroundColor White
    Write-Host ""
    Write-Host "As an Admin, you can:" -ForegroundColor Cyan
    Write-Host "  - View all vehicles, drivers, warehouses, shipments" -ForegroundColor Green
    Write-Host "  - Create, edit, and delete any entity" -ForegroundColor Green
    Write-Host "  - Access all MSMEs data" -ForegroundColor Green
    Write-Host "  - Manage system-wide operations" -ForegroundColor Green
    Write-Host ""
    
} catch {
    $errorMessage = $_.Exception.Message
    $errorResponse = $_.ErrorDetails.Message
    
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Red
    Write-Host "Failed to Create Admin User" -ForegroundColor Red
    Write-Host "========================================" -ForegroundColor Red
    Write-Host ""
    
    if ($errorResponse) {
        $errorObj = $errorResponse | ConvertFrom-Json
        Write-Host "Error: $($errorObj.message)" -ForegroundColor Yellow
        
        if ($errorObj.message -like "*already exists*") {
            Write-Host ""
            Write-Host "This email is already registered." -ForegroundColor Yellow
            Write-Host "Try logging in with:" -ForegroundColor Cyan
            Write-Host "  Email:    $email" -ForegroundColor White
            Write-Host "  Password: (your existing password)" -ForegroundColor White
            Write-Host ""
            Write-Host "Or use a different email address." -ForegroundColor Cyan
        }
    } else {
        Write-Host "Error: $errorMessage" -ForegroundColor Yellow
    }
    Write-Host ""
}
