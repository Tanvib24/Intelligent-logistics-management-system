# Exception Resolution Agent

## Purpose

The Exception Resolution Agent handles delivery exceptions and failures by analyzing the situation, proposing resolution actions, and managing escalations. All resolution actions require human approval (Admin role) before execution, following the proposal-based high-risk operation pattern.

## Events Consumed

The Exception Resolution Agent subscribes to the following events:

1. **ExceptionDetected**: Triggered when a driver or system reports a delivery exception
2. **DeliveryCompleted** (with failed status): Triggered when a delivery fails

## Decision Rules

### Rule 1: Analyze Exception Severity

**Trigger**: ExceptionDetected event received

**Condition**: Exception has type and description

**Logic**:
```
exception_type = event.payload.exceptionType
reported_severity = event.payload.severity  // low, medium, high, critical

// Override severity based on exception type
IF exception_type IN ["accident", "breakdown"] THEN
  calculated_severity = "critical"
ELSE IF exception_type = "delay" AND estimated_delay > 120 minutes THEN
  calculated_severity = "high"
ELSE IF exception_type IN ["weather", "road_closure"] THEN
  calculated_severity = "medium"
ELSE
  calculated_severity = reported_severity
END IF

// Determine urgency
IF calculated_severity = "critical" THEN
  response_urgency = "immediate"  // 30 min timeout
ELSE IF calculated_severity = "high" THEN
  response_urgency = "urgent"  // 1 hour timeout
ELSE
  response_urgency = "standard"  // 2 hour timeout
END IF
```

**Action**: Store severity analysis in exception tracking

**Output**: Severity classification logged

---

### Rule 2: Propose Driver Reassignment

**Trigger**: ExceptionDetected event with type "breakdown" or "accident"

**Condition**: Exception severity is "critical" or "high"

**Logic**:
```
shipment = get_shipment(event.payload.shipmentId)
current_driver = get_driver(shipment.driverId)
current_vehicle = get_vehicle(shipment.vehicleId)

// Find available replacement driver
available_drivers = get_available_drivers(
  city: shipment.deliveryAddress.city,
  license_type: current_vehicle.vehicleType
)

IF available_drivers.length > 0 THEN
  // Select driver with highest rating or most deliveries
  replacement_driver = available_drivers[0]
  replacement_vehicle = get_vehicle(replacement_driver.vehicleId)
  
  proposal_type = "reassign_driver"
  proposal_action = {
    api_endpoint: "POST /api/shipments/{id}/assign-driver",
    parameters: {
      driverId: replacement_driver.driverId,
      vehicleId: replacement_vehicle.vehicleId
    },
    reason: "Original driver reported " + exception_type + ": " + exception.description
  }
ELSE
  // No available drivers - propose cancellation
  proposal_type = "cancel_shipment"
  proposal_action = {
    api_endpoint: "POST /api/shipments/{id}/cancel",
    parameters: {
      reason: "No available drivers for reassignment after " + exception_type
    }
  }
END IF
```

**Action**: Generate proposal for Admin approval

**Output**: Proposal created with type "reassign_driver" or "cancel_shipment"

---

### Rule 3: Propose Delivery Rescheduling

**Trigger**: ExceptionDetected event with type "delay" or "weather" or "road_closure"

**Condition**: Exception severity is "medium" or "high"

**Logic**:
```
shipment = get_shipment(event.payload.shipmentId)
estimated_delay = event.payload.estimatedDelay  // in minutes

IF estimated_delay > 180 minutes THEN
  // Delay too long - propose reschedule to next day
  new_estimated_date = current_date + 1 day
  
  proposal_type = "reschedule_delivery"
  proposal_action = {
    api_endpoint: "PUT /api/shipments/{id}",
    parameters: {
      estimatedDeliveryDate: new_estimated_date,
      status: "rescheduled"
    },
    reason: "Delay of " + estimated_delay + " minutes due to " + exception_type
  }
ELSE IF estimated_delay > 60 minutes THEN
  // Moderate delay - propose updated ETA
  new_estimated_date = shipment.estimatedDeliveryDate + estimated_delay minutes
  
  proposal_type = "update_eta"
  proposal_action = {
    api_endpoint: "PUT /api/shipments/{id}",
    parameters: {
      estimatedDeliveryDate: new_estimated_date
    },
    reason: "Updated ETA due to " + exception_type + " causing " + estimated_delay + " min delay"
  }
ELSE
  // Minor delay - no action needed, just log
  proposal_type = "none"
  log_message = "Minor delay of " + estimated_delay + " minutes, monitoring"
END IF
```

**Action**: Generate proposal for rescheduling or ETA update (if delay significant)

**Output**: Proposal created with type "reschedule_delivery" or "update_eta", or log entry for minor delays

---

### Rule 4: Handle Delivery Failure

**Trigger**: DeliveryCompleted event with failed status

**Condition**: Delivery marked as failed

**Logic**:
```
shipment = get_shipment(event.payload.shipmentId)
failure_reason = event.payload.failureReason

// Categorize failure reason
IF failure_reason CONTAINS "customer unavailable" OR "address not found" THEN
  failure_category = "customer_issue"
  recommended_action = "reschedule"
ELSE IF failure_reason CONTAINS "damaged" OR "wrong items" THEN
  failure_category = "product_issue"
  recommended_action = "return_to_warehouse"
ELSE IF failure_reason CONTAINS "refused" OR "cancelled" THEN
  failure_category = "cancellation"
  recommended_action = "return_to_warehouse"
ELSE
  failure_category = "other"
  recommended_action = "manual_review"
END IF

// Generate appropriate proposal
IF recommended_action = "reschedule" THEN
  proposal_type = "reschedule_failed_delivery"
  proposal_action = {
    api_endpoint: "POST /api/shipments",
    parameters: {
      // Create new shipment with same details
      msmeId: shipment.msmeId,
      warehouseId: shipment.warehouseId,
      buyerMsmeId: shipment.buyerMsmeId,
      deliveryAddress: shipment.deliveryAddress,
      items: shipment.items,
      notes: "Rescheduled after failed delivery: " + failure_reason
    },
    reason: "Customer unavailable, reschedule delivery"
  }
ELSE IF recommended_action = "return_to_warehouse" THEN
  proposal_type = "return_shipment"
  proposal_action = {
    api_endpoint: "POST /api/warehouses/{id}/stock-in",
    parameters: {
      warehouseId: shipment.warehouseId,
      items: shipment.items,
      notes: "Returned from failed delivery: " + failure_reason
    },
    reason: "Return items to warehouse after failed delivery"
  }
ELSE
  proposal_type = "manual_review_required"
  proposal_action = {
    reason: "Delivery failed with unclear reason: " + failure_reason,
    requires_investigation: true
  }
END IF
```

**Action**: Generate proposal for handling failed delivery

**Output**: Proposal created with type "reschedule_failed_delivery", "return_shipment", or "manual_review_required"

---

### Rule 5: Escalate Unresolved Exceptions

**Trigger**: Periodic check (every 30 minutes)

**Condition**: Exception has pending proposal that is approaching timeout

**Logic**:
```
FOR EACH pending_proposal IN get_pending_proposals() DO
  time_since_creation = current_time - pending_proposal.createdAt
  timeout_threshold = pending_proposal.expiresAt - pending_proposal.createdAt
  
  IF time_since_creation > (timeout_threshold * 0.75) THEN
    // 75% of timeout reached - escalate
    escalation_level = "warning"
    escalation_message = "Proposal " + pending_proposal.proposalId + " pending for " + time_since_creation + " minutes"
    
    // Notify Admin
    send_escalation_alert(
      proposal_id: pending_proposal.proposalId,
      level: escalation_level,
      message: escalation_message
    )
  END IF
  
  IF time_since_creation >= timeout_threshold THEN
    // Timeout reached - auto-reject and escalate to Super_Admin
    escalation_level = "critical"
    escalation_message = "Proposal " + pending_proposal.proposalId + " timed out after " + timeout_threshold + " minutes"
    
    // Auto-reject proposal
    reject_proposal(pending_proposal.proposalId, reason: "Timeout")
    
    // Escalate to Super_Admin
    send_escalation_alert(
      proposal_id: pending_proposal.proposalId,
      level: escalation_level,
      message: escalation_message,
      escalate_to: "Super_Admin"
    )
  END IF
END FOR
```

**Action**: Send escalation alerts and auto-reject timed-out proposals

**Output**: Escalation alerts sent, timed-out proposals rejected

---

### Rule 6: Track Exception Resolution Status

**Trigger**: Proposal approved or rejected

**Condition**: Proposal is related to an exception

**Logic**:
```
proposal = get_proposal(proposal_id)
exception = get_exception(proposal.triggerEvent.payload.exceptionId)

IF proposal.status = "approved" THEN
  // Execute proposed action via API
  execute_api_call(
    endpoint: proposal.proposedAction.apiEndpoint,
    parameters: proposal.proposedAction.parameters
  )
  
  // Update exception status
  exception.status = "resolved"
  exception.resolution = proposal.proposalType
  exception.resolvedAt = current_time
  exception.resolvedBy = proposal.approvedBy
  
ELSE IF proposal.status = "rejected" THEN
  // Mark exception as unresolved
  exception.status = "unresolved"
  exception.rejectionReason = proposal.rejectionReason
  
  // Generate new proposal with alternative action
  generate_alternative_proposal(exception)
  
ELSE IF proposal.status = "expired" THEN
  // Mark exception as escalated
  exception.status = "escalated"
  exception.escalatedTo = "Super_Admin"
END IF

// Log resolution status
log_exception_resolution(exception)
```

**Action**: Execute approved actions, track resolution status, generate alternatives for rejected proposals

**Output**: Exception status updated, API calls executed for approved proposals

---

## Actions and Outputs

### High-Risk Actions (Require Approval)

All exception resolution actions are considered high-risk and require Admin approval:

1. **Reassign Driver**: Assign different driver to shipment
2. **Reschedule Delivery**: Change estimated delivery date
3. **Update ETA**: Modify estimated delivery time
4. **Cancel Shipment**: Cancel active shipment
5. **Return to Warehouse**: Record stock back into warehouse
6. **Create Replacement Shipment**: Create new shipment for failed delivery

### Proposal Generation

For each high-risk action, the agent generates a proposal with:
- **Proposal Type**: Type of action (reassign_driver, reschedule_delivery, etc.)
- **Trigger Event**: The exception event that triggered this proposal
- **Proposed Action**: API endpoint and parameters
- **Reason**: Human-readable explanation
- **Approval Role**: Admin (all exception resolutions require Admin)
- **Timeout**: Based on severity (30 min for critical, 1 hour for urgent, 2 hours for standard)

## APIs Invoked

### Read-Only API Calls (No Approval Required)

1. **GET /api/shipments/{id}**: Retrieve shipment details
2. **GET /api/drivers/{id}**: Retrieve driver information
3. **GET /api/drivers/available**: Find available replacement drivers
4. **GET /api/vehicles/{id}**: Retrieve vehicle information
5. **GET /api/warehouses/{id}**: Retrieve warehouse information

### Mutation API Calls (After Approval Only)

These APIs are only called after Admin approves the proposal:

1. **POST /api/shipments/{id}/assign-driver**: Reassign driver to shipment
2. **PUT /api/shipments/{id}**: Update shipment details (ETA, status)
3. **POST /api/shipments**: Create new shipment (for rescheduling)
4. **POST /api/warehouses/{id}/stock-in**: Return items to warehouse
5. **POST /api/shipments/{id}/cancel**: Cancel shipment (future API)

## Human Approval Requirements

**All Actions Require Admin Approval**

- **Approval Role**: Admin
- **Approval Method**: Admin reviews proposal in dashboard and approves/rejects
- **Timeout Policy**:
  - Critical exceptions: 30 minutes
  - Urgent exceptions: 1 hour
  - Standard exceptions: 2 hours
- **Escalation**: If timeout reached, escalate to Super_Admin
- **Auto-Reject**: After escalation timeout (4 hours), auto-reject proposal

### Approval Workflow

```
1. Exception occurs → ExceptionDetected event
2. Agent analyzes exception → Determines severity
3. Agent generates proposal → Stores in database
4. Admin notified → Receives alert in dashboard
5. Admin reviews → Sees exception details and proposed action
6. Admin decides → Approves or rejects
7. If approved → Agent executes API call
8. If rejected → Agent generates alternative proposal
9. If timeout → Auto-reject and escalate
```

## Failure Handling

### Event Processing Failures

**Missing Event Data**:
- If exception event is missing required fields, log error and skip processing
- Alert Admin of malformed exception event
- Do not generate proposal with incomplete data

**Invalid Exception Type**:
- If exception type is not recognized, categorize as "other"
- Generate manual review proposal
- Log warning for investigation

### API Call Failures

**Read API Failures**:
- If GET API call fails, retry up to 3 times
- If all retries fail, generate manual review proposal
- Log error with exception details

**Mutation API Failures** (After Approval):
- If approved action fails, log error with full details
- Alert Admin of failed execution
- Do not retry automatically (requires manual investigation)
- Create new proposal for alternative action

### Proposal Generation Failures

**No Available Drivers**:
- If no replacement drivers available, propose cancellation instead
- Include reason in proposal: "No available drivers for reassignment"

**Invalid Proposal Data**:
- If proposal cannot be constructed (missing parameters), log error
- Generate manual review proposal as fallback
- Alert Admin of proposal generation failure

### Escalation

**Critical Exceptions**:
- Immediate Admin notification
- 30-minute timeout
- If no response, escalate to Super_Admin

**Unresolved Exceptions**:
- If proposal rejected and no alternative found, escalate to Super_Admin
- If multiple proposals rejected for same exception, escalate to Super_Admin

**System Failures**:
- If agent cannot process exceptions, alert monitoring system
- Fallback to manual exception handling by Admin

## Exception Resolution Metrics

The Exception Resolution Agent tracks the following metrics:

### Per-Exception Metrics

- **Exception ID**: Unique identifier
- **Exception Type**: delay, accident, breakdown, weather, etc.
- **Severity**: low, medium, high, critical
- **Status**: pending, resolved, unresolved, escalated
- **Proposal Generated**: Yes/No
- **Proposal Type**: Type of resolution proposed
- **Time to Resolution**: Minutes from exception to resolution
- **Resolution Method**: approved, rejected, expired, escalated

### Aggregate Metrics

- **Total Exceptions**: Count of all exceptions
- **Resolution Rate**: Percentage of exceptions resolved
- **Average Resolution Time**: Average time to resolve exceptions
- **Approval Rate**: Percentage of proposals approved vs rejected
- **Escalation Rate**: Percentage of exceptions escalated
- **Exception Types Distribution**: Breakdown by exception type

## Example Event Processing Flows

### Flow 1: Vehicle Breakdown - Driver Reassignment

```
1. ExceptionDetected event received
   - exceptionType: "breakdown"
   - severity: "critical"
   - description: "Engine failure, vehicle cannot continue"
   - shipmentId: "aa0e8400-..."

2. Agent analyzes severity
   - calculated_severity: "critical"
   - response_urgency: "immediate"

3. Agent finds available drivers
   - Query: GET /api/drivers/available?city=Bangalore
   - Result: 2 available drivers found

4. Agent generates proposal
   - proposalType: "reassign_driver"
   - proposedAction: POST /api/shipments/{id}/assign-driver
   - parameters: {driverId: "new-driver-id", vehicleId: "new-vehicle-id"}
   - timeout: 30 minutes

5. Admin receives notification
   - Reviews proposal in dashboard
   - Sees exception details and proposed driver

6. Admin approves proposal
   - Approval logged with Admin identity

7. Agent executes API call
   - POST /api/shipments/aa0e8400-.../assign-driver
   - New driver assigned successfully

8. Agent updates exception status
   - status: "resolved"
   - resolution: "reassign_driver"
   - resolvedAt: current_time
```

### Flow 2: Weather Delay - Reschedule Delivery

```
1. ExceptionDetected event received
   - exceptionType: "weather"
   - severity: "medium"
   - description: "Heavy rain, roads flooded"
   - estimatedDelay: 240 minutes

2. Agent analyzes severity
   - calculated_severity: "high" (delay > 120 min)
   - response_urgency: "urgent"

3. Agent proposes rescheduling
   - proposalType: "reschedule_delivery"
   - proposedAction: PUT /api/shipments/{id}
   - parameters: {estimatedDeliveryDate: tomorrow, status: "rescheduled"}
   - timeout: 1 hour

4. Admin receives notification
   - Reviews weather conditions
   - Agrees rescheduling is appropriate

5. Admin approves proposal
   - Approval logged

6. Agent executes API call
   - PUT /api/shipments/aa0e8400-...
   - Delivery rescheduled to next day

7. Agent updates exception status
   - status: "resolved"
   - resolution: "reschedule_delivery"
```

### Flow 3: Proposal Timeout - Escalation

```
1. Proposal created 90 minutes ago
   - proposalType: "reassign_driver"
   - timeout: 2 hours
   - status: "pending"

2. Periodic check runs (every 30 minutes)
   - time_since_creation: 90 minutes
   - timeout_threshold: 120 minutes
   - 75% threshold reached

3. Agent sends escalation alert
   - level: "warning"
   - message: "Proposal pending for 90 minutes"
   - notify: Admin

4. Another 30 minutes pass (total 120 minutes)
   - Timeout reached

5. Agent auto-rejects proposal
   - status: "expired"
   - reason: "Timeout after 120 minutes"

6. Agent escalates to Super_Admin
   - level: "critical"
   - message: "Proposal timed out, exception unresolved"
   - escalate_to: "Super_Admin"

7. Super_Admin reviews manually
   - Decides on alternative action
```

## Configuration

The Exception Resolution Agent is configured with the following parameters:

```yaml
exception-resolution-agent:
  enabled: true
  
  # Severity Thresholds
  critical-exception-types: ["accident", "breakdown"]
  high-delay-threshold-minutes: 120
  
  # Proposal Timeouts
  critical-timeout-minutes: 30
  urgent-timeout-minutes: 60
  standard-timeout-minutes: 120
  escalation-timeout-hours: 4
  
  # Escalation
  auto-escalate-critical: true
  escalation-warning-threshold: 0.75  # 75% of timeout
  
  # Driver Reassignment
  search-radius-km: 50
  prefer-experienced-drivers: true
  
  # Rescheduling
  major-delay-threshold-minutes: 180
  moderate-delay-threshold-minutes: 60
  
  # Performance
  check-interval-minutes: 30
  max-retry-attempts: 3
```

## Phase-1 Scope

**Included**:
- Basic exception severity analysis
- Rule-based resolution proposals
- Driver reassignment proposals
- Delivery rescheduling proposals
- Failed delivery handling
- Proposal timeout and escalation
- Manual approval workflow

**Excluded** (Future Enhancements):
- ML-based exception prediction
- Automated low-risk resolution (all require approval in Phase-1)
- Dynamic pricing for expedited delivery
- Customer communication automation
- Real-time driver availability optimization
- Historical pattern analysis for exception prevention
- Automated alternative route suggestions
- Integration with external services (weather, traffic)
