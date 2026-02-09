# Agent Architecture

Agents are stateless, event-driven components that react to business events emitted by APIs. They implement deterministic business logic and either invoke APIs to perform actions or emit proposals that require human approval for high-risk operations.

**Core Principle**: Agents observe events, make decisions, and act through APIs. They never write directly to the database.

## Architecture Principles

### 1. Stateless Operation

- Agents do not maintain state between invocations
- Each event is processed independently
- All necessary context is contained in the event payload or retrieved via read-only API calls
- No in-memory caching or session management

### 2. Event-Driven Activation

- Agents subscribe to specific event types from the event bus
- Agents are triggered only when subscribed events are published
- Multiple agents can subscribe to the same event
- Event processing is asynchronous and non-blocking

### 3. No Direct Database Access

- Agents never write to database tables directly
- All state mutations go through API endpoints
- Agents can read from database for decision-making (read-only queries)
- This ensures audit trail completeness and RBAC enforcement

### 4. Deterministic Logic (Phase-1)

- All agent decision rules are deterministic and rule-based
- No AI/ML, predictive analytics, or optimization algorithms
- Simple threshold-based rules and conditional logic
- Predictable behavior for all inputs

### 5. Proposal-Based High-Risk Operations

- High-risk actions (refunds, cancellations, exceptions) generate proposals
- Proposals require human approval before execution
- Approval workflow: Agent → Proposal → Human Review → API Call
- Timeout and escalation policies for pending approvals

## Agent Lifecycle

```
1. Event Published (by API)
   ↓
2. Event Bus Routes to Subscribed Agents
   ↓
3. Agent Receives Event
   ↓
4. Agent Processes Event (deterministic rules)
   ↓
5a. Low-Risk Action → Agent Calls API Directly
   OR
5b. High-Risk Action → Agent Emits Proposal
   ↓
6. (For Proposals) Human Approves/Rejects
   ↓
7. (If Approved) Agent Calls API
   ↓
8. API Emits New Event (cycle continues)
```

## Phase-1 Agent Catalog

### 1. Monitoring Agent

**Purpose**: Track shipment progress, calculate ETAs, detect delays

**Events Consumed**: ShipmentCreated, DriverAssigned, RouteAssigned, TruckLocationUpdated, DeliveryCompleted

**Actions**: Calculate ETA, Update progress percentage, Detect delays, Log alerts

**Human Approval**: Not required

---

### 2. Exception Resolution Agent

**Purpose**: Handle delivery exceptions and propose resolutions

**Events Consumed**: ExceptionDetected, DeliveryCompleted

**Actions**: Analyze exception severity, Propose driver reassignment, Propose delivery rescheduling, Handle failed deliveries

**Human Approval**: Required (Admin role)

---

### 3. Audit Agent

**Purpose**: Maintain immutable audit trail of all events

**Events Consumed**: ALL

**Actions**: Record event to audit log, Ensure immutability, Provide audit query interface

**Human Approval**: Not required

---

## Event Subscription Model

| Agent | Subscribed Events |
| --- | --- |
| Monitoring Agent | ShipmentCreated, DriverAssigned, RouteAssigned, TruckLocationUpdated, DeliveryCompleted |
| Exception Resolution Agent | ExceptionDetected, DeliveryCompleted |
| Audit Agent | ALL |

## Phase-1 Scope Constraints

**Included**:

- Deterministic, rule-based agent logic
- Event subscription and processing
- API invocation for actions
- Proposal generation for high-risk operations
- Basic monitoring and exception handling
- Append-only audit logging

**Excluded** (Future Enhancements):

- AI/ML-based decision making
- Predictive analytics for delays
- Automated route optimization
- Dynamic driver reassignment algorithms
- Real-time anomaly detection
- Complex multi-agent coordination
- Agent learning from historical data
- Automated proposal approval (all require human review in Phase-1)

