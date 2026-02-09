# Admin Login Guide

## Quick Start - Create Admin User

### Option 1: Using PowerShell Script (Recommended)

1. **Start the backend server** (if not already running):
   ```powershell
   cd msme-smart-logistics/backend/api-server
   npm start
   ```

2. **Run the admin creation script**:
   ```powershell
   cd msme-smart-logistics/backend
   .\create-admin-user.ps1
   ```

3. **Enter details** when prompted:
   - Name: `Admin User` (or your preferred name)
   - Email: `admin@example.com` (or your preferred email)
   - Password: `Admin@123` (or your preferred password)

4. **Login** at `http://localhost:5173` with your credentials

### Option 2: Using the Registration Page

1. **Open the frontend**: `http://localhost:5173`

2. **Click "Register"** (or go to `http://localhost:5173/register`)

3. **Fill in the form**:
   - Name: `Admin User`
   - Email: `admin@example.com`
   - Password: `Admin@123`
   - Role: Select **"Admin"** from dropdown

4. **Click "Register"**

5. **Login** with your new credentials

### Option 3: Using cURL (Command Line)

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Admin User",
    "email": "admin@example.com",
    "password": "Admin@123",
    "role": "Admin"
  }'
```

## User Roles Explained

### Super_Admin
- **Highest level access**
- Can manage everything including other admins
- System-wide configuration access
- Not currently used in the frontend

### Admin
- **Full system access**
- View and manage all entities (vehicles, drivers, warehouses, shipments)
- Access data from all MSMEs
- Create, edit, delete any entity
- **This is what you want for testing!**

### MSME_Seller
- **Limited to their own MSME**
- Can only see their own warehouses, shipments
- Can create shipments from their warehouses
- Cannot see other MSMEs' data

### MSME_Buyer
- **Limited to their own MSME**
- Can view shipments destined for them
- Cannot create shipments
- Read-only access to relevant data

### Driver
- **Limited to assigned shipments**
- Can only see shipments assigned to them
- Can update delivery status
- Cannot access other drivers' shipments

## Login Process

### Step 1: Ensure Servers are Running

**Backend:**
```powershell
cd msme-smart-logistics/backend/api-server
npm start
```
Should show: `Server running on port 3000`

**Frontend:**
```powershell
cd msme-smart-logistics/frontend
npm run dev
```
Should show: `Local: http://localhost:5173/`

### Step 2: Open Browser

Navigate to: `http://localhost:5173`

### Step 3: Login

1. Enter your email: `admin@example.com`
2. Enter your password: `Admin@123`
3. Click "Login"

### Step 4: Verify Admin Access

After login, you should see:
- **Dashboard** with all statistics
- **Vehicles** page showing all vehicles
- **Drivers** page showing all drivers
- **Warehouses** page showing all warehouses
- **Shipments** page showing all shipments

## Troubleshooting

### "Email already exists"

If you get this error, the email is already registered. Either:

**Option A: Login with existing credentials**
- Try logging in with the email and password you used before

**Option B: Check existing users**
```powershell
# Connect to database
psql -U postgres -d logistics_core1

# List all users
SELECT user_id, email, name, role FROM core.users;

# Exit
\q
```

**Option C: Use a different email**
- Try `admin2@example.com` or another email

### "Cannot connect to server"

**Backend not running:**
```powershell
cd msme-smart-logistics/backend/api-server
npm start
```

**Frontend not running:**
```powershell
cd msme-smart-logistics/frontend
npm run dev
```

### "Invalid credentials"

- Double-check your email and password
- Passwords are case-sensitive
- Make sure you're using the correct email

### "403 Forbidden" after login

Your user might not have Admin role. Check the database:

```sql
-- Connect to database
psql -U postgres -d logistics_core1

-- Check your user's role
SELECT email, role FROM core.users WHERE email = 'admin@example.com';

-- Update role to Admin if needed
UPDATE core.users SET role = 'Admin' WHERE email = 'admin@example.com';
```

### Can't see any data

**If you're logged in as Admin but see no data:**

1. **Check if data exists in database:**
   ```powershell
   cd msme-smart-logistics/backend
   node test-api-data.js
   ```

2. **Check browser console** (F12) for errors

3. **Check API responses** in Network tab:
   - Should return `{ success: true, data: { vehicles: [...] } }`

4. **Verify you're logged in as Admin:**
   - Check localStorage in browser DevTools
   - Should have a token stored

## Default Test Credentials

If you used the script with defaults:

```
Email:    admin@example.com
Password: Admin@123
Role:     Admin
```

## Creating Multiple Admin Users

You can create multiple admin users with different emails:

```powershell
# Run the script multiple times with different emails
.\create-admin-user.ps1

# Or use cURL
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Admin 2",
    "email": "admin2@example.com",
    "password": "Admin@123",
    "role": "Admin"
  }'
```

## Security Notes

### For Development

The default credentials (`admin@example.com` / `Admin@123`) are fine for local development and testing.

### For Production

**IMPORTANT:** Before deploying to production:

1. **Change default passwords**
2. **Use strong passwords** (12+ characters, mixed case, numbers, symbols)
3. **Use real email addresses**
4. **Enable email verification**
5. **Add rate limiting** to prevent brute force attacks
6. **Use HTTPS** for all connections
7. **Implement 2FA** for admin accounts

## What Admins Can Do

As an Admin user, you have full access to:

### Dashboard
- View total counts of all entities
- See active shipments
- Monitor system-wide statistics

### Vehicles
- View all vehicles in the system
- Create new vehicles
- Edit vehicle details
- Delete vehicles
- Assign drivers to vehicles

### Drivers
- View all drivers
- Create new driver accounts
- Edit driver information
- Delete drivers
- See driver performance metrics

### Warehouses
- View all warehouses (from all MSMEs)
- Create new warehouses
- Edit warehouse details
- Delete warehouses
- Manage stock levels

### Shipments
- View all shipments (from all MSMEs)
- Create new shipments
- Edit shipment details
- Delete shipments
- Assign drivers and vehicles
- Track delivery status

## Next Steps

After logging in as Admin:

1. **Check the Dashboard** - Verify you can see statistics
2. **Browse all pages** - Vehicles, Drivers, Warehouses, Shipments
3. **Test CRUD operations** - Create, edit, delete entities
4. **Verify data visibility** - Ensure all data is showing correctly
5. **Test the duplicate key fix** - Run `.\check-duplicate-ids.ps1` if needed

## Quick Reference

| Action | Command |
|--------|---------|
| Create Admin | `.\create-admin-user.ps1` |
| Start Backend | `cd backend/api-server && npm start` |
| Start Frontend | `cd frontend && npm run dev` |
| Login URL | `http://localhost:5173` |
| Check Users | `psql -U postgres -d logistics_core1 -c "SELECT * FROM core.users;"` |
| Check Duplicates | `.\check-duplicate-ids.ps1` |
| Fix Duplicates | `.\fix-duplicate-ids.ps1` |

## Support

If you encounter any issues:

1. Check the browser console (F12) for errors
2. Check the backend terminal for error messages
3. Verify both servers are running
4. Check the database connection
5. Review the troubleshooting section above
