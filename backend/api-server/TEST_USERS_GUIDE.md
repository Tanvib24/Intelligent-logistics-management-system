# Test Users Guide

## How to Create Test Users

Since Supabase Auth requires proper configuration, here's how to create test users:

### Option 1: Use the Frontend (Recommended)

1. Open http://localhost:5174/
2. Go to the registration page
3. Register users with these credentials:

### Option 2: Use curl/Postman

```bash
# Create Admin
curl -X POST http://localhost:3002/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@logistics.com",
    "password": "Admin@123",
    "name": "Admin User",
    "role": "admin"
  }'

# Create Seller
curl -X POST http://localhost:3002/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "seller@logistics.com",
    "password": "Seller@123",
    "name": "MSME Seller",
    "role": "msme_seller"
  }'

# Create Buyer
curl -X POST http://localhost:3002/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "buyer@logistics.com",
    "password": "Buyer@123",
    "name": "MSME Buyer",
    "role": "msme_buyer"
  }'

# Create Driver
curl -X POST http://localhost:3002/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "driver@logistics.com",
    "password": "Driver@123",
    "name": "Driver User",
    "role": "driver"
  }'
```

## Test Credentials

Once created, use these credentials:

### Admin
- **Email:** `admin@logistics.com`
- **Password:** `Admin@123`
- **Login Endpoint:** `POST /api/auth/login/admin`
- **Can also use:** `POST /api/auth/login` (general)

### MSME Seller
- **Email:** `seller@logistics.com`
- **Password:** `Seller@123`
- **Login Endpoint:** `POST /api/auth/login/seller`
- **Can also use:** `POST /api/auth/login` (general)

### MSME Buyer
- **Email:** `buyer@logistics.com`
- **Password:** `Buyer@123`
- **Login Endpoint:** `POST /api/auth/login/buyer`
- **Can also use:** `POST /api/auth/login` (general)

### Driver
- **Email:** `driver@logistics.com`
- **Password:** `Driver@123`
- **Login Endpoint:** `POST /api/auth/login/driver`
- **Can also use:** `POST /api/auth/login` (general)

## How Role-Based Login Works

### 1. General Login (Any Role)
```bash
curl -X POST http://localhost:3002/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "seller@logistics.com",
    "password": "Seller@123"
  }'
```
✅ **Result:** Login successful (any role can use this)

### 2. Role-Specific Login (Only Matching Role)
```bash
# Seller trying to login via seller endpoint
curl -X POST http://localhost:3002/api/auth/login/seller \
  -H "Content-Type: application/json" \
  -d '{
    "email": "seller@logistics.com",
    "password": "Seller@123"
  }'
```
✅ **Result:** Login successful (role matches)

```bash
# Seller trying to login via admin endpoint
curl -X POST http://localhost:3002/api/auth/login/admin \
  -H "Content-Type: application/json" \
  -d '{
    "email": "seller@logistics.com",
    "password": "Seller@123"
  }'
```
❌ **Result:** `"Access denied: This login is for Admin only"`

## Role Enforcement

The system enforces roles in two ways:

### 1. At Login (Role-Specific Endpoints)
- `/api/auth/login/admin` - Rejects non-admins
- `/api/auth/login/seller` - Rejects non-sellers
- `/api/auth/login/buyer` - Rejects non-buyers
- `/api/auth/login/driver` - Rejects non-drivers

### 2. At API Access (Middleware)
After login, the access token contains the user's role. Protected endpoints check this role:

```javascript
// Example: Only admins can access
router.get('/admin/dashboard', authenticate, authorize('Admin'), getDashboard);

// Example: Sellers and buyers can access
router.get('/shipments', authenticate, authorize('MSME_Seller', 'MSME_Buyer'), getShipments);
```

## Testing Role Enforcement

### Test 1: Correct Role Login
```bash
# Login as seller via seller endpoint
curl -X POST http://localhost:3002/api/auth/login/seller \
  -H "Content-Type: application/json" \
  -d '{"email":"seller@logistics.com","password":"Seller@123"}'
```
**Expected:** Success with access_token

### Test 2: Wrong Role Login
```bash
# Try to login as seller via admin endpoint
curl -X POST http://localhost:3002/api/auth/login/admin \
  -H "Content-Type: application/json" \
  -d '{"email":"seller@logistics.com","password":"Seller@123"}'
```
**Expected:** Error "Access denied: This login is for Admin only"

### Test 3: Use Access Token
```bash
# Get current user info
curl -X GET http://localhost:3002/api/auth/me \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```
**Expected:** User profile with role information

## Supabase Dashboard Setup (Required)

To enable user registration, you need to configure Supabase:

1. **Go to Supabase Dashboard:**
   https://supabase.com/dashboard/project/hrawioxahfinjocdyelg

2. **Enable Email Auth:**
   - Go to: Authentication → Providers
   - Enable "Email" provider
   - Disable "Confirm email" (for testing) OR configure email templates

3. **Get Service Role Key (Optional - for programmatic user creation):**
   - Go to: Settings → API
   - Copy "service_role" key
   - Add to `.env`: `SUPABASE_SERVICE_ROLE_KEY=your_key_here`

4. **Configure Redirect URLs:**
   - Go to: Authentication → URL Configuration
   - Add: `http://localhost:5174/*`

## Security Notes

- Each user can only access their role-specific endpoints
- Access tokens expire after 1 hour
- Refresh tokens expire after 7 days
- Passwords are hashed by Supabase Auth
- Role is stored in both Supabase Auth metadata and your users table
- Role cannot be changed by the user (only by admin)

## Frontend Integration

Your frontend should:
1. Use role-specific login endpoints based on user selection
2. Store the access_token and refresh_token
3. Include `Authorization: Bearer <token>` in all API requests
4. Redirect to role-specific dashboards after login
5. Handle token refresh when access_token expires
