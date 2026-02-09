# Create Admin User Directly in Database
# This script creates an admin user directly in PostgreSQL

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Create Admin User (Direct DB)" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Database configuration
$DB_HOST = "localhost"
$DB_PORT = "5432"
$DB_NAME = "logistics_core1"
$DB_USER = "postgres"
$DB_PASSWORD = "Maheen@2115"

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

# Hash the password using bcrypt (we'll use Node.js for this)
$hashScript = @"
const bcrypt = require('bcrypt');
const password = process.argv[2];
bcrypt.hash(password, 10).then(hash => console.log(hash));
"@

# Save temp script
$tempScript = "temp-hash.js"
$hashScript | Out-File -FilePath $tempScript -Encoding UTF8

# Generate password hash
try {
    $passwordHash = node $tempScript $passwordPlain 2>&1
    Remove-Item $tempScript -ErrorAction SilentlyContinue
    
    if ($LASTEXITCODE -ne 0) {
        throw "Failed to hash password"
    }
} catch {
    Write-Host ""
    Write-Host "Error: Failed to hash password" -ForegroundColor Red
    Write-Host "Make sure Node.js and bcrypt are installed" -ForegroundColor Yellow
    exit 1
}

# Create SQL script
$sqlScript = @"
-- Check if user already exists
DO `$`$
DECLARE
    user_exists INTEGER;
BEGIN
    SELECT COUNT(*) INTO user_exists FROM core.users WHERE email = '$email';
    
    IF user_exists > 0 THEN
        RAISE NOTICE 'User with email $email already exists';
    ELSE
        -- Insert new admin user
        INSERT INTO core.users (user_id, email, password_hash, name, role, is_active, created_at, updated_at)
        VALUES (gen_random_uuid(), '$email', '$passwordHash', '$name', 'Admin', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
        
        RAISE NOTICE 'Admin user created successfully';
    END IF;
END `$`$;
"@

# Save SQL script
$tempSql = "temp-create-admin.sql"
$sqlScript | Out-File -FilePath $tempSql -Encoding UTF8

# Execute SQL
$env:PGPASSWORD = $DB_PASSWORD
try {
    $output = psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f $tempSql 2>&1
    Remove-Item $tempSql -ErrorAction SilentlyContinue
    
    if ($output -like "*already exists*") {
        Write-Host ""
        Write-Host "========================================" -ForegroundColor Yellow
        Write-Host "User Already Exists" -ForegroundColor Yellow
        Write-Host "========================================" -ForegroundColor Yellow
        Write-Host ""
        Write-Host "A user with email '$email' already exists." -ForegroundColor Yellow
        Write-Host "Try logging in or use a different email." -ForegroundColor Cyan
        Write-Host ""
    } elseif ($output -like "*created successfully*") {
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
    } else {
        throw "Unexpected output from database"
    }
} catch {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Red
    Write-Host "Failed to Create Admin User" -ForegroundColor Red
    Write-Host "========================================" -ForegroundColor Red
    Write-Host ""
    Write-Host "Error: $_" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Make sure:" -ForegroundColor Cyan
    Write-Host "  1. PostgreSQL is running" -ForegroundColor White
    Write-Host "  2. Database 'logistics_core1' exists" -ForegroundColor White
    Write-Host "  3. psql command is available in PATH" -ForegroundColor White
    Write-Host ""
} finally {
    Remove-Item $env:PGPASSWORD -ErrorAction SilentlyContinue
}
