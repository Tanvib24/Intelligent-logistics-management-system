-- ============================================
-- DROP DUPLICATE PUBLIC TABLES
-- ============================================
-- Your backend uses core.* tables exclusively
-- The public.* tables have some old data but your app doesn't use them
-- Safe to drop since your backend is already working with core.*

-- STEP 1: Verify your backend uses core.* (already confirmed)
-- Your controllers query: core.users, core.drivers, core.vehicles, core.shipments

-- STEP 2: Check what's in public tables (for your records)
SELECT 'public.users' as table_name, COUNT(*) as rows FROM public.users
UNION ALL
SELECT 'public.drivers', COUNT(*) FROM public.drivers
UNION ALL
SELECT 'public.vehicles', COUNT(*) FROM public.vehicles
UNION ALL
SELECT 'public.shipments', COUNT(*) FROM public.shipments;

-- Results: 5 users, 1 driver, 1 vehicle, 0 shipments

-- STEP 3: Optional - Export public data for backup (if you want to keep it)
-- Uncomment these if you want to save the data first:

-- SELECT * FROM public.users;
-- SELECT * FROM public.drivers;
-- SELECT * FROM public.vehicles;

-- STEP 4: Drop the duplicate tables
-- This is safe because:
-- 1. Your backend uses core.* tables
-- 2. Your app is working fine
-- 3. The public.* data is not being used

DROP TABLE IF EXISTS public.drivers CASCADE;
DROP TABLE IF EXISTS public.vehicles CASCADE;
DROP TABLE IF EXISTS public.shipments CASCADE;
DROP TABLE IF EXISTS public.users CASCADE;

-- STEP 5: Verify cleanup
SELECT schemaname, tablename
FROM pg_tables
WHERE tablename IN ('drivers', 'vehicles', 'shipments', 'users')
  AND schemaname IN ('core', 'public')
ORDER BY schemaname, tablename;

-- Expected result: Only core.* tables remain

-- ============================================
-- DONE!
-- ============================================
-- Your database now has:
-- - core.* tables (used by your backend) ✅
-- - No duplicate public.* tables ✅
-- - Marketplace tables still in public (products, orders, etc.) ✅
