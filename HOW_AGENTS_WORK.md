# How AI Agents Work in Your Logistics System

## Overview

Your system has **3 autonomous AI agents** that monitor and respond to events in real-time. They work in the background to automate logistics operations, detect problems, and maintain audit trails.

## The Three Agents

### 1. **Monitoring Agent** 📊
**What it does**: Tracks shipments in real-time and detects delays

**How it works**:
1. When you create a shipment → Agent starts tracking it
2. When driver is assigned → Agent calculates estimated delivery time (ETA)
3. As driver updates GPS location → Agent:
   - Calculates distance remaining
   - Updates progress percentage
   - Detects if truck is moving too slow (delay detection)
   - Alerts if GPS stops updating (driver might be in trouble)

**Example Scenario**:
```
10:00 AM - Shipment created for 50kg rice to Bangalore
10:30 AM - Driver Rajesh assigned, ETA calculated: 2 hours
11:00 AM - GPS update: 50% complete, on track
11:30 AM - GPS update: Still at 50%, moving slowly
         → Agent detects: "Delay detected - truck speed below threshold"
12:00 PM - No GPS update for 30 minutes
         → Agent alerts: "Location updates stopped - possible issue"
```

**Configuration** (in `.env`):
- `MONITORING_AVERAGE_SPEED_KMH=40` - Expected truck speed
- `MONITORING_DELAY_THRESHOLD_MINUTES=30` - When to flag delays

---

### 2. **Exception Resolution Agent** 🚨
**What it does**: Handles delivery problems and proposes solutions

**How it works**:
1. Driver reports exception (breakdown, accident, delay)
2. Agent analyzes severity:
   - **Low**: Minor delay (< 30 min)
   - **Medium**: Moderate delay (30-60 min)
   - **High**: Major delay or breakdown (60-180 min)
   - **Critical**: Accident or vehicle breakdown
3. Agent generates resolution proposal:
   - **For delays**: Update ETA, notify customer
   - **For breakdowns**: Reassign to another driver
   - **For accidents**: Escalate to admin immediately
4. Admin reviews and approves/rejects proposal
5. If approved, agent executes the action via API

**Example Scenario**:
```
Driver: "Vehicle breakdown on highway"
         ↓
Agent analyzes: Severity = CRITICAL
         ↓
Agent proposes: "Reassign to Driver Kumar with Vehicle TN-01-AB-1234"
         ↓
Admin reviews proposal in dashboard
         ↓
Admin approves
         ↓
Agent calls API: POST /api/shipments/{id}/assign-driver
         ↓
New driver assigned, customer notified
```

**Why human approval?**
- High-risk actions (reassigning drivers, canceling shipments) need your approval
- Agent proposes, you decide
- Prevents automated mistakes

**Configuration**:
- `EXCEPTION_CRITICAL_TIMEOUT_MINUTES=30` - How long to wait for approval
- `EXCEPTION_MAJOR_DELAY_THRESHOLD_MINUTES=180` - When delay is "major"

---

### 3. **Audit Agent** 📝
**What it does**: Records everything that happens in the system

**How it works**:
1. **Every** event in the system is captured
2. Agent writes to immutable audit log:
   - Who did what
   - When it happened
   - What changed
   - Why it changed
3. Creates audit trail for compliance and debugging

**Example Audit Trail**:
```
2024-01-15 10:30:00 | Admin Maheen | Created shipment SH-001
2024-01-15 10:35:00 | Admin Maheen | Assigned Driver Rajesh to SH-001
2024-01-15 11:00:00 | Driver Rajesh | Updated location for SH-001
2024-01-15 11:30:00 | Driver Rajesh | Reported exception: Vehicle breakdown
2024-01-15 11:35:00 | Exception Agent | Proposed driver reassignment
2024-01-15 11:40:00 | Admin Maheen | Approved driver reassignment
2024-01-15 11:45:00 | Exception Agent | Reassigned to Driver Kumar
2024-01-15 14:00:00 | Driver Kumar | Completed delivery SH-001
```

**Why it matters**:
- **Compliance**: 7-year audit trail for regulations
- **Debugging**: See exactly what happened when things go wrong
- **Accountability**: Track who made which decisions

---

## How Agents Communicate

### Event-Driven Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     Your Actions                         │
│  (Create shipment, assign driver, update location)      │
└────────────────────┬────────────────────────────────────┘
                     │
                     v
┌─────────────────────────────────────────────────────────┐
│                   API Server                             │
│  - Saves to database                                     │
│  - Publishes event to Event Bus                          │
└────────────────────┬────────────────────────────────────┘
                     │
                     v
┌─────────────────────────────────────────────────────────┐
│                   Event Bus                              │
│  (Redis/Kafka - routes events to agents)                │
└──────┬──────────────┬──────────────┬────────────────────┘
       │              │              │
       v              v              v
┌─────────────┐ ┌──────────────┐ ┌──────────────┐
│ Monitoring  │ │  Exception   │ │    Audit     │
│   Agent     │ │  Resolution  │ │    Agent     │
│             │ │    Agent     │ │              │
└─────────────┘ └──────────────┘ └──────────────┘
```

### Event Flow Example

**Scenario**: Driver reports vehicle breakdown

```
1. Driver clicks "Report Exception" in mobile app
   ↓
2. API receives request: POST /api/shipments/SH-001/report-exception
   ↓
3. API saves exception to database
   ↓
4. API publishes event: "ExceptionDetected"
   ↓
5. Event Bus routes to subscribed agents:
   - Exception Resolution Agent (handles it)
   - Monitoring Agent (updates tracking)
   - Audit Agent (logs it)
   ↓
6. Exception Resolution Agent:
   - Analyzes: severity = CRITICAL
   - Finds available drivers
   - Creates proposal: "Reassign to Driver Kumar"
   - Saves proposal to database
   ↓
7. You (Admin) see notification in dashboard
   ↓
8. You review and approve proposal
   ↓
9. Agent executes: POST /api/shipments/SH-001/assign-driver
   ↓
10. New event published: "DriverAssigned"
    ↓
11. Monitoring Agent updates tracking with new driver
```

---

## Agent Rules (Phase-1)

### What Agents CAN Do:
✅ Monitor shipments in real-time
✅ Detect delays and exceptions
✅ Calculate ETAs and progress
✅ Generate resolution proposals
✅ Log all events to audit trail
✅ Call APIs after human approval

### What Agents CANNOT Do:
❌ Make high-risk decisions without approval
❌ Write directly to database (must use APIs)
❌ Use AI/ML or predictive analytics (Phase-1 is rule-based)
❌ Auto-approve their own proposals
❌ Modify or delete audit logs

### Why These Rules?
- **Safety**: High-risk actions need human oversight
- **Auditability**: All changes go through APIs (logged)
- **Simplicity**: Rule-based logic is predictable and debuggable
- **Control**: You stay in control of critical decisions

---

## Running the Agents

### Start Agents Service

```powershell
cd msme-smart-logistics/backend/agents-service
npm start
```

### Check if Agents are Running

```powershell
# Test agents
node test-agents.js
```

Expected output:
```
✓ MonitoringAgent initialized
✓ ExceptionResolutionAgent initialized
✓ AuditAgent initialized
All agents running successfully!
```

### Configuration

Edit `msme-smart-logistics/backend/agents-service/.env`:

```bash
# Database connection
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=logistics_core1
DATABASE_USER=postgres
DATABASE_PASSWORD=Maheen@2115

# Event Bus (Redis or Kafka)
EVENT_BUS_TYPE=redis
REDIS_URL=redis://localhost:6379

# Monitoring Agent Settings
MONITORING_AVERAGE_SPEED_KMH=40
MONITORING_DELAY_THRESHOLD_MINUTES=30
MONITORING_WARNING_THRESHOLD_MINUTES=30
MONITORING_CRITICAL_THRESHOLD_MINUTES=60

# Exception Resolution Settings
EXCEPTION_CRITICAL_TIMEOUT_MINUTES=30
EXCEPTION_URGENT_TIMEOUT_MINUTES=60
EXCEPTION_STANDARD_TIMEOUT_MINUTES=120
EXCEPTION_MAJOR_DELAY_THRESHOLD_MINUTES=180

# Audit Settings
AUDIT_RETENTION_DAYS=2555  # 7 years
AUDIT_COMPRESSION_ENABLED=true
```

---

## Real-World Example

### Complete Delivery Flow with Agents

**10:00 AM - You create shipment**
```
Action: Create shipment for 100kg rice to Mumbai
Event: ShipmentCreated
Agents: 
  - Monitoring Agent: Starts tracking
  - Audit Agent: Logs creation
```

**10:30 AM - You assign driver**
```
Action: Assign Driver Rajesh with truck TN-01-AB-1234
Event: DriverAssigned
Agents:
  - Monitoring Agent: Calculates ETA (4 hours, delivery by 2:30 PM)
  - Audit Agent: Logs assignment
```

**11:00 AM - Driver starts journey**
```
Action: Driver updates GPS location
Event: TruckLocationUpdated
Agents:
  - Monitoring Agent: Progress 25%, on track
  - Audit Agent: Logs location update
```

**12:00 PM - Traffic jam**
```
Action: Driver reports delay (heavy traffic)
Event: ExceptionDetected (severity: medium)
Agents:
  - Exception Resolution Agent: Proposes "Update ETA to 3:30 PM"
  - Monitoring Agent: Updates tracking status to "delayed"
  - Audit Agent: Logs exception
```

**12:05 PM - You approve ETA update**
```
Action: You approve proposal in dashboard
Agents:
  - Exception Resolution Agent: Updates shipment ETA via API
  - Audit Agent: Logs approval and ETA change
```

**3:15 PM - Delivery completed**
```
Action: Driver marks delivery complete
Event: DeliveryCompleted
Agents:
  - Monitoring Agent: Records final metrics (45 min late)
  - Audit Agent: Logs completion with proof of delivery
```

---

## Benefits of Agent Architecture

### For You (Service Provider):
1. **Automated Monitoring**: Don't need to manually track every shipment
2. **Proactive Alerts**: Get notified of problems before customers complain
3. **Decision Support**: Agents propose solutions, you approve
4. **Complete Audit Trail**: Every action logged for compliance
5. **Scalability**: Agents handle 100s of shipments simultaneously

### For Your Customers (MSMEs):
1. **Real-time Tracking**: Always know where their shipment is
2. **Proactive Updates**: Get notified of delays automatically
3. **Faster Resolution**: Problems handled quickly with agent proposals
4. **Transparency**: Complete audit trail of their shipments

### For Drivers:
1. **Automated Reporting**: System tracks progress automatically
2. **Quick Exception Handling**: Report problems easily, get help fast
3. **Clear Instructions**: Know exactly what to do when issues arise

---

## Future Enhancements (Post-Phase-1)

Once Phase-1 is stable, agents can be enhanced with:

- **AI/ML Predictions**: Predict delays before they happen
- **Auto-Approval**: Low-risk actions auto-approved
- **Route Optimization**: Suggest better routes in real-time
- **Demand Forecasting**: Predict busy periods
- **Anomaly Detection**: Detect unusual patterns
- **Smart Scheduling**: Optimize driver assignments

---

## Troubleshooting

### Agents not responding to events?
1. Check if agents service is running: `npm start`
2. Check if event bus (Redis) is running
3. Check logs: `msme-smart-logistics/backend/agents-service/logs/`

### Proposals not appearing?
1. Check if Exception Resolution Agent is running
2. Check database for proposals: `SELECT * FROM agent_proposals`
3. Check agent logs for errors

### Audit trail missing events?
1. Check if Audit Agent is running
2. Check database: `SELECT * FROM audit_trail ORDER BY timestamp DESC`
3. Verify event bus is publishing events

---

## Summary

Your agents work like **smart assistants** that:
- **Watch** everything happening in your logistics system
- **Detect** problems automatically (delays, exceptions)
- **Propose** solutions for you to approve
- **Record** everything for compliance and debugging

They run in the background 24/7, handling routine monitoring while escalating important decisions to you. This gives you the benefits of automation while keeping you in control.
