# Backend Server Restart Instructions

## Fixes Applied

1. ✅ Updated auth middleware to use Supabase JWT verification
2. ✅ Changed database host to pooler connection (more reliable)
3. ✅ Added fallback logic for database connection issues

## Restart Steps

1. **Stop any running backend** (if you have one running, press Ctrl+C)

2. **Start the backend server:**
   ```powershell
   cd msme-smart-logistics/backend/api-server
   npm run dev
   ```

3. **Wait for these messages:**
   ```
   ✅ Supabase client initialized successfully
   Server running on port 3000
   ```

4. **Test the login:**
   - Open browser to `http://localhost:5173`
   - Login with: `superadmin@test.com` / `Test@123`
   - Dashboard should load and stay on the page

## If You Still See Errors

If you see `ENOTFOUND` errors, it means your network can't reach Supabase. Try:

1. Check your internet connection
2. Disable VPN if you're using one
3. Check Windows Firewall settings
4. Try restarting your computer

## Test Script

After the server starts, run this to verify:
```powershell
cd msme-smart-logistics/backend
node test-superadmin-login.js
```

Expected output:
```
✅ Login successful!
✅ Dashboard stats retrieved successfully!
```
