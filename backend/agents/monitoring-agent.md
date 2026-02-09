# Monitoring Agent

## Purpose

The Monitoring Agent tracks shipment progress in real-time, calculates delivery ETAs, detects delays, and provides visibility into the delivery lifecycle. It is a read-only agent that observes shipment events and maintains calculated metrics without mutating system state.

## Events Consumed

The Monitoring Agent subscribes to the following events:

1. **ShipmentCreated**: Triggered when a new shipment is created
2. **DriverAssigned**: Triggered when a driver is assigned to a shipment
3. **RouteAssigned**: Triggered when a route is assigned to a shipment
4. **TruckLocationUpdated**: Triggered when driver updates truck GPS location
5. **DeliveryCompleted**: Triggered when delivery is marked as complete

## Decision Rules

### Rule 1: Calculate Initial ETA

**Trigger**: ShipmentCreated event received

**Condition**: Shipment has delivery address with coordinates

**Logic**:
```
IF shipment has pickup location AND delivery location THEN
  estimated_distance = straight_line_distance(pickup, delivery) * 1.3  // Road factor
  estimated_duration = estimated_distance / average_speed  // 40 km/h average
  estimated_delivery_time = current_time + estimated_duration + loading_time  // 30 min loading
END IF
```

**Action**: Store calculated ETA in monitoring metrics (read-only, no API call)

**Output**: None (internal calculation only)

---

### Rule 2: Update ETA on Route Assignment

**Trigger**: RouteAssigned event received

**Condition**: Route has waypoints with distance and duration estimates

**Logic**:
```
IF route has estimated_distance AND estimated_duration THEN
  estimated_delivery_time = current_time + estimated_duration + buffer_time  // 15 min buffer
ELSE
  // Fallback to waypoint-based calculation
  total_distance = sum_of_waypoint_distances(route.waypoints)
  estimated_duration = total_distance / average_speed
  estimated_delivery_time = current_time + estimated_duration + buffer_time
END IF
```

**Action**: Update ETA in monitoring metrics

**Output**: None (internal update only)

---

### Rule 3: Detect Delay Based on Location Updates

**Trigger**: TruckLocationUpdated event received

**Condition**: Shipment is in transit and has ETA

**Logic**:
```
current_location = event.payload.location
delivery_location = shipment.deliveryAddress
remaining_distance = straight_line_distance(current_location, delivery_location) * 1.3

time_until_eta = estimated_delivery_time - current_time
required_speed = remaining_distance / (time_until_eta / 60)  // km/h

IF required_speed > 80 THEN  // Unrealistic speed required
  delay_status = "DELAYED"
  estimated_delay_minutes = (remaining_distance / 40) * 60 - time_until_eta
ELSE IF required_speed > 60 THEN
  delay_status = "AT_RISK"
  estimated_delay_minutes = 0
ELSE
  delay_status = "ON_TIME"
  estimated_delay_minutes = 0
END IF
```

**Action**: Update delay status in monitoring metrics

**Output**: If delay_status = "DELAYED" AND estimated_delay_minutes > 30, log alert for Admin dashboard

---

### Rule 4: Calculate Progress Percentage

**Trigger**: TruckLocationUpdated event received

**Condition**: Shipment has route with waypoints

**Logic**:
```
IF route has waypoints THEN
  pickup_location = route.waypoints[0]
  delivery_location = route.waypoints[last]
  current_location = event.payload.location
  
  total_distance = distance(pickup_location, delivery_location)
  distance_covered = distance(pickup_location, current_location)
  progress_percentage = (distance_covered / total_distance) * 100
  
  // Cap at 100%
  IF progress_percentage > 100 THEN
    progress_percentage = 100
  END IF
ELSE
  // Fallback: time-based progress
  elapsed_time = current_time - shipment.assignedAt
  total_estimated_time = estimated_delivery_time - shipment.assignedAt
  progress_percentage = (elapsed_time / total_estimated_time) * 100
END IF
```

**Action**: Update progress percentage in monitoring metrics

**Output**: None (internal update only)

---

### Rule 5: Detect Stale Location Updates

**Trigger**: Periodic check (every 15 minutes)

**Condition**: Shipment is in transit

**Logic**:
```
FOR EACH active_shipment IN in_transit_shipments DO
  last_location_update = active_shipment.lastLocationUpdate.timestamp
  time_since_update = current_time - last_location_update
  
  IF time_since_update > 60 minutes THEN
    alert_status = "CRITICAL - No location update for 60+ minutes"
    alert_admin = true
  ELSE IF time_since_update > 30 minutes THEN
    alert_status = "WARNING - No location update for 30+ minutes"
    alert_admin = false
  ELSE
    alert_status = "OK"
    alert_admin = false
  END IF
  
  IF alert_admin THEN
    log_alert(shipment_id, alert_status, "Contact driver immediately")
  END IF
END FOR
```

**Action**: Log alerts for stale location updates

**Output**: Alert logged to monitoring dashboard

---

### Rule 6: Verify Delivery Completion

**Trigger**: DeliveryCompleted event received

**Condition**: Shipment marked as delivered

**Logic**:
```
actual_delivery_time = event.payload.deliveredAt
estimated_delivery_time = shipment.estimatedDeliveryDate

time_difference = actual_delivery_time - estimated_delivery_time

IF time_difference > 0 THEN
  delivery_status = "LATE"
  delay_minutes = time_difference / 60000  // Convert ms to minutes
ELSE IF time_difference < -30 minutes THEN
  delivery_status = "EARLY"
  early_minutes = abs(time_difference) / 60000
ELSE
  delivery_status = "ON_TIME"
END IF

// Calculate delivery metrics
actual_location = event.payload.actualLocation
expected_location = shipment.deliveryAddress
location_accuracy = distance(actual_location, expected_location)

IF location_accuracy > 1000 meters THEN
  location_status = "INACCURATE - Delivered >1km from expected location"
ELSE
  location_status = "ACCURATE"
END IF
```

**Action**: Record delivery metrics (on-time performance, location accuracy)

**Output**: Metrics stored for reporting and analytics

---

## Actions and Outputs

### Low-Risk Actions (No Approval Required)

1. **Calculate and Update ETA**: Internal calculation, no API call
2. **Update Progress Percentage**: Internal calculation, no API call
3. **Log Delay Alerts**: Write to monitoring log/dashboard
4. **Record Delivery Metrics**: Write to analytics database (read-only for agents)

### No High-Risk Actions

The Monitoring Agent is purely observational and does not perform any state-mutating actions. It does not generate proposals or call mutation APIs.

## APIs Invoked

### Read-Only API Calls

The Monitoring Agent may call the following APIs for read-only data retrieval:

1. **GET /api/shipments/{id}**: Retrieve shipment details for ETA calculation
2. **GET /api/drivers/{id}**: Retrieve driver information (optional, for contact alerts)
3. **GET /api/vehicles/{id}**: Retrieve vehicle information (optional, for capacity checks)

**Note**: All API calls are read-only (GET requests). The agent never calls mutation APIs (POST, PUT, DELETE).

## Human Approval Requirements

**None**: The Monitoring Agent does not require human approval for any actions as it only performs read-only monitoring and alerting.

## Failure Handling

### Event Processing Failures

**Missing Event Data**:
- If event payload is missing required fields (e.g., location coordinates), log warning and skip processing
- Do not fail entire event processing
- Continue monitoring other shipments

**Calculation Errors**:
- If distance calculation fails (invalid coordinates), use fallback time-based estimation
- Log error for investigation
- Do not block event processing

**API Read Failures**:
- If GET API call fails, retry up to 3 times with exponential backoff
- If all retries fail, log error and skip that specific calculation
- Continue processing other events

### Escalation

**Critical Alerts**:
- If shipment has no location update for 60+ minutes, escalate to Admin dashboard
- If delivery is delayed by 2+ hours, escalate to Admin dashboard
- If driver is unreachable (no location updates), escalate to Admin for manual contact

**Non-Critical Alerts**:
- Delay warnings (30-60 minutes) logged to monitoring dashboard
- Early deliveries logged for metrics only
- Minor location inaccuracies (<1km) logged but not escalated

## Monitoring Metrics Tracked

The Monitoring Agent maintains the following metrics:

### Per-Shipment Metrics

- **Current Status**: created, assigned, in_transit, delivered, failed
- **Estimated Delivery Time**: Calculated ETA
- **Progress Percentage**: 0-100% based on distance or time
- **Delay Status**: on_time, at_risk, delayed
- **Estimated Delay Minutes**: If delayed, how many minutes late
- **Last Location Update**: Timestamp of most recent location update
- **Distance Remaining**: Kilometers remaining to delivery
- **Time Remaining**: Minutes remaining to ETA

### Aggregate Metrics

- **Total Active Shipments**: Count of shipments in transit
- **On-Time Percentage**: Percentage of deliveries completed on time
- **Average Delay**: Average delay in minutes for late deliveries
- **Location Update Frequency**: Average time between location updates
- **Delivery Accuracy**: Percentage of deliveries within 1km of expected location

## Example Event Processing Flows

### Flow 1: New Shipment Created

```
1. ShipmentCreated event received
   - shipmentId: "aa0e8400-..."
   - pickupLocation: {lat: 12.9716, lon: 77.5946}
   - deliveryLocation: {lat: 12.9800, lon: 77.6000}

2. Agent calculates initial ETA
   - distance = 1.5 km * 1.3 = 1.95 km
   - duration = 1.95 / 40 = 0.049 hours = 3 minutes
   - loading_time = 30 minutes
   - ETA = current_time + 33 minutes

3. Agent stores ETA in monitoring metrics
   - No API call required
   - Metrics updated internally

4. Agent logs shipment tracking started
```

### Flow 2: Location Update Indicates Delay

```
1. TruckLocationUpdated event received
   - shipmentId: "aa0e8400-..."
   - currentLocation: {lat: 12.9750, lon: 77.5970}
   - timestamp: "2024-01-16T14:30:00Z"

2. Agent calculates remaining distance
   - remaining = 0.8 km * 1.3 = 1.04 km
   - time_until_eta = 15 minutes
   - required_speed = 1.04 / (15/60) = 4.16 km/h

3. Agent detects unrealistic speed
   - required_speed (4.16) < 40 (average)
   - Status: ON_TIME (actually ahead of schedule)

4. Agent updates progress
   - progress = 50% (halfway there)
   - No alert needed

5. Agent logs metrics update
```

### Flow 3: Stale Location Detected

```
1. Periodic check runs (every 15 minutes)

2. Agent finds shipment with stale location
   - shipmentId: "bb0e8400-..."
   - last_update: 65 minutes ago
   - status: in_transit

3. Agent generates critical alert
   - alert_type: "CRITICAL"
   - message: "No location update for 65 minutes"
   - action: "Contact driver immediately"

4. Agent logs alert to Admin dashboard
   - Admin receives notification
   - Manual intervention required

5. Agent continues monitoring other shipments
```

## Configuration

The Monitoring Agent is configured with the following parameters:

```yaml
monitoring-agent:
  enabled: true
  
  # ETA Calculation
  average-speed-kmh: 40
  road-distance-factor: 1.3  # Multiply straight-line by this
  loading-time-minutes: 30
  buffer-time-minutes: 15
  
  # Delay Detection
  delay-threshold-minutes: 30
  critical-delay-minutes: 120
  at-risk-speed-threshold: 60  # km/h
  delayed-speed-threshold: 80  # km/h
  
  # Location Staleness
  warning-threshold-minutes: 30
  critical-threshold-minutes: 60
  check-interval-minutes: 15
  
  # Delivery Accuracy
  location-accuracy-threshold-meters: 1000
  
  # Performance
  batch-size: 100  # Process events in batches
  polling-interval-seconds: 60
```

## Phase-1 Scope

**Included**:
- Basic ETA calculation using straight-line distance
- Simple delay detection based on required speed
- Location staleness monitoring
- Progress percentage tracking
- Delivery completion verification
- Basic alerting to Admin dashboard

**Excluded** (Future Enhancements):
- ML-based ETA prediction using historical data
- Real-time traffic integration for accurate ETAs
- Predictive delay detection before they occur
- Automated driver notifications
- Dynamic route optimization suggestions
- Weather impact analysis
- Advanced anomaly detection
- Real-time dashboard with live maps
