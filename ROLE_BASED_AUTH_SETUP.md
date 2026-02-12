# Role-Based Authentication & Dashboard Routing

## Overview
The system now automatically routes users to their role-specific dashboards after login.

## How It Works

### 1. Login Flow
1. User enters email/password on `/login`
2. Backend validates credentials via Supabase Auth
3. Backend returns user data with role from `core.users` table
4. Frontend stores token + user data in localStorage
5. User is redirected to `/` (home)
6. App.tsx checks user role and renders appropriate dashboard

### 2. Role-to-Dashboard Mapping

| Role | Dashboard Component | Layout |
|------|-------------------|--------|
| `Driver` | DriverDashboard | DriverLayout (no sidebar) |
| `Admin` | AdminDashboard | Layout (with sidebar) |
| `Super_Admin` | SuperAdminDashboard | Layout (with sidebar) |
| `MSME_Seller` | MsmeSellerDashboard | Layout (with sidebar) |
| `MSME_Buyer` | MsmeBuyerDashboard | Layout (with sidebar) |

### 3. Code Changes

**App.tsx:**
- Added `RoleDashboard` component that checks user role
- Routes to role-specific dashboard on `/` path
- Drivers get DriverLayout (no sidebar, dashboard only)
- Other roles get Layout (with sidebar + full navigation)

## Creating Test Users

Use the direct connection script to create users for each role:

```powershell
cd msme-smart-logistics/backend

# Driver
node create-user-direct.js driver@test.com Pass@123 "Test Driver" Driver

# Admin
node create-user-direct.js admin@test.com Pass@123 "Test Admin" Admin "Test Company"

# Super Admin
node create-user-direct.js superadmin@test.com Pass@123 "Super Admin" Super_Admin "Platform Admin"

# MSME Seller
node create-user-direct.js seller@test.com Pass@123 "Test Seller" MSME_Seller "Seller Company"

# MSME Buyer
node create-user-direct.js buyer@test.com Pass@123 "Test Buyer" MSME_Buyer "Buyer Company"

# Or create all at once
node create-user-direct.js --batch
```

## Testing

1. Start backend:
   ```powershell
   cd msme-smart-logistics/backend/api-server
   npm start
   ```

2. Start frontend:
   ```powershell
   cd msme-smart-logistics/frontend
   npm run dev
   ```

3. Test each role:
   - Login with `driver@test.com` → See DriverDashboard (no sidebar)
   - Login with `admin@test.com` → See AdminDashboard (with sidebar)
   - Login with `superadmin@test.com` → See SuperAdminDashboard (with sidebar)
   - Login with `seller@test.com` → See MsmeSellerDashboard (with sidebar)
   - Login with `buyer@test.com` → See MsmeBuyerDashboard (with sidebar)

## Dashboard Components

All role-specific dashboards are in `frontend/src/dashboards/`:

```
dashboards/
├── driver/DriverDashboard.tsx
├── admin/AdminDashboard.tsx
├── super_admin/SuperAdminDashboard.tsx
├── msme_seller/MsmeSellerDashboard.tsx
├── msme_buyer/MsmeBuyerDashboard.tsx
└── shared/ (shared components)
```

## Security

- All routes are protected by `ProtectedRoute` component
- Token is validated on each request
- User role is stored in JWT and localStorage
- Backend validates role permissions on API endpoints

## Next Steps

1. Rebuild frontend if needed: `npm run build`
2. Create test users for each role
3. Test login flow for each role
4. Customize each dashboard based on role requirements
