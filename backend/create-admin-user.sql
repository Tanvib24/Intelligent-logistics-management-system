-- Create Admin User
-- This script creates an admin user for testing and full system access

-- Check if admin user already exists
SELECT user_id, email, name, role 
FROM core.users 
WHERE role IN ('Admin', 'Super_Admin');

-- If no admin exists, create one
-- Password will be hashed by the application, so we'll use the registration endpoint instead

-- For now, let's check what users exist
SELECT 
    u.user_id,
    u.email,
    u.name,
    u.role,
    u.msme_id,
    u.driver_id,
    m.name as msme_name
FROM core.users u
LEFT JOIN core.msmes m ON u.msme_id = m.msme_id
ORDER BY u.role, u.email;
