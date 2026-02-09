# Shipments API

## Overview

The Shipments API manages the complete lifecycle of shipments from creation through delivery. It handles shipment creation, driver assignment, route assignment, location tracking, exception detection, and delivery completion.

Shipments represent the physical movement of goods from seller warehouses to buyer locations. Each shipment is associated with a driver, vehicle, and route.

## Endpoints

### Endpoint: Create Shipment

**Path**: `POST /api/shipments`

**Allowed Roles**: Admin, MSME_Seller

**Description**: Creates a new shipment for goods movement from a warehouse to a delivery location.

**Request Schema**:
```json
{
  "msmeId": "string (UUID, required - seller MSME)",
  "warehouseId": "string (UUID, required - origin warehouse)",
  "buyerMsmeId": "string (UUID, required - buyer MSME)",
  "deliveryAddress": {
    "street": "string (required)",
    "city": "string (required)",
    "state": "string (required)",
    "pincode": "string (required, 6 digits)",
    "latitude": "number (optional)",
    "longitude": "number (optional)"
  },
  "items": [
    {
      "productName": "string (required)",
      "quantity": "number (required, positive)",
      "unit": "string (required, e.g., kg, pieces, liters)"
    }
  ],
  "priority": "string (optional, default: normal, values: low | normal | high | urgent)",
  "notes": "string (optional, max 500 characters)"
}
```

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "shipmentId": "string (UUID)",
    "msmeId": "string (UUID)",
    "warehouseId": "string (UUID)",
    "buyerMsmeId": "string (UUID)",
    "deliveryAddress": { /* address object */ },
    "items": [ /* items array */ ],
    "status": "string (created)",
    "priority": "string",
    "createdAt": "string (ISO 8601 datetime)",
    "estimatedDeliveryDate": "string (ISO 8601 datetime, optional)"
  },
  "events": ["ShipmentCreated"],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**:
- **ShipmentCreated**: Emitted when a new shipment is successfully created

**Error Scenarios**:
- **400 Bad Request**: Invalid request data (missing fields, invalid formats)
- **401 Unauthorized**: Missing or invalid authentication token
- **403 Forbidden**: User role not allowed or attempting to create shipment for another MSME
- **404 Not Found**: Referenced warehouse or MSME not found
- **500 Internal Server Error**: Server error during shipment creation

**Example Request**:
```json
{
  "msmeId": "660e8400-e29b-41d4-a716-446655440001",
  "warehouseId": "880e8400-e29b-41d4-a716-446655440005",
  "buyerMsmeId": "990e8400-e29b-41d4-a716-446655440006",
  "deliveryAddress": {
    "street": "123 MG Road",
    "city": "Bangalore",
    "state": "Karnataka",
    "pincode": "560001",
    "latitude": 12.9716,
    "longitude": 77.5946
  },
  "items": [
    {
      "productName": "Rice Bags",
      "quantity": 50,
      "unit": "kg"
    }
  ],
  "priority": "normal",
  "notes": "Handle with care"
}
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "shipmentId": "aa0e8400-e29b-41d4-a716-446655440010",
    "msmeId": "660e8400-e29b-41d4-a716-446655440001",
    "warehouseId": "880e8400-e29b-41d4-a716-446655440005",
    "buyerMsmeId": "990e8400-e29b-41d4-a716-446655440006",
    "deliveryAddress": {
      "street": "123 MG Road",
      "city": "Bangalore",
      "state": "Karnataka",
      "pincode": "560001",
      "latitude": 12.9716,
      "longitude": 77.5946
    },
    "items": [
      {
        "productName": "Rice Bags",
        "quantity": 50,
        "unit": "kg"
      }
    ],
    "status": "created",
    "priority": "normal",
    "createdAt": "2024-01-15T10:30:00Z",
    "estimatedDeliveryDate": "2024-01-17T18:00:00Z"
  },
  "events": ["ShipmentCreated"],
  "timestamp": "2024-01-15T10:30:00Z"
}
```

---

### Endpoint: Assign Driver to Shipment

**Path**: `POST /api/shipments/{shipmentId}/assign-driver`

**Allowed Roles**: Admin

**Description**: Assigns a driver and vehicle to a shipment for delivery execution.

**Request Schema**:
```json
{
  "driverId": "string (UUID, required)",
  "vehicleId": "string (UUID, required)",
  "estimatedDeliveryDate": "string (ISO 8601 datetime, optional)"
}
```

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "shipmentId": "string (UUID)",
    "driverId": "string (UUID)",
    "vehicleId": "string (UUID)",
    "status": "string (assigned)",
    "assignedAt": "string (ISO 8601 datetime)",
    "estimatedDeliveryDate": "string (ISO 8601 datetime)"
  },
  "events": ["DriverAssigned"],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**:
- **DriverAssigned**: Emitted when a driver is successfully assigned to a shipment

**Error Scenarios**:
- **400 Bad Request**: Invalid driver or vehicle ID
- **401 Unauthorized**: Missing or invalid authentication token
- **403 Forbidden**: User role not allowed (only Admin can assign drivers)
- **404 Not Found**: Shipment, driver, or vehicle not found
- **409 Conflict**: Driver already assigned to another active shipment, or shipment already has a driver
- **500 Internal Server Error**: Server error during assignment

**Example Request**:
```json
{
  "driverId": "770e8400-e29b-41d4-a716-446655440003",
  "vehicleId": "bb0e8400-e29b-41d4-a716-446655440008",
  "estimatedDeliveryDate": "2024-01-17T18:00:00Z"
}
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "shipmentId": "aa0e8400-e29b-41d4-a716-446655440010",
    "driverId": "770e8400-e29b-41d4-a716-446655440003",
    "vehicleId": "bb0e8400-e29b-41d4-a716-446655440008",
    "status": "assigned",
    "assignedAt": "2024-01-15T11:00:00Z",
    "estimatedDeliveryDate": "2024-01-17T18:00:00Z"
  },
  "events": ["DriverAssigned"],
  "timestamp": "2024-01-15T11:00:00Z"
}
```

---

### Endpoint: Assign Route to Shipment

**Path**: `POST /api/shipments/{shipmentId}/assign-route`

**Allowed Roles**: Admin

**Description**: Assigns a predefined route to a shipment for navigation guidance.

**Request Schema**:
```json
{
  "routeWaypoints": [
    {
      "latitude": "number (required)",
      "longitude": "number (required)",
      "sequenceNumber": "number (required, positive integer)",
      "description": "string (optional)"
    }
  ],
  "estimatedDistance": "number (optional, in kilometers)",
  "estimatedDuration": "number (optional, in minutes)"
}
```

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "shipmentId": "string (UUID)",
    "routeWaypoints": [ /* waypoints array */ ],
    "estimatedDistance": "number",
    "estimatedDuration": "number",
    "status": "string (route_assigned)"
  },
  "events": ["RouteAssigned"],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**:
- **RouteAssigned**: Emitted when a route is successfully assigned to a shipment

**Error Scenarios**:
- **400 Bad Request**: Invalid waypoints or missing required fields
- **401 Unauthorized**: Missing or invalid authentication token
- **403 Forbidden**: User role not allowed (only Admin can assign routes)
- **404 Not Found**: Shipment not found
- **409 Conflict**: Shipment must have assigned driver before route assignment
- **500 Internal Server Error**: Server error during route assignment

**Example Request**:
```json
{
  "routeWaypoints": [
    {
      "latitude": 12.9716,
      "longitude": 77.5946,
      "sequenceNumber": 1,
      "description": "Warehouse pickup"
    },
    {
      "latitude": 12.9800,
      "longitude": 77.6000,
      "sequenceNumber": 2,
      "description": "Delivery location"
    }
  ],
  "estimatedDistance": 15.5,
  "estimatedDuration": 45
}
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "shipmentId": "aa0e8400-e29b-41d4-a716-446655440010",
    "routeWaypoints": [
      {
        "latitude": 12.9716,
        "longitude": 77.5946,
        "sequenceNumber": 1,
        "description": "Warehouse pickup"
      },
      {
        "latitude": 12.9800,
        "longitude": 77.6000,
        "sequenceNumber": 2,
        "description": "Delivery location"
      }
    ],
    "estimatedDistance": 15.5,
    "estimatedDuration": 45,
    "status": "route_assigned"
  },
  "events": ["RouteAssigned"],
  "timestamp": "2024-01-15T11:15:00Z"
}
```

---

### Endpoint: Update Truck Location

**Path**: `POST /api/shipments/{shipmentId}/update-location`

**Allowed Roles**: Driver

**Description**: Updates the current GPS location of the truck during delivery. Used for real-time tracking.

**Request Schema**:
```json
{
  "latitude": "number (required)",
  "longitude": "number (required)",
  "timestamp": "string (ISO 8601 datetime, required)",
  "speed": "number (optional, in km/h)",
  "heading": "number (optional, in degrees 0-360)"
}
```

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "shipmentId": "string (UUID)",
    "currentLocation": {
      "latitude": "number",
      "longitude": "number",
      "timestamp": "string (ISO 8601 datetime)",
      "speed": "number",
      "heading": "number"
    },
    "distanceRemaining": "number (optional, in kilometers)",
    "estimatedTimeRemaining": "number (optional, in minutes)"
  },
  "events": ["TruckLocationUpdated"],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**:
- **TruckLocationUpdated**: Emitted when truck location is successfully updated

**Error Scenarios**:
- **400 Bad Request**: Invalid coordinates or timestamp
- **401 Unauthorized**: Missing or invalid authentication token
- **403 Forbidden**: Driver can only update location for their assigned shipments
- **404 Not Found**: Shipment not found
- **409 Conflict**: Shipment not in active delivery status
- **500 Internal Server Error**: Server error during location update

**Example Request**:
```json
{
  "latitude": 12.9750,
  "longitude": 77.5970,
  "timestamp": "2024-01-16T14:30:00Z",
  "speed": 45,
  "heading": 90
}
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "shipmentId": "aa0e8400-e29b-41d4-a716-446655440010",
    "currentLocation": {
      "latitude": 12.9750,
      "longitude": 77.5970,
      "timestamp": "2024-01-16T14:30:00Z",
      "speed": 45,
      "heading": 90
    },
    "distanceRemaining": 5.2,
    "estimatedTimeRemaining": 15
  },
  "events": ["TruckLocationUpdated"],
  "timestamp": "2024-01-16T14:30:00Z"
}
```

---

### Endpoint: Report Exception

**Path**: `POST /api/shipments/{shipmentId}/report-exception`

**Allowed Roles**: Driver, Admin

**Description**: Reports an exception or issue during shipment delivery (e.g., delay, accident, vehicle breakdown).

**Request Schema**:
```json
{
  "exceptionType": "string (required, values: delay | accident | breakdown | weather | road_closure | other)",
  "description": "string (required, max 1000 characters)",
  "severity": "string (optional, default: medium, values: low | medium | high | critical)",
  "location": {
    "latitude": "number (optional)",
    "longitude": "number (optional)"
  },
  "estimatedDelay": "number (optional, in minutes)"
}
```

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "exceptionId": "string (UUID)",
    "shipmentId": "string (UUID)",
    "exceptionType": "string",
    "description": "string",
    "severity": "string",
    "reportedBy": "string (userId)",
    "reportedAt": "string (ISO 8601 datetime)",
    "status": "string (reported)"
  },
  "events": ["ExceptionDetected"],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**:
- **ExceptionDetected**: Emitted when an exception is reported

**Error Scenarios**:
- **400 Bad Request**: Invalid exception type or missing description
- **401 Unauthorized**: Missing or invalid authentication token
- **403 Forbidden**: Driver can only report exceptions for their assigned shipments
- **404 Not Found**: Shipment not found
- **500 Internal Server Error**: Server error during exception reporting

**Example Request**:
```json
{
  "exceptionType": "delay",
  "description": "Heavy traffic on highway due to accident",
  "severity": "medium",
  "location": {
    "latitude": 12.9750,
    "longitude": 77.5970
  },
  "estimatedDelay": 60
}
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "exceptionId": "cc0e8400-e29b-41d4-a716-446655440020",
    "shipmentId": "aa0e8400-e29b-41d4-a716-446655440010",
    "exceptionType": "delay",
    "description": "Heavy traffic on highway due to accident",
    "severity": "medium",
    "reportedBy": "770e8400-e29b-41d4-a716-446655440003",
    "reportedAt": "2024-01-16T15:00:00Z",
    "status": "reported"
  },
  "events": ["ExceptionDetected"],
  "timestamp": "2024-01-16T15:00:00Z"
}
```

---

### Endpoint: Complete Delivery

**Path**: `POST /api/shipments/{shipmentId}/complete`

**Allowed Roles**: Driver

**Description**: Marks a shipment as delivered with proof of delivery (signature, photo, notes).

**Request Schema**:
```json
{
  "deliveredAt": "string (ISO 8601 datetime, required)",
  "proofOfDelivery": {
    "recipientName": "string (required)",
    "recipientSignature": "string (optional, base64 encoded image)",
    "deliveryPhoto": "string (optional, base64 encoded image)",
    "notes": "string (optional, max 500 characters)"
  },
  "actualLocation": {
    "latitude": "number (required)",
    "longitude": "number (required)"
  }
}
```

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "shipmentId": "string (UUID)",
    "status": "string (delivered)",
    "deliveredAt": "string (ISO 8601 datetime)",
    "proofOfDelivery": { /* proof object */ },
    "actualLocation": { /* location object */ }
  },
  "events": ["DeliveryCompleted"],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**:
- **DeliveryCompleted**: Emitted when delivery is successfully completed

**Error Scenarios**:
- **400 Bad Request**: Missing required fields or invalid data
- **401 Unauthorized**: Missing or invalid authentication token
- **403 Forbidden**: Driver can only complete their assigned shipments
- **404 Not Found**: Shipment not found
- **409 Conflict**: Shipment not in active delivery status or already completed
- **500 Internal Server Error**: Server error during delivery completion

**Example Request**:
```json
{
  "deliveredAt": "2024-01-17T16:30:00Z",
  "proofOfDelivery": {
    "recipientName": "Priya Sharma",
    "recipientSignature": "data:image/png;base64,iVBORw0KGgoAAAANS...",
    "deliveryPhoto": "data:image/jpeg;base64,/9j/4AAQSkZJRgABA...",
    "notes": "Delivered to reception desk"
  },
  "actualLocation": {
    "latitude": 12.9800,
    "longitude": 77.6000
  }
}
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "shipmentId": "aa0e8400-e29b-41d4-a716-446655440010",
    "status": "delivered",
    "deliveredAt": "2024-01-17T16:30:00Z",
    "proofOfDelivery": {
      "recipientName": "Priya Sharma",
      "recipientSignature": "data:image/png;base64,iVBORw0KGgoAAAANS...",
      "deliveryPhoto": "data:image/jpeg;base64,/9j/4AAQSkZJRgABA...",
      "notes": "Delivered to reception desk"
    },
    "actualLocation": {
      "latitude": 12.9800,
      "longitude": 77.6000
    }
  },
  "events": ["DeliveryCompleted"],
  "timestamp": "2024-01-17T16:30:00Z"
}
```

---

### Endpoint: Get Shipment Details

**Path**: `GET /api/shipments/{shipmentId}`

**Allowed Roles**: Admin, MSME_Seller (own shipments), MSME_Buyer (own shipments), Driver (assigned shipments)

**Description**: Retrieves detailed information about a specific shipment.

**Request Schema**: No body required (shipmentId in URL path)

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "shipmentId": "string (UUID)",
    "msmeId": "string (UUID)",
    "warehouseId": "string (UUID)",
    "buyerMsmeId": "string (UUID)",
    "driverId": "string (UUID, optional)",
    "vehicleId": "string (UUID, optional)",
    "deliveryAddress": { /* address object */ },
    "items": [ /* items array */ ],
    "status": "string",
    "priority": "string",
    "currentLocation": { /* location object, optional */ },
    "routeWaypoints": [ /* waypoints array, optional */ ],
    "exceptions": [ /* exceptions array, optional */ ],
    "createdAt": "string (ISO 8601 datetime)",
    "assignedAt": "string (ISO 8601 datetime, optional)",
    "deliveredAt": "string (ISO 8601 datetime, optional)",
    "estimatedDeliveryDate": "string (ISO 8601 datetime, optional)"
  },
  "events": [],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**: None (read operation)

**Error Scenarios**:
- **401 Unauthorized**: Missing or invalid authentication token
- **403 Forbidden**: User attempting to access shipment outside their scope
- **404 Not Found**: Shipment not found
- **500 Internal Server Error**: Server error

**Example Response**:
```json
{
  "success": true,
  "data": {
    "shipmentId": "aa0e8400-e29b-41d4-a716-446655440010",
    "msmeId": "660e8400-e29b-41d4-a716-446655440001",
    "warehouseId": "880e8400-e29b-41d4-a716-446655440005",
    "buyerMsmeId": "990e8400-e29b-41d4-a716-446655440006",
    "driverId": "770e8400-e29b-41d4-a716-446655440003",
    "vehicleId": "bb0e8400-e29b-41d4-a716-446655440008",
    "deliveryAddress": {
      "street": "123 MG Road",
      "city": "Bangalore",
      "state": "Karnataka",
      "pincode": "560001"
    },
    "items": [
      {
        "productName": "Rice Bags",
        "quantity": 50,
        "unit": "kg"
      }
    ],
    "status": "in_transit",
    "priority": "normal",
    "currentLocation": {
      "latitude": 12.9750,
      "longitude": 77.5970,
      "timestamp": "2024-01-16T14:30:00Z"
    },
    "createdAt": "2024-01-15T10:30:00Z",
    "assignedAt": "2024-01-15T11:00:00Z",
    "estimatedDeliveryDate": "2024-01-17T18:00:00Z"
  },
  "events": [],
  "timestamp": "2024-01-16T14:35:00Z"
}
```

---

### Endpoint: List Shipments

**Path**: `GET /api/shipments`

**Allowed Roles**: Admin, MSME_Seller (own shipments), MSME_Buyer (own shipments), Driver (assigned shipments)

**Description**: Retrieves a paginated list of shipments with optional filtering.

**Query Parameters**:
- `page`: number (optional, default: 1)
- `limit`: number (optional, default: 20, max: 100)
- `status`: string (optional, filter by status)
- `msmeId`: string (optional, filter by seller MSME)
- `buyerMsmeId`: string (optional, filter by buyer MSME)
- `driverId`: string (optional, filter by assigned driver)
- `priority`: string (optional, filter by priority)

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "shipments": [ /* array of shipment objects */ ],
    "pagination": {
      "page": "number",
      "limit": "number",
      "total": "number",
      "totalPages": "number"
    }
  },
  "events": [],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**: None (read operation)

**Error Scenarios**:
- **400 Bad Request**: Invalid query parameters
- **401 Unauthorized**: Missing or invalid authentication token
- **500 Internal Server Error**: Server error

---

## Shipment Status Lifecycle

Shipments progress through the following statuses:

1. **created**: Shipment created, awaiting driver assignment
2. **assigned**: Driver and vehicle assigned
3. **route_assigned**: Route assigned to driver
4. **in_transit**: Driver has started delivery
5. **delivered**: Delivery completed successfully
6. **cancelled**: Shipment cancelled before delivery
7. **failed**: Delivery failed (requires exception resolution)

## Business Rules

### Shipment Creation Rules

1. **Warehouse Validation**: Warehouse must belong to the seller MSME
2. **MSME Validation**: Both seller and buyer MSMEs must exist and be active
3. **Items Validation**: At least one item required, quantities must be positive
4. **Address Validation**: Delivery address must have all required fields

### Driver Assignment Rules

1. **Driver Availability**: Driver must not be assigned to another active shipment
2. **Vehicle Availability**: Vehicle must not be assigned to another active shipment
3. **Driver-Vehicle Match**: Vehicle must be registered to the assigned driver
4. **Status Check**: Shipment must be in 'created' status

### Route Assignment Rules

1. **Driver Required**: Shipment must have assigned driver before route assignment
2. **Waypoint Validation**: At least 2 waypoints required (origin and destination)
3. **Sequence Validation**: Waypoint sequence numbers must be consecutive starting from 1

### Location Update Rules

1. **Active Shipment**: Shipment must be in 'in_transit' status
2. **Assigned Driver**: Only assigned driver can update location
3. **Timestamp Validation**: Location timestamp must not be in the future
4. **Frequency Limit**: Location updates limited to once per minute

### Exception Reporting Rules

1. **Active Shipment**: Can only report exceptions for active shipments
2. **Severity Escalation**: Critical exceptions trigger immediate admin notification
3. **Duplicate Prevention**: Cannot report same exception type within 5 minutes

### Delivery Completion Rules

1. **Active Shipment**: Shipment must be in 'in_transit' status
2. **Assigned Driver**: Only assigned driver can complete delivery
3. **Proof Required**: Recipient name is mandatory
4. **Location Validation**: Actual location must be within 1km of delivery address

## Event Mappings

| Endpoint | Events Emitted |
|----------|----------------|
| POST /api/shipments | ShipmentCreated |
| POST /api/shipments/{id}/assign-driver | DriverAssigned |
| POST /api/shipments/{id}/assign-route | RouteAssigned |
| POST /api/shipments/{id}/update-location | TruckLocationUpdated |
| POST /api/shipments/{id}/report-exception | ExceptionDetected |
| POST /api/shipments/{id}/complete | DeliveryCompleted |

## Phase-1 Scope

**Included**:
- Basic shipment CRUD operations
- Driver and route assignment
- Real-time location tracking
- Exception reporting
- Delivery completion with proof

**Excluded** (Future Enhancements):
- Automated route optimization
- Predictive ETA calculations using ML
- Dynamic driver reassignment
- Multi-stop route planning
- Real-time traffic integration
- Automated exception resolution
