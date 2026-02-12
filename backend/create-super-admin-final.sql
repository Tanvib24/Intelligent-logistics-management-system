-- Create Super Admin in both core and public schemas
-- Super Admin already exists in auth.users with ID: d6d07001-9d20-4f80-ac0d-eea75a7a7680

DO $$
BEGIN
    -- Insert into core.users
    INSERT INTO core.users (user_id, email, name, role, is_active, created_at, updated_at)
    VALUES (
        'd6d07001-9d20-4f80-ac0d-eea75a7a7680'::uuid,
        'superadmin@test.com',
        'Super Administrator',
        'Super_Admin',
        true,
        NOW(),
        NOW()
    )
    ON CONFLICT (user_id) DO UPDATE SET
        role = 'Super_Admin',
        is_active = true,
        updated_at = NOW();

    -- Insert into public.users
    INSERT INTO public.users (user_id, email, name, role, is_active, created_at, updated_at)
    VALUES (
        'd6d07001-9d20-4f80-ac0d-eea75a7a7680'::uuid,
        'superadmin@test.com',
        'Super Administrator',
        'Super_Admin',
        true,
        NOW(),
        NOW()
    )
    ON CONFLICT (user_id) DO UPDATE SET
        role = 'Super_Admin',
        is_active = true,
        updated_at = NOW();

    RAISE NOTICE 'Super Admin created successfully in both core and public schemas';
END $$;

-- Verify Super Admin is now in public.users
SELECT 
    user_id,
    email,
    name,
    role,
    is_active
FROM public.users
WHERE email = 'superadmin@test.com';
