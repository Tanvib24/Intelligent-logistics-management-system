# Database Schema Documentation

## Overview

The MSME Smart Logistics database is organized into three schemas:
- **core**: Core business entities (MSMEs, drivers, vehicles, shipments, users)
- **warehouse**: Warehouse-related entities
- **audit**: Immutable audit trail

## Schema: core

### Table: msmes
Stores MSME (Micro, Small, and Medium Enterprises) information.

**Columns:**
- `msme_id` (UUID, PK) - Unique identifier for the MSME
- `name` (TEXT) - MSME business name
- `city_type` (TEXT) - Type of city (urban, semi-urban)

**Sample Data:** 44 MSMEs

---

### Table: users
Stores user accounts for authentication and authorization.

**Columns:**
- `user_id` (UUID, PK) - Unique identifier for the user
- `email` (TEXT, UNIQUE, NOT NULL) - User email address
- `password_hash` (TEXT, NOT NULL) - Bcrypt hashed password
- `name` (TEXT, NOT NULL) - User full name
- `role` (TEXT, NOT NULL) - User role: Super_Admin, Admin, MSME_Seller, MSME_Buyer, Driver
- `msme_id` (UUID, FK → msmes) - Associated MSME for Seller/Buyer roles
- `driver_id` (UUID, FK → drivers) - Associated driver for Driver role
- `is_active` (BOOLEAN, DEFAULT true) - Whether the account is active
- `created_at` (TIMESTAMP, DEFAULT CURRENT_TIMESTAMP) - Account creation timestamp
- `updated_at` (TIMESTAMP, DEFAULT CURRENT_TIMESTAMP) - Last update timestamp
- `last_login_at` (TIMESTAMP) - Last login timestamp

**Constraints:**
- Seller/Buyer roles must have msme_id
- Driver role must have driver_id
- Other roles must not have msme_id or driver_id

**Indexes:**
- `idx_users_email` on email
- `idx_users_role` on role
- `idx_users_msme_id` on msme_id (partial)
- `idx_users_driver_id` on driver_id (partial)

---

### Table: drivers
Stores driver information and performance metrics.

**Columns:**
- `driver_id` (UUID, PK) - Unique identifier for the driver
- `vehicle_id` (UUID, FK → vehicles) - Assigned vehicle
- `experience_level` (TEXT) - Experience level: low, medium, high
- `avg_speed_kmph` (INTEGER) - Average speed in km/h
- `shift_start_time` (TIME) - Shift start time
- `reliability_score` (DOUBLE PRECISION) - Reliability score (0.0 to 1.0)

**Sample Data:** 125 drivers

---

### Table: vehicles
Stores vehicle information and specifications.

**Columns:**
- `vehicle_id` (UUID, PK) - Unique identifier for the vehicle
- `type` (TEXT) - Vehicle type
- `capacity_kg` (INTEGER) - Cargo capacity in kilograms
- `height_limit_m` (DOUBLE PRECISION) - Height limit in meters
- `fuel_type` (TEXT) - Fuel type

**Sample Data:** 125 vehicles

---

### Table: shipments
Stores shipment tracking and delivery information.

**Columns:**
- `shipment_id` (UUID, PK) - Unique identifier for the shipment
- `warehouse_id` (UUID, FK → warehouses) - Origin warehouse
- `vehicle_id` (UUID, FK → vehicles) - Assigned vehicle
- `driver_id` (UUID, FK → drivers) - Assigned driver
- `priority` (TEXT) - Priority level: low, medium, high
- `planned_dispatch_time` (TIMESTAMP) - Planned dispatch time
- `planned_eta` (TIMESTAMP) - Planned estimated time of arrival
- `actual_eta` (TIMESTAMP) - Actual delivery time
- `delivery_status` (TEXT) - Status: DELIVERED, DELAYED, IN_TRANSIT, etc.

**Sample Data:** 50+ shipments with DELIVERED and DELAYED statuses

---

### Table: shipment_items
Stores individual items within a shipment.

**Columns:**
- `item_id` (UUID, PK) - Unique identifier for the item
- `shipment_id` (UUID, FK → shipments, CASCADE) - Parent shipment
- `product_name` (TEXT, NOT NULL) - Product name
- `quantity` (NUMERIC(10,2), NOT NULL) - Quantity (must be > 0)
- `unit` (TEXT, NOT NULL) - Unit of measurement (kg, pieces, liters, etc.)
- `weight_kg` (NUMERIC(10,2)) - Weight in kilograms for capacity planning
- `notes` (TEXT) - Additional notes
- `created_at` (TIMESTAMP, DEFAULT CURRENT_TIMESTAMP) - Creation timestamp

**Indexes:**
- `idx_shipment_items_shipment_id` on shipment_id
- `idx_shipment_items_product_name` on product_name

---

## Schema: warehouse

### Table: warehouses
Stores warehouse location and inventory information.

**Columns:**
- `warehouse_id` (UUID, PK) - Unique identifier for the warehouse
- `msme_id` (UUID, FK → msmes) - Owning MSME
- `lat` (DOUBLE PRECISION) - Latitude coordinate
- `lng` (DOUBLE PRECISION) - Longitude coordinate
- `current_stock` (INTEGER) - Current stock level
- `reorder_threshold` (INTEGER) - Reorder threshold
- `daily_outflow_rate` (INTEGER) - Daily outflow rate

**Sample Data:** Multiple warehouses with stock tracking

---

## Schema: audit

### Table: audit_log
Immutable audit trail of all system events.

**Columns:**
- `audit_id` (UUID, PK) - Unique identifier for the audit record
- `event_id` (UUID, NOT NULL) - Original event ID from event bus
- `event_type` (TEXT, NOT NULL) - Type of event (e.g., ShipmentCreated, DriverAssigned)
- `timestamp` (TIMESTAMP, NOT NULL) - Event timestamp
- `actor_user_id` (UUID, FK → users) - User who triggered the event
- `actor_role` (TEXT) - Role of the actor
- `actor_msme_id` (UUID, FK → msmes) - MSME of the actor (if applicable)
- `actor_driver_id` (UUID, FK → drivers) - Driver of the actor (if applicable)
- `action` (TEXT, NOT NULL) - Human-readable action description
- `affected_entities` (JSONB, NOT NULL) - JSON array of affected entities with type and ID
- `event_payload` (JSONB) - Full event payload (may be compressed)
- `compressed` (BOOLEAN, DEFAULT false) - Whether event_payload has been compressed
- `compressed_payload` (BYTEA) - Compressed payload data
- `archived` (BOOLEAN, DEFAULT false) - Whether record has been archived to cold storage
- `archived_at` (TIMESTAMP) - Archive timestamp
- `archive_location` (TEXT) - Archive location reference
- `immutable` (BOOLEAN, DEFAULT true, CHECK = true) - Always true - records cannot be modified
- `recorded_at` (TIMESTAMP, DEFAULT CURRENT_TIMESTAMP) - Record creation timestamp

**Constraints:**
- Records are immutable (enforced by trigger)
- Deletes are prevented (enforced by trigger)
- Only compression and archival fields can be updated

**Indexes:**
- `idx_audit_log_event_type` on event_type
- `idx_audit_log_timestamp` on timestamp (DESC)
- `idx_audit_log_actor_user_id` on actor_user_id (partial)
- `idx_audit_log_actor_role` on actor_role
- `idx_audit_log_affected_entities` on affected_entities (GIN)
- `idx_audit_log_event_payload` on event_payload (GIN, partial)
- `idx_audit_log_archived` on archived (partial)

**Triggers:**
- `enforce_audit_log_immutability` - Prevents modification and deletion of audit records

---

## Relationships

### Foreign Keys
- `users.msme_id` → `msmes.msme_id`
- `users.driver_id` → `drivers.driver_id`
- `drivers.vehicle_id` → `vehicles.vehicle_id`
- `warehouses.msme_id` → `msmes.msme_id`
- `shipments.warehouse_id` → `warehouses.warehouse_id`
- `shipments.vehicle_id` → `vehicles.vehicle_id`
- `shipments.driver_id` → `drivers.driver_id`
- `shipment_items.shipment_id` → `shipments.shipment_id` (CASCADE)
- `audit_log.actor_user_id` → `users.user_id`
- `audit_log.actor_msme_id` → `msmes.msme_id`
- `audit_log.actor_driver_id` → `drivers.driver_id`

### Entity Relationships
```
msmes (1) ──< (N) warehouses
msmes (1) ──< (N) users [Seller/Buyer]
drivers (1) ──< (N) users [Driver]
vehicles (1) ──< (N) drivers
warehouses (1) ──< (N) shipments
vehicles (1) ──< (N) shipments
drivers (1) ──< (N) shipments
shipments (1) ──< (N) shipment_items
users (1) ──< (N) audit_log
```

---

## Migrations

Database migrations are located in `migrations/` directory:
1. `001_add_users_table.sql` - Adds users table with 15 sample users
2. `002_add_audit_log_table.sql` - Adds audit log table with 10 sample events
3. `003_add_shipment_items_table.sql` - Adds shipment items table with 35 sample items

Run migrations using:
```powershell
.\run-migrations.ps1 -Host localhost -Database logistics_core -User postgres
```

See `migrations/SAMPLE_DATA.md` for detailed documentation of all sample data included in migrations.

---

## Notes

### Phase-1 Constraints
- Schema is FIXED - no new tables allowed in Phase-1
- All APIs must work within these 8 tables
- Event vocabulary is locked (see `docs/events.md`)
- No AI/ML, no predictive analytics, no route optimization in Phase-1

### Data Integrity
- All tables use UUID primary keys
- Foreign key constraints ensure referential integrity
- Audit log is immutable and append-only
- Timestamps use `TIMESTAMP WITHOUT TIME ZONE`

### Performance
- Indexes on foreign keys for join performance
- GIN indexes on JSONB columns for fast querying
- Partial indexes where appropriate to reduce index size

### Security
- Password hashes use bcrypt
- Role-based access control enforced at application layer
- Audit log tracks all state-changing operations
- Immutability enforced at database level for audit records
