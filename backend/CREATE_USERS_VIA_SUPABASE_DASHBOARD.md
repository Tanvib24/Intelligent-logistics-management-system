# Create Users via Supabase Dashboard

Since the Node.js script can't connect due to network issues, create users directly through Supabase Dashboard.

## Step 0: Fix Database Schema (IMPORTANT - Do This First!)

The `core.users` table has a `password_hash` column that's NOT NULL, but Supabase Auth stores passwords in `auth.users`, not `core.users`. Fix this first:

1. Go to **SQL Editor** in Supabase Dashboard
2. Run this query:

```sql
-- Make password_hash nullable since we use Supabase Auth
ALTER TABLE core.users 
ALTER COLUMN password_hash DROP NOT NULL;
```

3. You should see: "Success. No rows returned"

Now proceed to create users.

## Step 1: Create Auth Users

1. Go to https://supabase.com/dashboard
2. Select your project
3. Go to **Authentication** → **Users**
4. Click **Add user** → **Create new user**
5. Create these users:

| Email | Password | Role |
|-------|----------|------|
| driver@test.com | Pass@123 | Driver |
| admin@test.com | Pass@123 | Admin |
| superadmin@test.com | Pass@123 | Super_Admin |
| seller@test.com | Pass@123 | MSME_Seller |
| buyer@test.com | Pass@123 | MSME_Buyer |

6. After creating each user, **copy the User UID** (you'll need it for Step 2)

## Step 2: Create User Profiles in Database

Go to **SQL Editor** in Supabase Dashboard and run these queries:

### For Driver (no company needed)
```sql
-- Replace 'USER_UID_HERE' with the actual UID from Step 1
INSERT INTO core.users (user_id, email, name, role, is_active)
VALUES 
  ('USER_UID_HERE', 'driver@test.com', 'Test Driver', 'Driver', true);
```

### For Admin (needs company)
```sql
-- First create the company
INSERT INTO core.msmes (msme_id, name, city_type)
VALUES (gen_random_uuid(), 'Admin Company', 'urban')
RETURNING msme_id;

-- Copy the msme_id from the result above, then:
-- Replace 'USER_UID_HERE' with admin's UID
-- Replace 'MSME_ID_HERE' with the msme_id from above
INSERT INTO core.users (user_id, email, name, role, msme_id, is_active)
VALUES 
  ('USER_UID_HERE', 'admin@test.com', 'Test Admin', 'Admin', 'MSME_ID_HERE', true);
```

### For Super Admin (needs company)
```sql
-- First create the company
INSERT INTO core.msmes (msme_id, name, city_type)
VALUES (gen_random_uuid(), 'Platform Admin', 'urban')
RETURNING msme_id;

-- Copy the msme_id from the result above, then:
-- Replace 'USER_UID_HERE' with super admin's UID
-- Replace 'MSME_ID_HERE' with the msme_id from above
INSERT INTO core.users (user_id, email, name, role, msme_id, is_active)
VALUES 
  ('USER_UID_HERE', 'superadmin@test.com', 'Super Admin', 'Super_Admin', 'MSME_ID_HERE', true);
```

### For MSME Seller (needs company)
```sql
-- First create the company
INSERT INTO core.msmes (msme_id, name, city_type)
VALUES (gen_random_uuid(), 'Seller Company', 'urban')
RETURNING msme_id;

-- Copy the msme_id from the result above, then:
-- Replace 'USER_UID_HERE' with seller's UID
-- Replace 'MSME_ID_HERE' with the msme_id from above
INSERT INTO core.users (user_id, email, name, role, msme_id, is_active)
VALUES 
  ('USER_UID_HERE', 'seller@test.com', 'Test Seller', 'MSME_Seller', 'MSME_ID_HERE', true);
```

### For MSME Buyer (needs company)
```sql
-- First create the company
INSERT INTO core.msmes (msme_id, name, city_type)
VALUES (gen_random_uuid(), 'Buyer Company', 'urban')
RETURNING msme_id;

-- Copy the msme_id from the result above, then:
-- Replace 'USER_UID_HERE' with buyer's UID
-- Replace 'MSME_ID_HERE' with the msme_id from above
INSERT INTO core.users (user_id, email, name, role, msme_id, is_active)
VALUES 
  ('USER_UID_HERE', 'buyer@test.com', 'Test Buyer', 'MSME_Buyer', 'MSME_ID_HERE', true);
```

## Step 3: Verify Users

Run this query to see all created users:

```sql
SELECT 
  u.user_id,
  u.email,
  u.name,
  u.role,
  m.name as company_name
FROM core.users u
LEFT JOIN core.msmes m ON u.msme_id = m.msme_id
ORDER BY u.created_at DESC;
```

## Step 4: Test Login

1. Start your backend: `cd msme-smart-logistics/backend/api-server && npm start`
2. Start your frontend: `cd msme-smart-logistics/frontend && npm run dev`
3. Go to http://localhost:5173/login
4. Try logging in with each user to see their role-specific dashboard

## Troubleshooting

If login fails:
- Check that the user_id in core.users matches the UID from Supabase Auth
- Verify the role is spelled correctly (case-sensitive)
- Check browser console for errors
- Verify API server is running and connected to database
