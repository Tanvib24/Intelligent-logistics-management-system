# Testing Guide - MSME Smart Logistics Database

This guide provides quick commands and queries for testing the database after running migrations.

## Quick Start

### 1. Run Migrations

```powershell
cd msme-smart-logistics/backend/schema
.\run-migrations.ps1 -Host localhost -Database logistics_core -User postgres
```

When prompted for password, enter your PostgreSQL password.

### 2. Verify Tables Created

```sql
-- Connect to database
psql -U postgres -d logistics_core

-- List all tables in core schema
\dt core.*

-- List all tables in audit schema
\dt audit.*

-- Expected output:
-- core.users
-- core.drivers
-- core.msmes
-- core.shipments
-- core.shipment_items
-- core.vehicles
-- audit.audit_log
-- warehouse.warehouses
```

---

## Test Credentials

All users have password: `password123`

| Role | Email | Name |
|------|-------|------|
| Super_Admin | superadmin@msme-logistics.com | Super Administrator |
| Admin | admin1@msme-logistics.com | Rajesh Kumar |
| Admin | admin2@msme-logistics.com | Priya Sharma |
| MSME_Seller | seller@wable.com | Amit Wable |
| MSME_Seller | seller@sabharwal.com | Vikram Sabharwal |
| MSME_Buyer | buyer@dass.com | Ramesh Dass |
| Driver | driver1@msme-logistics.com | Ravi Singh |
| Driver | driver2@msme-logistics.com | Deepak Yadav |

---

## Sample Queries

### Authentication Testing

```sql
-- Get all users by role
SELECT user_id, email, name, role, is_active 
FROM core.users 
WHERE role = 'MSME_Seller';

-- Get user with MSME details
SELECT u.email, u.name, u.role, m.name as msme_name, m.city_type
FROM core.users u
LEFT JOIN core.msmes m ON u.msme_id = m.msme_id
WHERE u.role IN ('MSME_Seller', 'MSME_Buyer');

-- Get drivers with their user accounts
SELECT u.email, u.name, d.experience_level, d.reliability_score
FROM core.users u
JOIN core.drivers d ON u.driver_id = d.driver_id
WHERE u.role = 'Driver';
```

### Shipment Items Testing

```sql
-- Get shipment with all items
SELECT 
    s.shipment_id,
    s.delivery_status,
    s.priority,
    si.product_name,
    si.quantity,
    si.unit,
    si.weight_kg
FROM core.shipments s
JOIN core.shipment_items si ON s.shipment_id = si.shipment_id
WHERE s.shipment_id = 'ebcca0f5-3b21-4afc-a973-21dcab709d27';

-- Calculate total weight per shipment
SELECT 
    s.shipment_id,
    s.delivery_status,
    COUNT(si.item_id) as item_count,
    SUM(si.weight_kg) as total_weight_kg,
    AVG(si.weight_kg) as avg_item_weight_kg
FROM core.shipments s
LEFT JOIN core.shipment_items si ON s.shipment_id = si.shipment_id
GROUP BY s.shipment_id, s.delivery_status
HAVING COUNT(si.item_id) > 0
ORDER BY total_weight_kg DESC;

-- Find shipments by product category
SELECT DISTINCT 
    s.shipment_id,
    s.delivery_status,
    si.product_name
FROM core.shipments s
JOIN core.shipment_items si ON s.shipment_id = si.shipment_id
WHERE si.product_name LIKE '%Spices%'
   OR si.product_name LIKE '%Electronics%';
```

### Audit Log Testing

```sql
-- View recent audit events
SELECT 
    event_type,
    timestamp,
    actor_role,
    action,
    affected_entities
FROM audit.audit_log
ORDER BY timestamp DESC
LIMIT 10;

-- Track shipment lifecycle events
SELECT 
    event_type,
    timestamp,
    action,
    event_payload->>'shipment_id' as shipment_id
FROM audit.audit_log
WHERE affected_entities @> '[{"type": "shipment"}]'
ORDER BY timestamp;

-- Find all events by a specific user
SELECT 
    event_type,
    timestamp,
    action,
    affected_entities
FROM audit.audit_log
WHERE actor_user_id = 'd4e5f6a7-b8c9-4d5e-1f2a-3b4c5d6e7f8a'
ORDER BY timestamp DESC;

-- Exception handling workflow
SELECT 
    event_type,
    timestamp,
    action,
    event_payload
FROM audit.audit_log
WHERE event_type IN ('ExceptionDetected', 'ProposalCreated', 'ProposalApproved')
ORDER BY timestamp;
```

### Complete Shipment View

```sql
-- Full shipment details with driver, items, and audit trail
SELECT 
    s.shipment_id,
    s.delivery_status,
    s.priority,
    u.name as driver_name,
    u.email as driver_email,
    v.type as vehicle_type,
    v.capacity_kg as vehicle_capacity,
    COUNT(DISTINCT si.item_id) as item_count,
    SUM(si.weight_kg) as total_weight_kg,
    COUNT(DISTINCT al.audit_id) as audit_event_count
FROM core.shipments s
LEFT JOIN core.users u ON s.driver_id = u.driver_id
LEFT JOIN core.vehicles v ON s.vehicle_id = v.vehicle_id
LEFT JOIN core.shipment_items si ON s.shipment_id = si.shipment_id
LEFT JOIN audit.audit_log al ON al.affected_entities @> jsonb_build_array(
    jsonb_build_object('type', 'shipment', 'id', s.shipment_id::text)
)
WHERE si.shipment_id IS NOT NULL
GROUP BY s.shipment_id, s.delivery_status, s.priority, u.name, u.email, v.type, v.capacity_kg
ORDER BY s.planned_dispatch_time DESC;
```

### Data Integrity Checks

```sql
-- Verify foreign key relationships
-- Users linked to MSMEs
SELECT 
    COUNT(*) as seller_buyer_count,
    COUNT(DISTINCT msme_id) as unique_msmes
FROM core.users
WHERE role IN ('MSME_Seller', 'MSME_Buyer');

-- Users linked to Drivers
SELECT 
    COUNT(*) as driver_user_count,
    COUNT(DISTINCT driver_id) as unique_drivers
FROM core.users
WHERE role = 'Driver';

-- Shipment items linked to shipments
SELECT 
    COUNT(DISTINCT si.shipment_id) as shipments_with_items,
    COUNT(*) as total_items
FROM core.shipment_items si;

-- Audit log referencing users
SELECT 
    COUNT(*) as events_with_actor,
    COUNT(DISTINCT actor_user_id) as unique_actors
FROM audit.audit_log
WHERE actor_user_id IS NOT NULL;
```

### Test Immutability

```sql
-- Try to update audit log (should fail)
UPDATE audit.audit_log 
SET action = 'Modified action' 
WHERE event_type = 'UserLoggedIn';
-- Expected: ERROR: Cannot modify immutable audit log record

-- Try to delete audit log (should fail)
DELETE FROM audit.audit_log 
WHERE event_type = 'UserLoggedIn';
-- Expected: ERROR: Cannot delete audit log records
```

---

## Performance Testing

### Index Usage

```sql
-- Check if indexes are being used
EXPLAIN ANALYZE
SELECT * FROM core.users WHERE email = 'seller@wable.com';
-- Should use idx_users_email

EXPLAIN ANALYZE
SELECT * FROM audit.audit_log WHERE event_type = 'ShipmentCreated';
-- Should use idx_audit_log_event_type

EXPLAIN ANALYZE
SELECT * FROM core.shipment_items WHERE shipment_id = 'ebcca0f5-3b21-4afc-a973-21dcab709d27';
-- Should use idx_shipment_items_shipment_id
```

### Query Performance

```sql
-- Complex join query
EXPLAIN ANALYZE
SELECT 
    s.shipment_id,
    COUNT(si.item_id) as items,
    SUM(si.weight_kg) as weight
FROM core.shipments s
JOIN core.shipment_items si ON s.shipment_id = si.shipment_id
GROUP BY s.shipment_id;
```

---

## Cleanup (Optional)

If you need to remove the sample data but keep the tables:

```sql
-- Remove sample data (keep tables)
TRUNCATE TABLE core.shipment_items CASCADE;
TRUNCATE TABLE audit.audit_log CASCADE;
DELETE FROM core.users WHERE email LIKE '%@msme-logistics.com' OR email LIKE '%@wable.com' OR email LIKE '%@dass.com';
```

To completely remove the tables:

```sql
-- Drop tables (destructive)
DROP TABLE IF EXISTS core.shipment_items CASCADE;
DROP TABLE IF EXISTS audit.audit_log CASCADE;
DROP TABLE IF EXISTS core.users CASCADE;
```

---

## Troubleshooting

### Migration Fails

If migration fails, check:
1. PostgreSQL is running: `pg_isready`
2. Database exists: `psql -U postgres -l | grep logistics_core`
3. User has permissions: `psql -U postgres -d logistics_core -c "\du"`

### Foreign Key Violations

If you get foreign key errors:
- Ensure base tables (msmes, drivers, shipments) have data
- Check UUIDs match existing records
- Verify the logistics_core_backup.sql was loaded first

### Connection Issues

```powershell
# Test connection
psql -U postgres -d logistics_core -c "SELECT version();"

# Check if schemas exist
psql -U postgres -d logistics_core -c "\dn"
```

---

## Next Steps

After verifying the database:
1. Test authentication with sample user credentials
2. Query shipment items to verify data relationships
3. Review audit log to understand event tracking
4. Build API endpoints that use these tables
5. Implement frontend that consumes the APIs

For detailed sample data documentation, see [SAMPLE_DATA.md](./SAMPLE_DATA.md).
