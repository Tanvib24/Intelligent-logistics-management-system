# Fix Login Issue - Set User Passwords

## Problem
Users exist in Supabase Auth but don't have passwords set, causing "Invalid login credentials" error.

## Root Cause
When you created users via Supabase Dashboard SQL Editor, you only created records in `core.users` table. The Supabase Auth users were created but without passwords.

## Solution

### Option 1: Run the Password Setup Script (Recommended)

```powershell
cd msme-smart-logistics\backend
node set-user-passwords.js
```

This will set password `Test@123` for all 5 users:
- driver@test.com
- admin@test.com
- superadmin@test.com
- seller@test.com
- buyer@test.com

### Option 2: Set Passwords Manually via Supabase Dashboard

1. Go to https://supabase.com/dashboard
2. Select your project
3. Go to **Authentication** → **Users**
4. For each user (driver@test.com, admin@test.com, etc.):
   - Click the three dots (⋮) next to the user
   - Click **Reset Password**
   - Set password to `Test@123` (or your preferred password)
   - Click **Update user**

## Test Login

After setting passwords, test the driver login:

```powershell
node test-driver-login.js
```

You should see:
```
✅ Auth successful!
✅ Profile found!
✅ Login successful! User can access driver portal.
```

## Login Credentials

After setup, you can login with:

| Role | Email | Password |
|------|-------|----------|
| Driver | driver@test.com | Test@123 |
| Admin | admin@test.com | Test@123 |
| Super Admin | superadmin@test.com | Test@123 |
| MSME Seller | seller@test.com | Test@123 |
| MSME Buyer | buyer@test.com | Test@123 |

## Next Steps

1. Run `set-user-passwords.js` to set passwords
2. Test login with `test-driver-login.js`
3. Try logging into the frontend at http://localhost:5174
4. Change passwords to something more secure in production
