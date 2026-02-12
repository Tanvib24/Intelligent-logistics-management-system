# Team Setup Guide - Login Issues

## Problem
Your friend has the same project but cannot login with driver credentials.

## Root Causes & Solutions

### 1. Missing Frontend Code Updates

The login redirect fix requires updated frontend code. Your friend needs to pull the latest changes:

**Files that MUST be updated:**
- `frontend/src/services/auth.service.ts` - Updated to use `session.access_token`
- `frontend/src/pages/Login.tsx` - Updated to use `window.location.href = '/'`
- `frontend/src/App.tsx` - Updated with user state management

**Solution:**
```powershell
# Pull latest code
git pull origin main

# Reinstall dependencies (if package.json changed)
cd frontend
npm install

# Restart frontend
npm run dev
```

### 2. Missing Environment Variables

Your friend needs the correct `.env` files with Supabase credentials.

**Required files:**
- `backend/api-server/.env`
- `frontend/.env`

**Backend `.env` should have:**
```env
# Supabase Configuration
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_ANON_KEY=your-anon-key

# Database Configuration (Direct Connection - NOT Pooler)
DATABASE_HOST=aws-0-ap-south-1.supabase.com
DATABASE_PORT=5432
DATABASE_NAME=postgres
DATABASE_USER=postgres.your-project-ref
DATABASE_PASSWORD=your-database-password
DATABASE_SSL=true

# Server Configuration
PORT=3000
NODE_ENV=development
```

**Frontend `.env` should have:**
```env
VITE_API_URL=http://localhost:3000/api
```

**Solution:**
Share your `.env` files with your friend (via secure channel, not git).

### 3. Backend Not Running

Your friend might not have the backend server running.

**Solution:**
```powershell
cd backend/api-server
npm install
npm start
```

Check if server is running on `http://localhost:3000`

### 4. Browser Cache Issues

Old cached code might be causing issues.

**Solution:**
1. Open browser DevTools (F12)
2. Right-click the refresh button
3. Select "Empty Cache and Hard Reload"
4. Or press Ctrl+Shift+Delete and clear cache

### 5. Database Schema Mismatch

If your friend is using a different Supabase project, they need to run the user creation SQL.

**Solution:**
Run this SQL in Supabase SQL Editor:
```sql
-- Copy users from core.users to public.users
INSERT INTO public.users (user_id, email, password_hash, name, role, msme_id, driver_id, is_active, created_at, updated_at, last_login_at)
SELECT user_id, email, password_hash, name, role, msme_id, driver_id, is_active, created_at, updated_at, last_login_at
FROM core.users
ON CONFLICT (user_id) DO UPDATE SET
  email = EXCLUDED.email,
  name = EXCLUDED.name,
  role = EXCLUDED.role,
  msme_id = EXCLUDED.msme_id,
  driver_id = EXCLUDED.driver_id,
  is_active = EXCLUDED.is_active,
  updated_at = EXCLUDED.updated_at,
  last_login_at = EXCLUDED.last_login_at;
```

### 6. Wrong API URL

Frontend might be pointing to wrong backend URL.

**Solution:**
Check `frontend/.env`:
```env
VITE_API_URL=http://localhost:3000/api
```

And verify in browser console (F12) that API calls go to `http://localhost:3000/api/auth/login`

## Quick Checklist for Your Friend

- [ ] Pull latest code from git
- [ ] Copy `.env` files from you
- [ ] Install dependencies: `npm install` in both frontend and backend
- [ ] Start backend: `cd backend/api-server && npm start`
- [ ] Start frontend: `cd frontend && npm run dev`
- [ ] Clear browser cache (Ctrl+Shift+Delete)
- [ ] Try login with: driver@test.com / Test@123
- [ ] Check browser console (F12) for errors

## Testing Login

1. Open browser to `http://localhost:5174/login`
2. Open DevTools (F12) → Network tab
3. Enter credentials: driver@test.com / Test@123
4. Click "Sign In"
5. Check Network tab for `/api/auth/login` request
6. Should see response with `session.access_token`
7. Should redirect to driver dashboard

## Common Errors & Fixes

### Error: "Network Error" or "ERR_CONNECTION_REFUSED"
**Cause:** Backend not running
**Fix:** Start backend server

### Error: "Invalid credentials"
**Cause:** User doesn't exist in database
**Fix:** Run the SQL script to copy users to public.users

### Error: "Login successful but stays on login page"
**Cause:** Old frontend code
**Fix:** Pull latest code and clear browser cache

### Error: "Cannot read property 'access_token' of undefined"
**Cause:** Old auth.service.ts code
**Fix:** Update `frontend/src/services/auth.service.ts` with latest code

## Sharing Setup with Team

**Option 1: Share via Git**
```powershell
# Commit and push your changes
git add .
git commit -m "Fix login redirect and auth flow"
git push origin main

# Friend pulls changes
git pull origin main
```

**Option 2: Share .env files securely**
- Use encrypted messaging (WhatsApp, Signal, etc.)
- Or use a password manager to share credentials
- Never commit .env files to git

**Option 3: Use same Supabase project**
- Both use the same Supabase URL and keys
- Both connect to the same database
- Users are shared across all team members

## Test Credentials

All team members can use these credentials:

- **Driver**: driver@test.com / Test@123
- **Admin**: admin@test.com / Test@123
- **Super Admin**: superadmin@test.com / Test@123
- **MSME Seller**: seller@test.com / Test@123
- **MSME Buyer**: buyer@test.com / Test@123

## Still Not Working?

If your friend still can't login after following all steps:

1. **Check backend logs** - Look for errors in terminal where backend is running
2. **Check browser console** - Look for JavaScript errors (F12 → Console)
3. **Check network requests** - Look at API calls (F12 → Network)
4. **Compare .env files** - Make sure they match yours exactly
5. **Verify Supabase connection** - Run `node backend/test-driver-login.js`

## Contact for Help

If issues persist, collect this information:
- Error message from browser console
- Error message from backend logs
- Network request/response from DevTools
- Screenshot of the issue
