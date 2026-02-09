# Agent Architecture

## Overview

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

### 1. Monitoring Agent (`/backend/agents/monitoring-agent.md`)
**Purpose**: Tracks shipment progress, detects delays, and monitors delivery ETAs

**Events Consumed**:
- ShipmentCreated
- DriverAssigned
- RouteAssigned
- TruckLocationUpdated
- DeliveryCompleted

**Actions**:
- Calculate estimated delivery time
- Detect location-based delays
- Trigger alerts for significant delays
- Update shipment status tracking

**Human Approval**: Not required (monitoring only)

---

### 2. Exception Resolution Agent (`/backend/agents/exception-resolution-agent.md`)
**Purpose**: Handles delivery exceptions, proposes resolutions, and manages escalations

**Events Consumed**:
- ExceptionDetected
- DeliveryCompleted (failed status)

**Actions**:
- Analyze exception severity
- Propose resolution actions (reschedule, reassign driver, cancel)
- Escalate critical exceptions to Admin
- Track exception resolution status

**Human Approval**: Required for all resolution proposals (Admin role)

---

### 3. Audit Agent (`/backend/agents/audit-agent.md`)
**Purpose**: Maintains immutable, append-only audit trail of all system events

**Events Consumed**:
- All events (universal subscriber)

**Actions**:
- Record event to audit log
- Ensure immutability and append-only semantics
- Provide audit trail query interface

**Human Approval**: Not required (logging only)

## Agent Communication Patterns

### Pattern 1: Direct API Invocation (Low-Risk)
```
Event → Agent → Decision → API Call → New Event
```

**Example**: Monitoring Agent receives TruckLocationUpdated, calculates ETA, no API call needed (read-only).

### Pattern 2: Proposal-Approval-Action (High-Risk)
```
Event → Agent → Proposal → Human Review → Approval → API Call → New Event
```

**Example**: Exception Resolution Agent receives ExceptionDetected, proposes driver reassignment, Admin approves, agent calls shipment assignment API.

### Pattern 3: Audit Logging (Universal)
```
Any Event → Audit Agent → Write to Audit Log (append-only)
```

**Example**: Every event is logged with timestamp, actor, action, and affected entities.

## Event Subscription Model

| Agent | Subscribed Events |
|-------|-------------------|
| Monitoring Agent | ShipmentCreated, DriverAssigned, RouteAssigned, TruckLocationUpdated, DeliveryCompleted |
| Exception Resolution Agent | ExceptionDetected |
| Audit Agent | All events (universal subscriber) |

## Proposal Model

High-risk agent actions generate proposals that require human approval:

```json
{
  "proposalId": "uuid",
  "agentName": "exception-resolution-agent",
  "proposalType": "reassign_driver",
  "triggerEvent": {
    "eventId": "uuid",
    "eventType": "ExceptionDetected"
  },
  "proposedAction": {
    "apiEndpoint": "POST /api/shipments/{id}/assign-driver",
    "parameters": {
      "driverId": "new-driver-uuid",
      "vehicleId": "new-vehicle-uuid"
    },
    "reason": "Original driver reported vehicle breakdown"
  },
  "requiresApproval": true,
  "approvalRole": "Admin",
  "status": "pending",
  "createdAt": "2024-01-16T15:00:00Z",
  "expiresAt": "2024-01-16T17:00:00Z"
}
```

### Proposal Workflow

1. **Agent Creates Proposal**: Agent emits proposal with action details
2. **Proposal Stored**: Proposal stored in database (via proposal API)
3. **Admin Notified**: Admin receives notification of pending proposal
4. **Admin Reviews**: Admin reviews proposal details and context
5. **Admin Decides**: Admin approves or rejects proposal
6. **Action Executed**: If approved, agent executes API call
7. **Proposal Closed**: Proposal marked as approved/rejected/expired

### Proposal Timeout Policy

- **Default Timeout**: 2 hours for standard proposals
- **Critical Timeout**: 30 minutes for critical exceptions
- **Escalation**: If timeout reached, escalate to Super_Admin
- **Auto-Reject**: After escalation timeout (4 hours), auto-reject proposal

## Error Handling

### Agent Processing Errors

**Event Processing Failure**:
- Log error with event details
- Do not retry automatically (events are immutable)
- Alert monitoring system
- Manual investigation required

**API Call Failure**:
- Log error with API endpoint and parameters
- Retry with exponential backoff (max 3 attempts)
- If all retries fail, create error proposal for manual resolution
- Alert Admin of failed action

**Proposal Creation Failure**:
- Log error with proposal details
- Alert Admin immediately (high-risk action blocked)
- Manual intervention required

### Agent Failure Isolation

- Agent failures do not affect API operations
- Failed agent processing does not block event publication
- Other agents continue processing events independently
- Dead letter queue for unprocessable events

## Security and Authorization

### Agent Identity

- Each agent has a service account identity
- Service accounts have specific role permissions
- Agents authenticate with API using service tokens
- Service tokens have limited scope (only necessary endpoints)

### Agent Permissions

| Agent | API Permissions |
|-------|-----------------|
| Monitoring Agent | Read-only access to shipments, drivers, vehicles |
| Exception Resolution Agent | Read shipments, create proposals (no direct mutations) |
| Audit Agent | Write-only access to audit log table |

### Audit Trail for Agent Actions

- All agent API calls are logged with agent identity
- Proposal approvals logged with Admin identity
- Clear attribution: which agent proposed, which human approved
- Immutable audit trail of agent decisions and actions

## Testing Strategy

### Unit Tests
- Test individual decision rules with mock events
- Test API call construction with correct parameters
- Test proposal generation with correct structure
- Test error handling for various failure scenarios

### Integration Tests
- Test end-to-end event processing with real event bus
- Test API invocation with test database
- Test proposal workflow with mock approval
- Test agent interaction with multiple events

### Property-Based Tests
- Test that agents never write to database directly
- Test that high-risk actions always generate proposals
- Test that all events are logged by audit agent
- Test that agent decisions are deterministic (same input → same output)

## Monitoring and Observability

### Agent Metrics

- **Event Processing Rate**: Events processed per minute per agent
- **Processing Latency**: Time from event receipt to action completion
- **Error Rate**: Failed event processing attempts
- **Proposal Rate**: Proposals generated per hour
- **Approval Rate**: Percentage of proposals approved vs rejected

### Agent Health Checks

- Periodic heartbeat to confirm agent is running
- Event processing lag monitoring
- Dead letter queue size monitoring
- Alert if agent stops processing events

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

## Agent Development Guidelines

1. **Keep Logic Simple**: Use clear if-then rules, avoid complex algorithms
2. **State Assumptions Explicitly**: Document any assumptions about event data
3. **Fail Safely**: If uncertain, generate proposal rather than auto-execute
4. **Log Extensively**: Log all decisions and actions for debugging
5. **Test Determinism**: Same event should always produce same decision
6. **Respect Boundaries**: Never bypass APIs to write to database
7. **Handle Missing Data**: Gracefully handle incomplete event payloads
8. **Document Rules**: Every decision rule should be documented with rationale

## Agent Configuration

Agents are configured via environment variables or configuration files:

```yaml
monitoring-agent:
  enabled: true
  delay-threshold-minutes: 30
  critical-delay-minutes: 120
  polling-interval-seconds: 60

exception-resolution-agent:
  enabled: true
  auto-escalate-critical: true
  proposal-timeout-hours: 2
  escalation-timeout-hours: 4

audit-agent:
  enabled: true
  retention-days: 2555  # 7 years
  compression-enabled: true
```

## Future Enhancements (Post-Phase-1)

- **Intelligent Monitoring**: ML-based ETA prediction and delay forecasting
- **Automated Resolution**: Auto-approve low-risk exception resolutions
- **Optimization Agents**: Route optimization, driver assignment optimization
- **Predictive Agents**: Predict exceptions before they occur
- **Learning Agents**: Learn from historical data to improve decisions
- **Multi-Agent Coordination**: Agents collaborate on complex scenarios
- **Real-Time Analytics**: Real-time dashboards powered by agent insights
