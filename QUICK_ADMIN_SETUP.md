# Quick Admin Setup - 3 Steps

## Step 1: Start Servers

```powershell
# Terminal 1 - Backend
cd msme-smart-logistics/backend/api-server
npm start

# Terminal 2 - Frontend
cd msme-smart-logistics/frontend
npm run dev
```

## Step 2: Create Admin User

```powershell
# Terminal 3
cd msme-smart-logistics/backend
.\create-admin-user.ps1
```

**Enter when prompted:**
- Name: `Admin User`
- Email: `admin@example.com`
- Password: `Admin@123`

## Step 3: Login

1. Open browser: `http://localhost:5173`
2. Login with:
   - Email: `admin@example.com`
   - Password: `Admin@123`

## Done!

You now have full admin access to:
- ✅ Dashboard (all statistics)
- ✅ Vehicles (view/create/edit/delete all)
- ✅ Drivers (view/create/edit/delete all)
- ✅ Warehouses (view/create/edit/delete all)
- ✅ Shipments (view/create/edit/delete all)

---

**Alternative:** Register via UI at `http://localhost:5173/register` and select "Admin" role.

**See full guide:** `ADMIN_LOGIN_GUIDE.md`
