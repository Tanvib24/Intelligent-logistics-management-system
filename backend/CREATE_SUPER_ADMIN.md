# Create Super Admin User in Supabase

## Existing Super Admin

You already have a Super Admin user:
- **Email**: superadmin@test.com
- **Password**: Test@123

Just run `verify-super-admin.sql` to ensure it's accessible.

## Create New Super Admin (If Needed)

### Method 1: Via Supabase Dashboard (Easiest)

1. **Go to Supabase Dashboard**
   - Open https://supabase.com/dashboard
   - Select your project

2. **Create Auth User**
   - Go to Authentication → Users
   - Click "Add user" → "Create new user"
   - Enter email (e.g., `admin@yourcompany.com`)
   - Enter password (e.g., `SecurePassword123!`)
   - Click "Create user"
   - Copy the User ID (UUID)

3. **Add to Database**
   - Go to SQL Editor
   - Run this SQL (replace the values):

```sql
-- Replace these values
DO $$
DECLARE
    v_user_id UUID := 'PASTE_USER_ID_HERE';  -- From step 2
    v_email TEXT := 'admin@yourcompany.com';
    v_name TEXT := 'System Administrator';
BEGIN
    -- Insert into core.users
    INSERT INTO core.users (user_id, email, name, role, is_active, created_at, updated_at)
    VALUES (v_user_id, v_email, v_name, 'Super_Admin', true, NOW(), NOW())
    ON CONFLICT (user_id) DO UPDATE SET
        role = 'Super_Admin',
        is_active = true,
        updated_at = NOW();

    -- Copy to public.users for API access
    INSERT INTO public.users (user_id, email, name, role, is_active, created_at, updated_at)
    VALUES (v_user_id, v_email, v_name, 'Super_Admin', true, NOW(), NOW())
    ON CONFLICT (user_id) DO UPDATE SET
        role = 'Super_Admin',
        is_active = true,
        updated_at = NOW();

    RAISE NOTICE 'Super Admin created successfully!';
END $$;
```

### Method 2: Via SQL Only (Advanced)

Run this in Supabase SQL Editor:

```sql
-- Create Super Admin user
-- Note: This creates the user in the database but NOT in Supabase Auth
-- You'll need to set the password via Supabase Dashboard

DO $$
DECLARE
    v_user_id UUID := gen_random_uuid();
    v_email TEXT := 'newadmin@yourcompany.com';
    v_name TEXT := 'New Administrator';
BEGIN
    -- Insert into core.users
    INSERT INTO core.users (user_id, email, name, role, is_active, created_at, updated_at)
    VALUES (v_user_id, v_email, v_name, 'Super_Admin', true, NOW(), NOW());

    -- Copy to public.users
    INSERT INTO public.users (user_id, email, name, role, is_active, created_at, updated_at)
    VALUES (v_user_id, v_email, v_name, 'Super_Admin', true, NOW(), NOW());

    RAISE NOTICE 'User ID: %', v_user_id;
    RAISE NOTICE 'Email: %', v_email;
    RAISE NOTICE 'Now go to Supabase Dashboard → Authentication → Users';
    RAISE NOTICE 'Create a user with this email and set a password';
END $$;
```

Then:
1. Copy the User ID from the output
2. Go to Supabase Dashboard → Authentication → Users
3. Click "Add user" → "Create new user"
4. Use the SAME email
5. Set a password
6. The user will be linked automatically

## Verify Super Admin Access

1. **Check in Database**
```sql
SELECT user_id, email, name, role, is_active
FROM public.users
WHERE role = 'Super_Admin';
```

2. **Test Login**
   - Open your app: http://localhost:5174/login
   - Login with Super Admin credentials
   - Should redirect to Super Admin Dashboard

## Super Admin Permissions

The Super Admin role has access to:
- All admin features
- User management
- System configuration
- All dashboards (Admin, Driver, MSME Seller, MSME Buyer)
- Analytics and reports
- System settings

## Troubleshooting

### "User not found" error
Run this to copy from core to public:
```sql
INSERT INTO public.users (user_id, email, password_hash, name, role, msme_id, driver_id, is_active, created_at, updated_at, last_login_at)
SELECT user_id, email, password_hash, name, role, msme_id, driver_id, is_active, created_at, updated_at, last_login_at
FROM core.users
WHERE role = 'Super_Admin'
ON CONFLICT (user_id) DO UPDATE SET
  role = EXCLUDED.role,
  is_active = EXCLUDED.is_active;
```

### "Invalid credentials" error
Reset password in Supabase Dashboard:
1. Go to Authentication → Users
2. Find the user
3. Click "..." → "Reset password"
4. Set new password

### Login successful but wrong dashboard
Check the role in database:
```sql
UPDATE public.users
SET role = 'Super_Admin'
WHERE email = 'your-admin@email.com';
```

## Security Best Practices

1. **Use strong passwords** - At least 12 characters with mix of upper, lower, numbers, symbols
2. **Enable 2FA** - In Supabase Dashboard → Authentication → Policies
3. **Limit Super Admin accounts** - Only create for trusted administrators
4. **Regular audits** - Review Super Admin access logs
5. **Separate accounts** - Don't use Super Admin for daily tasks

## Current Super Admins

List all Super Admin users:
```sql
SELECT 
    u.email,
    u.name,
    u.is_active,
    u.created_at,
    u.last_login_at,
    au.email_confirmed_at
FROM public.users u
LEFT JOIN auth.users au ON u.user_id = au.id
WHERE u.role = 'Super_Admin'
ORDER BY u.created_at DESC;
```
