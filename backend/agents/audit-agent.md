# Audit Agent

## Purpose

The Audit Agent maintains an immutable, append-only audit trail of all system events. It subscribes to all events published by APIs and records them with complete context (timestamp, actor, action, affected entities) for compliance, security, and debugging purposes.

The audit trail is permanent, tamper-proof, and provides a complete history of all state changes in the system.

## Events Consumed

The Audit Agent is a **universal subscriber** - it subscribes to ALL events published by the system:

### Order Events
- OrderPlaced
- OrderConfirmed
- OrderCancelled

### Inventory Events
- StockInRecorded
- StockReserved
- StockOutApproved

### Logistics Events
- ShipmentCreated
- DriverAssigned
- RouteAssigned
- TruckLocationUpdated
- ExceptionDetected
- DeliveryCompleted

### Finance Events
- InvoiceGenerated
- PaymentPending
- PaymentReceived

### All Future Events
Any new event type added to the system is automatically audited.

## Decision Rules

### Rule 1: Record Every Event

**Trigger**: Any event published to event bus

**Condition**: Event has valid structure (eventId, eventType, timestamp, actor, payload)

**Logic**:
```
event = received_event

// Extract core audit fields
audit_record = {
  auditId: generate_uuid(),
  eventId: event.eventId,
  eventType: event.eventType,
  timestamp: event.timestamp,
  actor: {
    userId: event.actor.userId,
    role: event.actor.role,
    msmeId: event.actor.msmeId (if present),
    driverId: event.actor.driverId (if present)
  },
  action: derive_action_description(event.eventType),
  affectedEntities: extract_entities(event.payload),
  eventPayload: event.payload,  // Full event data
  immutable: true,
  recordedAt: current_timestamp()
}

// Write to audit log (append-only)
append_to_audit_log(audit_record)
```

**Action**: Append audit record to audit log table

**Output**: Audit record persisted in database

---

### Rule 2: Derive Human-Readable Action Description

**Trigger**: Event received for auditing

**Condition**: Event type is recognized

**Logic**:
```
FUNCTION derive_action_description(event_type):
  SWITCH event_type:
    CASE "ShipmentCreated":
      RETURN "Created new shipment"
    CASE "DriverAssigned":
      RETURN "Assigned driver to shipment"
    CASE "RouteAssigned":
      RETURN "Assigned route to shipment"
    CASE "TruckLocationUpdated":
      RETURN "Updated truck GPS location"
    CASE "ExceptionDetected":
      RETURN "Reported delivery exception"
    CASE "DeliveryCompleted":
      RETURN "Completed delivery"
    CASE "StockInRecorded":
      RETURN "Recorded stock received at warehouse"
    CASE "StockReserved":
      RETURN "Reserved stock for shipment"
    CASE "StockOutApproved":
      RETURN "Approved stock dispatch from warehouse"
    CASE "OrderPlaced":
      RETURN "Placed new order"
    CASE "OrderConfirmed":
      RETURN "Confirmed order"
    CASE "OrderCancelled":
      RETURN "Cancelled order"
    CASE "InvoiceGenerated":
      RETURN "Generated invoice"
    CASE "PaymentReceived":
      RETURN "Received payment"
    DEFAULT:
      RETURN "Performed action: " + event_type
  END SWITCH
END FUNCTION
```

**Action**: Generate human-readable action description

**Output**: Action description stored in audit record

---

### Rule 3: Extract Affected Entities

**Trigger**: Event received for auditing

**Condition**: Event payload contains entity references

**Logic**:
```
FUNCTION extract_entities(payload):
  entities = []
  
  // Extract shipment entity
  IF payload.shipmentId EXISTS THEN
    entities.append({
      entityType: "Shipment",
      entityId: payload.shipmentId
    })
  END IF
  
  // Extract driver entity
  IF payload.driverId EXISTS THEN
    entities.append({
      entityType: "Driver",
      entityId: payload.driverId
    })
  END IF
  
  // Extract vehicle entity
  IF payload.vehicleId EXISTS THEN
    entities.append({
      entityType: "Vehicle",
      entityId: payload.vehicleId
    })
  END IF
  
  // Extract warehouse entity
  IF payload.warehouseId EXISTS THEN
    entities.append({
      entityType: "Warehouse",
      entityId: payload.warehouseId
    })
  END IF
  
  // Extract MSME entities
  IF payload.msmeId EXISTS THEN
    entities.append({
      entityType: "MSME",
      entityId: payload.msmeId
    })
  END IF
  
  IF payload.buyerMsmeId EXISTS THEN
    entities.append({
      entityType: "MSME",
      entityId: payload.buyerMsmeId
    })
  END IF
  
  // Extract order entity (future)
  IF payload.orderId EXISTS THEN
    entities.append({
      entityType: "Order",
      entityId: payload.orderId
    })
  END IF
  
  // Extract invoice entity (future)
  IF payload.invoiceId EXISTS THEN
    entities.append({
      entityType: "Invoice",
      entityId: payload.invoiceId
    })
  END IF
  
  RETURN entities
END FUNCTION
```

**Action**: Extract all entity references from event payload

**Output**: List of affected entities stored in audit record

---

### Rule 4: Enforce Immutability

**Trigger**: Any attempt to modify or delete audit records

**Condition**: Always enforced

**Logic**:
```
// Database constraints enforce immutability
// Audit log table has:
// - No UPDATE permission for any user/service
// - No DELETE permission for any user/service
// - Only INSERT permission for Audit Agent service account

// Application-level enforcement
IF operation = "UPDATE" OR operation = "DELETE" THEN
  REJECT operation
  LOG security_violation(
    operation: operation,
    attempted_by: current_user,
    message: "Attempted to modify immutable audit log"
  )
  ALERT security_team
END IF

// Only allow INSERT (append)
IF operation = "INSERT" THEN
  ALLOW operation
END IF
```

**Action**: Reject any non-append operations on audit log

**Output**: Security violation logged if modification attempted

---

### Rule 5: Compress Old Audit Records

**Trigger**: Periodic job (daily at midnight)

**Condition**: Audit records older than 90 days

**Logic**:
```
// Compression for storage efficiency (optional)
old_records = get_audit_records(older_than: 90 days, compressed: false)

FOR EACH record IN old_records DO
  // Compress event payload (large field)
  compressed_payload = gzip_compress(record.eventPayload)
  
  // Update compression flag (only field allowed to update)
  record.compressed = true
  record.compressedPayload = compressed_payload
  record.eventPayload = null  // Clear uncompressed data
  
  // Note: This is the ONLY update allowed on audit records
  // It does not modify the audit content, only the storage format
END FOR
```

**Action**: Compress old audit records for storage efficiency

**Output**: Audit records compressed, original data preserved

---

### Rule 6: Enforce Retention Policy

**Trigger**: Periodic job (monthly)

**Condition**: Audit records older than retention period

**Logic**:
```
retention_days = 2555  // 7 years (Indian compliance requirement)

// Archive old records to cold storage
old_records = get_audit_records(older_than: retention_days)

FOR EACH record IN old_records DO
  // Move to cold storage (S3, Glacier, etc.)
  archive_to_cold_storage(record)
  
  // Mark as archived (do not delete from database)
  record.archived = true
  record.archivedAt = current_timestamp()
  record.archiveLocation = cold_storage_path
END FOR

// Note: Records are NEVER deleted, only archived
// Archived records can be retrieved for compliance/legal purposes
```

**Action**: Archive old audit records to cold storage

**Output**: Audit records archived, still accessible if needed

---

## Actions and Outputs

### Low-Risk Actions (No Approval Required)

1. **Append Audit Record**: Write new audit record to database (append-only)
2. **Compress Old Records**: Compress audit records for storage efficiency
3. **Archive Old Records**: Move old records to cold storage

### No High-Risk Actions

The Audit Agent does not perform any high-risk actions. It only appends to the audit log and manages storage.

## APIs Invoked

### No API Calls

The Audit Agent does NOT call any APIs. It writes directly to the audit log database table using a dedicated service account with write-only permissions.

**Rationale**: 
- Audit logging must be fast and reliable
- Cannot depend on API availability
- Direct database write ensures audit trail completeness
- Service account has restricted permissions (write-only to audit table)

## Human Approval Requirements

**None**: The Audit Agent does not require human approval for any actions. Audit logging is automatic and mandatory for all events.

## Failure Handling

### Event Processing Failures

**Malformed Event**:
- If event is missing required fields (eventId, eventType, timestamp), log error
- Attempt to record partial audit entry with available data
- Alert monitoring system of malformed event
- Do not block event processing

**Database Write Failure**:
- If audit log write fails, retry up to 5 times with exponential backoff
- If all retries fail, write to local file system as backup
- Alert monitoring system immediately (critical failure)
- Investigate and recover from backup once database is available

**Duplicate Event**:
- If event with same eventId already audited, skip (idempotent)
- Log warning for investigation
- Do not create duplicate audit record

### Storage Failures

**Disk Space Full**:
- Alert monitoring system immediately
- Trigger emergency compression of old records
- Trigger emergency archival to cold storage
- Prevent system from accepting new events until space available

**Compression Failure**:
- If compression fails, leave record uncompressed
- Log error for investigation
- Continue processing other records

**Archive Failure**:
- If cold storage unavailable, retry later
- Keep records in database until successful archive
- Alert monitoring system

### Escalation

**Critical Failures**:
- Database write failures escalate to Super_Admin immediately
- Disk space issues escalate to infrastructure team
- Security violations (attempted modifications) escalate to security team

**Non-Critical Failures**:
- Compression failures logged for investigation
- Archive delays logged but not escalated

## Audit Log Schema

The audit log table has the following structure:

```sql
CREATE TABLE audit_log (
  audit_id UUID PRIMARY KEY,
  event_id UUID NOT NULL,
  event_type VARCHAR(100) NOT NULL,
  timestamp TIMESTAMP NOT NULL,
  actor_user_id UUID,
  actor_role VARCHAR(50),
  actor_msme_id UUID,
  actor_driver_id UUID,
  action VARCHAR(500) NOT NULL,
  affected_entities JSONB NOT NULL,
  event_payload JSONB,
  compressed BOOLEAN DEFAULT FALSE,
  compressed_payload BYTEA,
  archived BOOLEAN DEFAULT FALSE,
  archived_at TIMESTAMP,
  archive_location VARCHAR(500),
  immutable BOOLEAN DEFAULT TRUE,
  recorded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  
  -- Indexes for fast querying
  INDEX idx_event_type (event_type),
  INDEX idx_timestamp (timestamp),
  INDEX idx_actor_user_id (actor_user_id),
  INDEX idx_affected_entities (affected_entities),
  
  -- Constraints
  CONSTRAINT no_updates CHECK (immutable = TRUE),
  CONSTRAINT no_deletes CHECK (immutable = TRUE)
);

-- Permissions
GRANT INSERT ON audit_log TO audit_agent_service_account;
GRANT SELECT ON audit_log TO admin_role, super_admin_role;
REVOKE UPDATE, DELETE ON audit_log FROM ALL;
```

## Audit Query Interface

The Audit Agent provides a read-only query interface for retrieving audit records:

### Query by Entity

```
GET /api/audit/entity/{entityType}/{entityId}
```

Returns all audit records affecting a specific entity (e.g., all events for shipment X).

### Query by Actor

```
GET /api/audit/actor/{userId}
```

Returns all audit records for actions performed by a specific user.

### Query by Time Range

```
GET /api/audit/range?start={timestamp}&end={timestamp}
```

Returns all audit records within a time range.

### Query by Event Type

```
GET /api/audit/events/{eventType}
```

Returns all audit records for a specific event type.

### Full Audit Trail for Entity

```
GET /api/audit/trail/{entityType}/{entityId}
```

Returns complete chronological audit trail for an entity with human-readable descriptions.

## Audit Metrics

The Audit Agent tracks the following metrics:

### Operational Metrics

- **Events Audited**: Total count of events recorded
- **Audit Write Latency**: Time to write audit record (should be <10ms)
- **Audit Write Failures**: Count of failed audit writes
- **Disk Space Used**: Total size of audit log table
- **Compression Ratio**: Space saved by compression
- **Archive Rate**: Records archived per month

### Compliance Metrics

- **Audit Coverage**: Percentage of events successfully audited (should be 100%)
- **Retention Compliance**: Percentage of records within retention policy
- **Immutability Violations**: Count of attempted modifications (should be 0)
- **Query Response Time**: Time to retrieve audit records

## Example Event Processing Flows

### Flow 1: Shipment Created Event

```
1. ShipmentCreated event published by API
   - eventId: "evt-001"
   - eventType: "ShipmentCreated"
   - timestamp: "2024-01-15T10:30:00Z"
   - actor: {userId: "user-123", role: "MSME_Seller"}
   - payload: {shipmentId: "ship-456", msmeId: "msme-789", ...}

2. Audit Agent receives event
   - Validates event structure
   - All required fields present

3. Agent derives action description
   - action: "Created new shipment"

4. Agent extracts affected entities
   - entities: [
       {entityType: "Shipment", entityId: "ship-456"},
       {entityType: "MSME", entityId: "msme-789"}
     ]

5. Agent creates audit record
   - auditId: "audit-001"
   - eventId: "evt-001"
   - eventType: "ShipmentCreated"
   - timestamp: "2024-01-15T10:30:00Z"
   - actor: {userId: "user-123", role: "MSME_Seller"}
   - action: "Created new shipment"
   - affectedEntities: [...]
   - eventPayload: {...}
   - immutable: true
   - recordedAt: "2024-01-15T10:30:00.123Z"

6. Agent writes to audit log
   - INSERT INTO audit_log VALUES (...)
   - Write successful

7. Audit record persisted
   - Immutable and permanent
```

### Flow 2: Query Audit Trail for Shipment

```
1. Admin requests audit trail
   - GET /api/audit/trail/Shipment/ship-456

2. Audit Agent queries database
   - SELECT * FROM audit_log
     WHERE affected_entities @> '[{"entityType": "Shipment", "entityId": "ship-456"}]'
     ORDER BY timestamp ASC

3. Agent retrieves records
   - ShipmentCreated at 10:30
   - DriverAssigned at 11:00
   - RouteAssigned at 11:15
   - TruckLocationUpdated at 14:30
   - ExceptionDetected at 15:00
   - DeliveryCompleted at 16:30

4. Agent formats response
   - Chronological list with human-readable descriptions
   - Includes actor information for each action

5. Response returned to Admin
   - Complete audit trail for shipment lifecycle
```

### Flow 3: Attempted Audit Modification (Security Violation)

```
1. Malicious user attempts to modify audit record
   - UPDATE audit_log SET action = "Modified" WHERE audit_id = "audit-001"

2. Database constraint rejects operation
   - CHECK constraint violation: immutable = TRUE

3. Database logs security violation
   - Attempted UPDATE on immutable table

4. Audit Agent detects violation
   - Monitors database logs for violations

5. Agent alerts security team
   - level: "CRITICAL"
   - message: "Attempted modification of audit log"
   - user: "malicious-user-id"
   - timestamp: current_time

6. Security team investigates
   - Reviews user activity
   - Takes appropriate action
```

## Configuration

The Audit Agent is configured with the following parameters:

```yaml
audit-agent:
  enabled: true
  
  # Retention
  retention-days: 2555  # 7 years
  
  # Compression
  compression-enabled: true
  compression-age-days: 90
  compression-algorithm: "gzip"
  
  # Archival
  archival-enabled: true
  cold-storage-provider: "s3"
  cold-storage-bucket: "audit-archive"
  
  # Performance
  batch-size: 1000  # Process events in batches
  write-timeout-ms: 100
  max-retry-attempts: 5
  
  # Monitoring
  alert-on-write-failure: true
  alert-on-disk-space-threshold: 90  # percent
  
  # Query Limits
  max-query-results: 10000
  query-timeout-seconds: 30
```

## Security Considerations

### Access Control

- **Write Access**: Only Audit Agent service account can write to audit log
- **Read Access**: Only Admin and Super_Admin roles can query audit log
- **No Modification**: No user or service can update or delete audit records
- **Service Account**: Audit Agent uses dedicated service account with minimal permissions

### Data Protection

- **Encryption at Rest**: Audit log table encrypted in database
- **Encryption in Transit**: All audit queries over HTTPS
- **Sensitive Data**: Event payloads may contain sensitive data (handled by encryption)
- **Access Logging**: All audit queries are themselves logged

### Compliance

- **Immutability**: Enforced by database constraints and application logic
- **Retention**: 7-year retention meets Indian compliance requirements
- **Auditability**: Audit log itself is auditable (who queried what, when)
- **Tamper-Proof**: Any modification attempt triggers security alert

## Phase-1 Scope

**Included**:
- Universal event subscription (all events audited)
- Immutable, append-only audit log
- Human-readable action descriptions
- Entity extraction and tracking
- Audit query interface
- Compression for old records
- Archival to cold storage
- Security violation detection

**Excluded** (Future Enhancements):
- Real-time audit analytics dashboard
- Anomaly detection in audit patterns
- Automated compliance reporting
- Audit log replication across regions
- Advanced search with full-text indexing
- Audit log visualization tools
- Integration with SIEM systems
- Blockchain-based audit trail (for enhanced tamper-proofing)
