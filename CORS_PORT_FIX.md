# CORS Port Fix

## Issue
Frontend is running on port **5174** but backend CORS was configured only for port **5173**, causing login and API requests to fail.

## Error Message
```
Access to XMLHttpRequest at 'http://localhost:3000/api/auth/login' from origin 'http://localhost:5174' 
has been blocked by CORS policy: The 'Access-Control-Allow-Origin' header has a value 
'http://localhost:5173' that is not equal to the supplied origin.
```

## Solution Applied

Updated `backend/api-server/src/app.ts` to allow multiple origins:
- ✅ `http://localhost:5173`
- ✅ `http://localhost:5174`
- ✅ Any origin specified in `CORS_ORIGIN` environment variable
- ✅ All origins in development mode

## How to Apply the Fix

### 1. Restart the Backend Server

**Option A: Using the quick-start script**
```powershell
cd msme-smart-logistics/backend
.\quick-start.ps1
```

**Option B: Manual restart**
```powershell
cd msme-smart-logistics/backend/api-server
npm run dev
```

### 2. Verify the Fix

1. Open your browser to `http://localhost:5174`
2. Try to login
3. The CORS error should be gone

## Why This Happened

Vite assigns ports dynamically. If port 5173 is already in use, it automatically uses the next available port (5174, 5175, etc.). The backend CORS configuration needs to allow all development ports.

## Production Note

In production, set the `CORS_ORIGIN` environment variable to your actual frontend URL:
```
CORS_ORIGIN=https://your-domain.com
```

## Status: ✅ FIXED

The backend now accepts requests from both port 5173 and 5174, and will work in development mode regardless of which port Vite assigns.
