# ✅ Database Setup Complete!

Your database `logistics_core1` is ready to use with the backend services.

## What's Been Configured

✅ **Database**: `logistics_core1` (already exists)
✅ **API Server .env**: Created and configured
✅ **Agents Service .env**: Created and configured
✅ **Database Name**: Updated to `logistics_core1` in both services

## Final Step: Update Your Password

You need to update the PostgreSQL password in both `.env` files.

### Option 1: Use the Script (Easiest)

Run this PowerShell script:
```powershell
cd C:\Users\Maheen\Unfied_int_system\unified-msme-system\msme-smart-logistics\backend
.\update-password.ps1
```

It will prompt for your password and update both files automatically.

### Option 2: Manual Update

Edit these two files and replace `your_password_here` with your actual PostgreSQL password:

1. **`api-server\.env`**
   ```env
   DATABASE_PASSWORD=your_actual_password
   ```

2. **`agents-service\.env`**
   ```env
   DATABASE_PASSWORD=your_actual_password
   ```

## Start the Backend Services

Once the password is updated, start both services:

### Terminal 1 - API Server
```cmd
cd C:\Users\Maheen\Unfied_int_system\unified-msme-system\msme-smart-logistics\backend\api-server
npm run dev
```

You should see:
```
✅ Database connected successfully
🚀 API Server running on port 3000
```

### Terminal 2 - Agents Service
Open a new terminal:
```cmd
cd C:\Users\Maheen\Unfied_int_system\unified-msme-system\msme-smart-logistics\backend\agents-service
npm run dev
```

You should see:
```
✅ Database connected
🤖 Agents Service started
```

## Test the System

Open a third terminal:
```cmd
curl http://localhost:3000/health
```

Expected response:
```json
{"status":"ok","timestamp":"2026-02-08..."}
```

## Configuration Summary

### API Server (.env)
- Database: `logistics_core1`
- Port: `3000`
- JWT Secret: (update for production)
- Event Bus: `memory` (in-memory for development)

### Agents Service (.env)
- Database: `logistics_core1`
- Event Bus: `memory` (in-memory for development)
- All agents configured with default settings

## Next Steps

1. **Update password** using `.\update-password.ps1` or manually
2. **Start both services** in separate terminals
3. **Test the API** with curl or Postman
4. **Create a test user**:
   ```cmd
   curl -X POST http://localhost:3000/api/auth/register -H "Content-Type: application/json" -d "{\"email\":\"admin@example.com\",\"password\":\"SecurePass123!\",\"name\":\"Admin User\",\"role\":\"Super_Admin\"}"
   ```

## Troubleshooting

**"Database connection failed"**
- Check your password in the `.env` files
- Verify PostgreSQL is running: `sc query postgresql-x64-14`
- Test connection: `psql -U postgres -d logistics_core1`

**"Port 3000 already in use"**
- Change `PORT=3001` in `api-server\.env`

**"Module not found"**
- Run `npm install` in both `api-server` and `agents-service` folders

---

**You're almost there!** Just update the password and start the services. 🚀
