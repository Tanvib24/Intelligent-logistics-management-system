# Creating Users with Supabase Auth

This guide explains how to create users with different roles using Supabase Authentication.

## Prerequisites

1. **Supabase Service Role Key**: You need your Supabase Service Role Key (found in Supabase Dashboard → Settings → API)

2. **Add to .env file** (`backend/api-server/.env`):
```env
SUPABASE_URL=https://hrawioxahfinjocdyelg.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
```

3. **Install Supabase JS client** (if not already installed):
```bash
cd backend
npm install @supabase/supabase-js
```

## Available Roles

- **Driver**: Delivery drivers
- **Admin**: Company administrators
- **Super_Admin**: Platform super administrators
- **MSME_Seller**: Sellers who create shipments
- **MSME_Buyer**: Buyers who track orders

## Usage

### Method 1: Single User Creation

```bash
cd backend
node create-user-with-supabase-auth.js <email> <password> <name> <role> [company]
```

**Examples:**

```bash
# Create a Driver (no company needed)
node create-user-with-supabase-auth.js driver@example.com Pass@123 "John Driver" Driver

# Create an MSME Seller (company required)
node create-user-with-supabase-auth.js seller@abc.com Pass@123 "ABC Seller" MSME_Seller "ABC Manufacturing"

# Create an MSME Buyer
node create-user-with-supabase-auth.js buyer@xyz.com Pass@123 "XYZ Buyer" MSME_Buyer "XYZ Distributors"

# Create an Admin
node create-user-with-supabase-auth.js admin@company.com Pass@123 "Admin User" Admin "My Company"

# Create a Super Admin
node create-user-with-supabase-auth.js superadmin@platform.com Pass@123 "Super Admin" Super_Admin "Platform"
```

### Method 2: Batch Creation

Edit the `batchUsers` array in the script, then run:

```bash
node create-user-with-supabase-auth.js --batch
```

### Method 3: Using Supabase Dashboard

1. Go to Supabase Dashboard → Authentication → Users
2. Click "Add User"
3. Enter email and password
4. After creating the auth user, run this SQL in Supabase SQL Editor:

```sql
-- Get the auth user ID first
SELECT id, email FROM auth.users WHERE email = 'user@example.com';

-- Then create the profile (replace the UUID with the actual auth user ID)
INSERT INTO core.users (
  user_id, 
  email, 
  name, 
  role, 
  msme_id, 
  is_active, 
  created_at, 
  updated_at
) VALUES (
  'auth-user-id-from-above',  -- Replace with actual auth user ID
  'user@example.com',
  'User Name',
  'MSME_Seller',  -- Choose role
  'msme-id-here',  -- Optional: MSME ID (or NULL for Driver role)
  true,
  NOW(),
  NOW()
);
```

## What Happens When You Create a User

The script performs these steps:

1. **Creates Supabase Auth User**
   - User can login with email/password
   - Email is auto-confirmed
   - User metadata includes name and role

2. **Creates/Links MSME Company** (if applicable)
   - For MSME_Seller, MSME_Buyer, Admin, Super_Admin roles
   - Creates new MSME if company name provided
   - Links user to existing MSME if ID provided

3. **Creates User Profile in core.users**
   - Stores user details in your application database
   - Links to Supabase Auth user via user_id
   - Links to MSME company (if applicable)

## Role Requirements

| Role | Requires Company/MSME | Can Create Shipments | Can Track Orders |
|------|----------------------|---------------------|------------------|
| Driver | No | No | No |
| Admin | Yes | Yes | Yes |
| Super_Admin | Yes | Yes | Yes |
| MSME_Seller | Yes | Yes | Yes |
| MSME_Buyer | Yes | No | Yes |

## Troubleshooting

### Error: "SUPABASE_SERVICE_ROLE_KEY not found"
- Add your Service Role Key to `backend/api-server/.env`
- Get it from: Supabase Dashboard → Settings → API → Service Role Key

### Error: "User already exists in Supabase Auth"
- The email is already registered
- Use a different email or delete the existing user first

### Error: "MSME company name or ID required"
- Roles like MSME_Seller, MSME_Buyer, Admin need a company
- Provide company name as the last argument

### Error: "Cannot connect to database"
- Check your DATABASE_* credentials in `.env`
- Ensure Supabase database is accessible

## Security Notes

⚠️ **Important:**
- Service Role Key bypasses Row Level Security (RLS)
- Never expose Service Role Key in client-side code
- Only use this script server-side or locally
- Users should change their password after first login

## Testing Login

After creating a user, test login:

1. Go to your frontend: `http://localhost:5173`
2. Use the email and password you created
3. User should be logged in with the correct role

## Deleting Users

To delete a user (both auth and profile):

```sql
-- In Supabase SQL Editor
BEGIN;

-- Delete from core.users
DELETE FROM core.users WHERE email = 'user@example.com';

-- Delete from auth.users (get ID first)
DELETE FROM auth.users WHERE email = 'user@example.com';

COMMIT;
```

Or use Supabase Dashboard → Authentication → Users → Delete

## Next Steps

After creating users:
1. Test login with each role
2. Verify role-based access control works
3. Have users change their passwords
4. Set up proper email confirmation flow for production
