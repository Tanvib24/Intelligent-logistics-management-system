# MSME Smart Logistics - Agents Service

Event-driven autonomous agents for monitoring, exception resolution, and audit trail management.

## Overview

The Agents Service implements three autonomous agents that subscribe to system events and perform automated actions:

1. **MonitoringAgent**: Tracks shipment progress, calculates ETAs, and detects delays
2. **ExceptionResolutionAgent**: Handles delivery exceptions and generates resolution proposals
3. **AuditAgent**: Maintains an immutable audit trail of all system events

All agents follow the event-driven architecture pattern:
- Subscribe to events from the event bus
- Process events according to decision rules
- Generate proposals for high-risk actions (require human approval)
- Maintain stateless operation (no direct database writes)

## Architecture

```
┌─────────────────┐
│   Event Bus     │
│  (Redis/Kafka)  │
└────────┬────────┘
         │
         ├──────────────┬──────────────┬──────────────┐
         │              │              │              │
         v              v              v              v
┌────────────────┐ ┌────────────┐ ┌────────────┐ ┌────────────┐
│ Monitoring     │ │ Exception  │ │   Audit    │ │  Future    │
│    Agent       │ │ Resolution │ │   Agent    │ │  Agents    │
│                │ │   Agent    │ │            │ │            │
└────────────────┘ └────────────┘ └────────────┘ └────────────┘
```

## Agents

### MonitoringAgent

**Purpose**: Real-time shipment tracking and delay detection

**Events Consumed**:
- ShipmentCreated
- DriverAssigned
- RouteAssigned
- TruckLocationUpdated
- DeliveryCompleted

**Key Features**:
- Calculate initial ETA based on route distance
- Update ETA based on real-time location updates
- Detect delays by comparing required speed vs average speed
- Track progress percentage
- Alert on stale location updates (no GPS update for 30+ minutes)

**Configuration** (via environment variables):
```bash
MONITORING_AVERAGE_SPEED_KMH=40
MONITORING_DELAY_THRESHOLD_MINUTES=30
MONITORING_WARNING_THRESHOLD_MINUTES=30
MONITORING_CRITICAL_THRESHOLD_MINUTES=60
```

### ExceptionResolutionAgent

**Purpose**: Automated exception handling with human-in-the-loop approval

**Events Consumed**:
- ExceptionDetected
- DeliveryCompleted (failed status)

**Key Features**:
- Analyze exception severity (low, medium, high, critical)
- Generate resolution proposals:
  - Driver reassignment (for breakdowns/accidents)
  - Delivery rescheduling (for major delays)
  - ETA updates (for moderate delays)
  - Failed delivery handling (reschedule or return to warehouse)
- Proposal timeout and escalation
- All actions require Admin approval

**Configuration**:
```bash
EXCEPTION_CRITICAL_TIMEOUT_MINUTES=30
EXCEPTION_URGENT_TIMEOUT_MINUTES=60
EXCEPTION_STANDARD_TIMEOUT_MINUTES=120
EXCEPTION_ESCALATION_TIMEOUT_HOURS=4
EXCEPTION_MAJOR_DELAY_THRESHOLD_MINUTES=180
```

### AuditAgent

**Purpose**: Immutable audit trail for compliance and debugging

**Events Consumed**: ALL events (universal subscriber)

**Key Features**:
- Record every system event with full context
- Extract affected entities (shipments, drivers, vehicles, etc.)
- Generate human-readable action descriptions
- Maintain immutable, append-only audit log
- Query audit trail by entity, actor, time range, or event type

**Configuration**:
```bash
AUDIT_RETENTION_DAYS=2555  # 7 years
AUDIT_COMPRESSION_ENABLED=true
AUDIT_COMPRESSION_AGE_DAYS=90
AUDIT_BATCH_SIZE=1000
```

## Setup

### Prerequisites

- Node.js 18+
- TypeScript 5+
- PostgreSQL (for production database)
- Redis or Kafka (for event bus)

### Installation

```bash
cd msme-smart-logistics/backend/agents-service
npm install
```

### Configuration

Create a `.env` file:

```bash
# Database
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=msme_logistics
DATABASE_USER=postgres
DATABASE_PASSWORD=your_password

# Event Bus
EVENT_BUS_TYPE=redis  # or kafka
REDIS_URL=redis://localhost:6379
# KAFKA_BROKERS=localhost:9092

# Monitoring Agent
MONITORING_AVERAGE_SPEED_KMH=40
MONITORING_DELAY_THRESHOLD_MINUTES=30

# Exception Resolution Agent
EXCEPTION_CRITICAL_TIMEOUT_MINUTES=30
EXCEPTION_URGENT_TIMEOUT_MINUTES=60

# Audit Agent
AUDIT_RETENTION_DAYS=2555
AUDIT_COMPRESSION_ENABLED=true
```

### Running

Development mode:
```bash
npm run dev
```

Production mode:
```bash
npm run build
npm start
```

## Event Flow Example

### Shipment Tracking Flow

```
1. API creates shipment
   → ShipmentCreated event published

2. MonitoringAgent receives event
   → Initializes tracking metrics
   → Sets initial status: "created"

3. API assigns driver
   → DriverAssigned event published

4. MonitoringAgent receives event
   → Updates status: "assigned"
   → Calculates initial ETA

5. Driver starts journey
   → TruckLocationUpdated events published (every 5 minutes)

6. MonitoringAgent receives location updates
   → Calculates distance remaining
   → Updates progress percentage
   → Detects if delay is occurring
   → Alerts if location updates stop

7. Delivery completed
   → DeliveryCompleted event published

8. MonitoringAgent receives event
   → Marks progress: 100%
   → Calculates delivery performance (on-time/late/early)
```

### Exception Resolution Flow

```
1. Driver reports breakdown
   → ExceptionDetected event published

2. ExceptionResolutionAgent receives event
   → Analyzes severity: "critical"
   → Finds available replacement drivers
   → Generates proposal: "reassign_driver"
   → Sets timeout: 30 minutes

3. Admin receives notification
   → Reviews proposal in dashboard
   → Sees exception details and proposed driver

4. Admin approves proposal
   → Agent executes API call
   → POST /api/shipments/{id}/assign-driver

5. New driver assigned
   → DriverAssigned event published
   → MonitoringAgent updates tracking
```

### Audit Trail Flow

```
1. ANY event published to event bus
   → AuditAgent receives event (universal subscriber)

2. AuditAgent processes event
   → Extracts actor information
   → Derives human-readable action description
   → Extracts affected entities
   → Creates immutable audit record

3. Audit record stored
   → Append-only (no updates/deletes)
   → Indexed by entity, actor, time, event type

4. Admin queries audit trail
   → GET /api/audit/trail/Shipment/{id}
   → Returns complete chronological history
```

## Testing

Run tests:
```bash
npm test
```

Run with coverage:
```bash
npm run test:coverage
```

## Monitoring

The agents expose metrics for monitoring:

### MonitoringAgent Metrics
- Active shipments being tracked
- Average delivery time vs estimated
- Delay detection rate
- Stale location alerts

### ExceptionResolutionAgent Metrics
- Total exceptions processed
- Resolution rate (approved/rejected/expired)
- Average resolution time
- Escalation rate

### AuditAgent Metrics
- Total events audited
- Audit write latency
- Audit coverage (should be 100%)
- Storage usage

## Phase-1 Scope

**Included**:
- Basic event-driven agent architecture
- Rule-based decision logic
- Proposal-based high-risk operations
- Human approval workflow
- Immutable audit trail

**Excluded** (Future Enhancements):
- ML-based predictive analytics
- Automated low-risk actions (all require approval in Phase-1)
- Real-time optimization algorithms
- Advanced anomaly detection
- Integration with external services (weather, traffic)

## Contributing

When adding new agents:

1. Create agent class in `src/agents/`
2. Subscribe to relevant events
3. Implement decision rules as private methods
4. Generate proposals for high-risk actions
5. Add configuration via environment variables
6. Update this README with agent documentation
7. Add tests for agent logic

## License

Proprietary - MSME Smart Logistics Platform
