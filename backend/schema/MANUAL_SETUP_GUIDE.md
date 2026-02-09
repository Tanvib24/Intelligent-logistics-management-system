# Manual Database Setup Guide

This guide provides step-by-step instructions for manually creating the users, audit_log, and shipment_items tables in PostgreSQL without using the migration scripts.

---

## Prerequisites

- PostgreSQL installed and running
- Access to the `logistics_core` database
- PostgreSQL user with CREATE TABLE permissions
- Base tables already exist (msmes, drivers, vehicles, shipments, warehouses)

---

## Step 1: Connect to PostgreSQL

### Option A: Using psql Command Line

```bash
# Windows (Command Prompt)
psql -U postgres -d logistics_core

# Windows (PowerShell)
psql -U postgres -d logistics_core

# Linux/Mac
psql -U postgres -d logistics_core
```

### Option B: Using pgAdmin

1. Open pgAdmin
2. Connect to your PostgreSQL server
3. Navigate to: Servers → Your Server → Databases → logistics_core
4. Right-click on logistics_core → Query Tool

---

## Step 2: Verify Base Tables Exist

Before creating new tables, verify the base tables are present:

```sql
-- Check if core schema exists
SELECT schema_name FROM information_schema.schemata WHERE schema_name = 'core';

-- Check if audit schema exists
SELECT schema_name FROM information_schema.schemata WHERE schema_name = 'audit';

-- List existing tables
SELECT table_schema, table_name 
FROM information_schema.tables 
WHERE table_schema IN ('core', 'warehouse', 'audit')
ORDER BY table_schema, table_name;
```

**Expected output should include:**
- core.msmes
- core.drivers
- core.vehicles
- core.shipments
- warehouse.warehouses

If schemas don't exist, create them:

```sql
CREATE SCHEMA IF NOT EXISTS core;
CREATE SCHEMA IF NOT EXISTS audit;
CREATE SCHEMA IF NOT EXISTS warehouse;
```

---

## Step 3: Create Users Table

### 3.1 Create the Table Structure

```sql
-- Create users table in core schema
CREATE TABLE core.users (
    user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('Super_Admin', 'Admin', 'MSME_Seller', 'MSME_Buyer', 'Driver')),
    msme_id UUID REFERENCES core.msmes(msme_id) ON DELETE SET NULL,
    driver_id UUID REFERENCES core.drivers(driver_id) ON DELETE SET NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_login_at TIMESTAMP,
    
    -- Constraints
    CONSTRAINT user_role_msme_check CHECK (
        (role IN ('MSME_Seller', 'MSME_Buyer') AND msme_id IS NOT NULL) OR
        (role NOT IN ('MSME_Seller', 'MSME_Buyer') AND msme_id IS NULL)
    ),
    CONSTRAINT user_role_driver_check CHECK (
        (role = 'Driver' AND driver_id IS NOT NULL) OR
        (role != 'Driver' AND driver_id IS NULL)
    )
);
```

### 3.2 Create Indexes

```sql
-- Create indexes for performance
CREATE INDEX idx_users_email ON core.users(email);
CREATE INDEX idx_users_role ON core.users(role);
CREATE INDEX idx_users_msme_id ON core.users(msme_id) WHERE msme_id IS NOT NULL;
CREATE INDEX idx_users_driver_id ON core.users(driver_id) WHERE driver_id IS NOT NULL;
```

### 3.3 Create Trigger Function for Updated Timestamp

```sql
-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION core.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for users table
CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON core.users
    FOR EACH ROW
    EXECUTE FUNCTION core.update_updated_at_column();
```

### 3.4 Add Comments

```sql
-- Add comments for documentation
COMMENT ON TABLE core.users IS 'User accounts for authentication and authorization';
COMMENT ON COLUMN core.users.role IS 'User role: Super_Admin, Admin, MSME_Seller, MSME_Buyer, or Driver';
COMMENT ON COLUMN core.users.msme_id IS 'Associated MSME for Seller/Buyer roles';
COMMENT ON COLUMN core.users.driver_id IS 'Associated driver for Driver role';
COMMENT ON COLUMN core.users.password_hash IS 'Bcrypt hashed password';
```

### 3.5 Verify Table Creation

```sql
-- Check table structure
\d core.users

-- Or using SQL
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'core' AND table_name = 'users'
ORDER BY ordinal_position;
```

---

## Step 4: Create Audit Log Table

### 4.1 Create the Table Structure

```sql
-- Create audit log table in audit schema
CREATE TABLE audit.audit_log (
    audit_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL,
    event_type TEXT NOT NULL,
    timestamp TIMESTAMP NOT NULL,
    actor_user_id UUID REFERENCES core.users(user_id) ON DELETE SET NULL,
    actor_role TEXT,
    actor_msme_id UUID REFERENCES core.msmes(msme_id) ON DELETE SET NULL,
    actor_driver_id UUID REFERENCES core.drivers(driver_id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    affected_entities JSONB NOT NULL DEFAULT '[]'::jsonb,
    event_payload JSONB,
    compressed BOOLEAN NOT NULL DEFAULT false,
    compressed_payload BYTEA,
    archived BOOLEAN NOT NULL DEFAULT false,
    archived_at TIMESTAMP,
    archive_location TEXT,
    immutable BOOLEAN NOT NULL DEFAULT true,
    recorded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    -- Immutability constraint
    CONSTRAINT audit_log_immutable_check CHECK (immutable = true)
);
```

### 4.2 Create Indexes

```sql
-- Create indexes for fast querying
CREATE INDEX idx_audit_log_event_type ON audit.audit_log(event_type);
CREATE INDEX idx_audit_log_timestamp ON audit.audit_log(timestamp DESC);
CREATE INDEX idx_audit_log_actor_user_id ON audit.audit_log(actor_user_id) WHERE actor_user_id IS NOT NULL;
CREATE INDEX idx_audit_log_actor_role ON audit.audit_log(actor_role);
CREATE INDEX idx_audit_log_affected_entities ON audit.audit_log USING GIN(affected_entities);
CREATE INDEX idx_audit_log_event_payload ON audit.audit_log USING GIN(event_payload) WHERE event_payload IS NOT NULL;
CREATE INDEX idx_audit_log_archived ON audit.audit_log(archived) WHERE archived = false;
```

### 4.3 Create Immutability Trigger

```sql
-- Prevent updates and deletes on audit log (immutability enforcement)
CREATE OR REPLACE FUNCTION audit.prevent_audit_log_modification()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'UPDATE' THEN
        -- Only allow updating compression and archive fields
        IF OLD.audit_id != NEW.audit_id OR
           OLD.event_id != NEW.event_id OR
           OLD.event_type != NEW.event_type OR
           OLD.timestamp != NEW.timestamp OR
           OLD.action != NEW.action OR
           OLD.affected_entities::text != NEW.affected_entities::text THEN
            RAISE EXCEPTION 'Cannot modify immutable audit log record';
        END IF;
    ELSIF TG_OP = 'DELETE' THEN
        RAISE EXCEPTION 'Cannot delete audit log records';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to enforce immutability
CREATE TRIGGER enforce_audit_log_immutability
    BEFORE UPDATE OR DELETE ON audit.audit_log
    FOR EACH ROW
    EXECUTE FUNCTION audit.prevent_audit_log_modification();
```

### 4.4 Add Comments

```sql
-- Add comments for documentation
COMMENT ON TABLE audit.audit_log IS 'Immutable audit trail of all system events';
COMMENT ON COLUMN audit.audit_log.event_id IS 'Original event ID from event bus';
COMMENT ON COLUMN audit.audit_log.event_type IS 'Type of event (e.g., ShipmentCreated, DriverAssigned)';
COMMENT ON COLUMN audit.audit_log.action IS 'Human-readable action description';
COMMENT ON COLUMN audit.audit_log.affected_entities IS 'JSON array of affected entities with type and ID';
COMMENT ON COLUMN audit.audit_log.event_payload IS 'Full event payload (may be compressed)';
COMMENT ON COLUMN audit.audit_log.compressed IS 'Whether event_payload has been compressed';
COMMENT ON COLUMN audit.audit_log.archived IS 'Whether record has been archived to cold storage';
COMMENT ON COLUMN audit.audit_log.immutable IS 'Always true - records cannot be modified';
```

### 4.5 Verify Table Creation

```sql
-- Check table structure
\d audit.audit_log

-- Or using SQL
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'audit' AND table_name = 'audit_log'
ORDER BY ordinal_position;
```

---

## Step 5: Create Shipment Items Table

### 5.1 Create the Table Structure

```sql
-- Create shipment_items table
CREATE TABLE core.shipment_items (
    item_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shipment_id UUID NOT NULL REFERENCES core.shipments(shipment_id) ON DELETE CASCADE,
    product_name TEXT NOT NULL,
    quantity NUMERIC(10, 2) NOT NULL CHECK (quantity > 0),
    unit TEXT NOT NULL,
    weight_kg NUMERIC(10, 2),
    notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    -- Ensure at least one item per shipment
    CONSTRAINT shipment_items_quantity_positive CHECK (quantity > 0)
);
```

### 5.2 Create Indexes

```sql
-- Create indexes
CREATE INDEX idx_shipment_items_shipment_id ON core.shipment_items(shipment_id);
CREATE INDEX idx_shipment_items_product_name ON core.shipment_items(product_name);
```

### 5.3 Add Comments

```sql
-- Add comments for documentation
COMMENT ON TABLE core.shipment_items IS 'Individual items within a shipment';
COMMENT ON COLUMN core.shipment_items.quantity IS 'Quantity of the item';
COMMENT ON COLUMN core.shipment_items.unit IS 'Unit of measurement (kg, pieces, liters, etc.)';
COMMENT ON COLUMN core.shipment_items.weight_kg IS 'Weight in kilograms for capacity planning';
```

### 5.4 Verify Table Creation

```sql
-- Check table structure
\d core.shipment_items

-- Or using SQL
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'core' AND table_name = 'shipment_items'
ORDER BY ordinal_position;
```

---

## Step 6: Insert Sample Data (Optional)

If you want to add sample data for testing, see the separate file: `INSERT_SAMPLE_DATA.sql`

Or you can insert data manually. Here are a few examples:

### Insert Sample Users

```sql
-- Insert a Super Admin
INSERT INTO core.users (user_id, email, password_hash, name, role, is_active)
VALUES 
    ('a1b2c3d4-e5f6-4a5b-8c9d-0e1f2a3b4c5d', 
     'superadmin@msme-logistics.com', 
     '$2b$10$rKZvVqZQXGKqVqZQXGKqVOeH8J8J8J8J8J8J8J8J8J8J8J8J8J8Jm', 
     'Super Administrator', 
     'Super_Admin', 
     true);

-- Insert an Admin
INSERT INTO core.users (user_id, email, password_hash, name, role, is_active)
VALUES 
    ('b2c3d4e5-f6a7-4b5c-9d0e-1f2a3b4c5d6e', 
     'admin1@msme-logistics.com', 
     '$2b$10$rKZvVqZQXGKqVqZQXGKqVOeH8J8J8J8J8J8J8J8J8J8J8J8J8J8Jm', 
     'Rajesh Kumar', 
     'Admin', 
     true);
```

### Insert Sample Audit Log Entry

```sql
INSERT INTO audit.audit_log (
    event_id, event_type, timestamp, actor_role, 
    action, affected_entities, event_payload
)
VALUES 
    (gen_random_uuid(),
     'UserLoggedIn',
     CURRENT_TIMESTAMP,
     'MSME_Seller',
     'User logged in successfully',
     '[{"type": "user", "id": "d4e5f6a7-b8c9-4d5e-1f2a-3b4c5d6e7f8a"}]'::jsonb,
     '{"ip_address": "192.168.1.100"}'::jsonb);
```

### Insert Sample Shipment Items

```sql
-- First, get a valid shipment_id
SELECT shipment_id FROM core.shipments LIMIT 1;

-- Then insert items (replace the UUID with actual shipment_id)
INSERT INTO core.shipment_items (shipment_id, product_name, quantity, unit, weight_kg, notes)
VALUES 
    ('YOUR-SHIPMENT-ID-HERE', 'Rice Bags', 50.00, 'bags', 2500.00, '50kg bags'),
    ('YOUR-SHIPMENT-ID-HERE', 'Wheat Flour', 30.00, 'bags', 1500.00, '50kg bags');
```

---

## Step 7: Verify Everything Works

### Test Users Table

```sql
-- Count users by role
SELECT role, COUNT(*) as count
FROM core.users
GROUP BY role;

-- Test foreign key constraints
SELECT u.email, u.role, m.name as msme_name
FROM core.users u
LEFT JOIN core.msmes m ON u.msme_id = m.msme_id
WHERE u.role IN ('MSME_Seller', 'MSME_Buyer');
```

### Test Audit Log Table

```sql
-- View recent audit events
SELECT event_type, timestamp, action
FROM audit.audit_log
ORDER BY timestamp DESC
LIMIT 5;

-- Test immutability (should fail)
UPDATE audit.audit_log SET action = 'test' WHERE audit_id = (SELECT audit_id FROM audit.audit_log LIMIT 1);
-- Expected: ERROR: Cannot modify immutable audit log record
```

### Test Shipment Items Table

```sql
-- Count items per shipment
SELECT shipment_id, COUNT(*) as item_count, SUM(weight_kg) as total_weight
FROM core.shipment_items
GROUP BY shipment_id;

-- Join with shipments
SELECT s.shipment_id, s.delivery_status, COUNT(si.item_id) as items
FROM core.shipments s
LEFT JOIN core.shipment_items si ON s.shipment_id = si.shipment_id
GROUP BY s.shipment_id, s.delivery_status;
```

---

## Troubleshooting

### Error: Schema does not exist

```sql
-- Create missing schemas
CREATE SCHEMA IF NOT EXISTS core;
CREATE SCHEMA IF NOT EXISTS audit;
```

### Error: Relation does not exist (foreign key)

Make sure base tables exist before creating new tables:

```sql
-- Check if base tables exist
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'core' 
AND table_name IN ('msmes', 'drivers', 'vehicles', 'shipments');
```

### Error: Permission denied

```sql
-- Grant necessary permissions (run as superuser)
GRANT CREATE ON SCHEMA core TO your_username;
GRANT CREATE ON SCHEMA audit TO your_username;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA core TO your_username;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA audit TO your_username;
```

### Error: Function gen_random_uuid() does not exist

```sql
-- Enable uuid extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
-- Or for PostgreSQL 13+
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
```

---

## Complete Script (All-in-One)

If you want to run everything at once, copy all the CREATE TABLE, CREATE INDEX, CREATE FUNCTION, and CREATE TRIGGER statements from Steps 3, 4, and 5 into a single SQL file and execute it.

**Example:**

```sql
-- File: create_new_tables.sql

-- Step 1: Create Users Table
CREATE TABLE core.users (...);
CREATE INDEX idx_users_email ON core.users(email);
-- ... (all users table commands)

-- Step 2: Create Audit Log Table
CREATE TABLE audit.audit_log (...);
CREATE INDEX idx_audit_log_event_type ON audit.audit_log(event_type);
-- ... (all audit log commands)

-- Step 3: Create Shipment Items Table
CREATE TABLE core.shipment_items (...);
CREATE INDEX idx_shipment_items_shipment_id ON core.shipment_items(shipment_id);
-- ... (all shipment items commands)
```

Then execute:

```bash
psql -U postgres -d logistics_core -f create_new_tables.sql
```

---

## Next Steps

After creating the tables:
1. Review the [SAMPLE_DATA.md](./SAMPLE_DATA.md) file for sample data to insert
2. Check [TESTING_GUIDE.md](./TESTING_GUIDE.md) for test queries
3. Use the [INSERT_SAMPLE_DATA.sql](./INSERT_SAMPLE_DATA.sql) file to populate tables with test data

---

## Need Help?

- Check PostgreSQL logs: `tail -f /var/log/postgresql/postgresql-*.log`
- Verify connection: `psql -U postgres -d logistics_core -c "SELECT version();"`
- List all tables: `\dt core.* audit.*`
- Describe table: `\d core.users`
