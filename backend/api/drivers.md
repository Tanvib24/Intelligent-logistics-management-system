# Drivers API

## Overview

The Drivers API manages driver registration, profile management, assignment tracking, and status updates. Drivers are field users responsible for executing deliveries and providing real-time updates during shipment transit.

Each driver can be assigned to one active shipment at a time and uses a registered vehicle for deliveries.

## Endpoints

### Endpoint: Register Driver

**Path**: `POST /api/drivers`

**Allowed Roles**: Admin

**Description**: Registers a new driver in the system with profile and license information.

**Request Schema**:
```json
{
  "name": "string (required, max 200 characters)",
  "phone": "string (required, 10 digits, unique)",
  "email": "string (optional, valid email format, unique)",
  "licenseNumber": "string (required, unique)",
  "licenseType": "string (required, e.g., LMV, HMV, LMV-NT)",
  "licenseExpiry": "string (ISO 8601 datetime, required)",
  "address": {
    "street": "string (required)",
    "city": "string (required)",
    "state": "string (required)",
    "pincode": "string (required, 6 digits)"
  },
  "emergencyContact": {
    "name": "string (required)",
    "phone": "string (required, 10 digits)",
    "relationship": "string (optional)"
  },
  "vehicleId": "string (UUID, optional - can be assigned later)"
}
```

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "driverId": "string (UUID)",
    "name": "string",
    "phone": "string",
    "email": "string",
    "licenseNumber": "string",
    "licenseType": "string",
    "licenseExpiry": "string (ISO 8601 datetime)",
    "address": { /* address object */ },
    "emergencyContact": { /* contact object */ },
    "vehicleId": "string (UUID, optional)",
    "status": "string (available)",
    "createdAt": "string (ISO 8601 datetime)"
  },
  "events": [],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**: None (driver registration is a configuration operation)

**Error Scenarios**:
- **400 Bad Request**: Invalid request data (missing fields, invalid formats)
- **401 Unauthorized**: Missing or invalid authentication token
- **403 Forbidden**: Only Admin can register drivers
- **409 Conflict**: Phone, email, or license number already exists
- **500 Internal Server Error**: Server error during driver registration

**Example Request**:
```json
{
  "name": "Amit Singh",
  "phone": "9876543210",
  "email": "amit.singh@example.com",
  "licenseNumber": "KA0120240001234",
  "licenseType": "HMV",
  "licenseExpiry": "2026-12-31T00:00:00Z",
  "address": {
    "street": "12 Gandhi Nagar",
    "city": "Bangalore",
    "state": "Karnataka",
    "pincode": "560001"
  },
  "emergencyContact": {
    "name": "Priya Singh",
    "phone": "9876543211",
    "relationship": "Spouse"
  },
  "vehicleId": "bb0e8400-e29b-41d4-a716-446655440008"
}
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "driverId": "770e8400-e29b-41d4-a716-446655440003",
    "name": "Amit Singh",
    "phone": "9876543210",
    "email": "amit.singh@example.com",
    "licenseNumber": "KA0120240001234",
    "licenseType": "HMV",
    "licenseExpiry": "2026-12-31T00:00:00Z",
    "address": {
      "street": "12 Gandhi Nagar",
      "city": "Bangalore",
      "state": "Karnataka",
      "pincode": "560001"
    },
    "emergencyContact": {
      "name": "Priya Singh",
      "phone": "9876543211",
      "relationship": "Spouse"
    },
    "vehicleId": "bb0e8400-e29b-41d4-a716-446655440008",
    "status": "available",
    "createdAt": "2024-01-15T08:00:00Z"
  },
  "events": [],
  "timestamp": "2024-01-15T08:00:00Z"
}
```

---

### Endpoint: Update Driver Profile

**Path**: `PUT /api/drivers/{driverId}`

**Allowed Roles**: Admin, Driver (own profile only)

**Description**: Updates driver profile information (contact, address, license, etc.).

**Request Schema**:
```json
{
  "name": "string (optional)",
  "phone": "string (optional, 10 digits)",
  "email": "string (optional)",
  "licenseNumber": "string (optional)",
  "licenseType": "string (optional)",
  "licenseExpiry": "string (ISO 8601 datetime, optional)",
  "address": {
    "street": "string (optional)",
    "city": "string (optional)",
    "state": "string (optional)",
    "pincode": "string (optional)"
  },
  "emergencyContact": {
    "name": "string (optional)",
    "phone": "string (optional)",
    "relationship": "string (optional)"
  },
  "vehicleId": "string (UUID, optional)",
  "status": "string (optional, values: available | unavailable | on_leave - Admin only)"
}
```

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "driverId": "string (UUID)",
    "name": "string",
    "phone": "string",
    "email": "string",
    "licenseNumber": "string",
    "licenseType": "string",
    "licenseExpiry": "string (ISO 8601 datetime)",
    "address": { /* address object */ },
    "emergencyContact": { /* contact object */ },
    "vehicleId": "string (UUID)",
    "status": "string",
    "updatedAt": "string (ISO 8601 datetime)"
  },
  "events": [],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**: None (profile update is a configuration operation)

**Error Scenarios**:
- **400 Bad Request**: Invalid request data
- **401 Unauthorized**: Missing or invalid authentication token
- **403 Forbidden**: Driver can only update their own profile; status changes require Admin role
- **404 Not Found**: Driver not found
- **409 Conflict**: Phone, email, or license number already exists for another driver
- **500 Internal Server Error**: Server error during update

---

### Endpoint: Update Driver Status

**Path**: `POST /api/drivers/{driverId}/status`

**Allowed Roles**: Admin, Driver (own status only)

**Description**: Updates the driver's availability status (available, on_delivery, unavailable, on_leave).

**Request Schema**:
```json
{
  "status": "string (required, values: available | on_delivery | unavailable | on_leave)",
  "reason": "string (optional, required for unavailable/on_leave, max 500 characters)",
  "expectedAvailableAt": "string (ISO 8601 datetime, optional - for unavailable/on_leave)"
}
```

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "driverId": "string (UUID)",
    "status": "string",
    "reason": "string",
    "expectedAvailableAt": "string (ISO 8601 datetime)",
    "updatedBy": "string (userId)",
    "updatedAt": "string (ISO 8601 datetime)"
  },
  "events": [],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**: None (status update is tracked but doesn't trigger business events)

**Error Scenarios**:
- **400 Bad Request**: Invalid status value or missing reason
- **401 Unauthorized**: Missing or invalid authentication token
- **403 Forbidden**: Driver can only update their own status
- **404 Not Found**: Driver not found
- **409 Conflict**: Cannot change status while on active delivery (except to unavailable for emergencies)
- **500 Internal Server Error**: Server error during status update

**Example Request**:
```json
{
  "status": "unavailable",
  "reason": "Vehicle maintenance",
  "expectedAvailableAt": "2024-01-16T08:00:00Z"
}
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "driverId": "770e8400-e29b-41d4-a716-446655440003",
    "status": "unavailable",
    "reason": "Vehicle maintenance",
    "expectedAvailableAt": "2024-01-16T08:00:00Z",
    "updatedBy": "770e8400-e29b-41d4-a716-446655440003",
    "updatedAt": "2024-01-15T16:00:00Z"
  },
  "events": [],
  "timestamp": "2024-01-15T16:00:00Z"
}
```

---

### Endpoint: Get Driver Details

**Path**: `GET /api/drivers/{driverId}`

**Allowed Roles**: Admin, Driver (own profile only)

**Description**: Retrieves detailed information about a specific driver.

**Request Schema**: No body required (driverId in URL path)

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "driverId": "string (UUID)",
    "name": "string",
    "phone": "string",
    "email": "string",
    "licenseNumber": "string",
    "licenseType": "string",
    "licenseExpiry": "string (ISO 8601 datetime)",
    "address": { /* address object */ },
    "emergencyContact": { /* contact object */ },
    "vehicleId": "string (UUID)",
    "status": "string",
    "currentShipmentId": "string (UUID, optional - if on active delivery)",
    "totalDeliveries": "number",
    "successfulDeliveries": "number",
    "failedDeliveries": "number",
    "averageRating": "number (optional, 0-5 scale)",
    "createdAt": "string (ISO 8601 datetime)",
    "updatedAt": "string (ISO 8601 datetime)"
  },
  "events": [],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**: None (read operation)

**Error Scenarios**:
- **401 Unauthorized**: Missing or invalid authentication token
- **403 Forbidden**: Driver can only access their own profile
- **404 Not Found**: Driver not found
- **500 Internal Server Error**: Server error

---

### Endpoint: List Drivers

**Path**: `GET /api/drivers`

**Allowed Roles**: Admin

**Description**: Retrieves a paginated list of all drivers with optional filtering.

**Query Parameters**:
- `page`: number (optional, default: 1)
- `limit`: number (optional, default: 20, max: 100)
- `status`: string (optional, filter by status)
- `city`: string (optional, filter by city)
- `state`: string (optional, filter by state)
- `vehicleId`: string (optional, filter by assigned vehicle)
- `licenseType`: string (optional, filter by license type)

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "drivers": [ /* array of driver objects */ ],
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

---

### Endpoint: Get Driver's Current Shipment

**Path**: `GET /api/drivers/{driverId}/current-shipment`

**Allowed Roles**: Admin, Driver (own shipment only)

**Description**: Retrieves details of the driver's currently assigned active shipment.

**Request Schema**: No body required

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "shipmentId": "string (UUID)",
    "status": "string",
    "pickupLocation": { /* warehouse address */ },
    "deliveryLocation": { /* delivery address */ },
    "items": [ /* items array */ ],
    "routeWaypoints": [ /* waypoints array */ ],
    "estimatedDeliveryDate": "string (ISO 8601 datetime)",
    "assignedAt": "string (ISO 8601 datetime)"
  },
  "events": [],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**: None (read operation)

**Error Scenarios**:
- **401 Unauthorized**: Missing or invalid authentication token
- **403 Forbidden**: Driver can only access their own shipment
- **404 Not Found**: Driver not found or no active shipment assigned
- **500 Internal Server Error**: Server error

---

### Endpoint: Get Driver's Delivery History

**Path**: `GET /api/drivers/{driverId}/delivery-history`

**Allowed Roles**: Admin, Driver (own history only)

**Description**: Retrieves the history of all deliveries completed by the driver.

**Query Parameters**:
- `page`: number (optional, default: 1)
- `limit`: number (optional, default: 50, max: 200)
- `status`: string (optional, filter by: delivered | failed)
- `startDate`: string (optional, ISO 8601 datetime)
- `endDate`: string (optional, ISO 8601 datetime)

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "deliveries": [
      {
        "shipmentId": "string (UUID)",
        "status": "string (delivered | failed)",
        "deliveryAddress": { /* address object */ },
        "assignedAt": "string (ISO 8601 datetime)",
        "completedAt": "string (ISO 8601 datetime)",
        "deliveryDuration": "number (in minutes)",
        "distanceTraveled": "number (in kilometers, optional)",
        "rating": "number (optional, 0-5 scale)"
      }
    ],
    "pagination": {
      "page": "number",
      "limit": "number",
      "total": "number",
      "totalPages": "number"
    },
    "summary": {
      "totalDeliveries": "number",
      "successfulDeliveries": "number",
      "failedDeliveries": "number",
      "averageDeliveryTime": "number (in minutes)",
      "totalDistanceTraveled": "number (in kilometers)"
    }
  },
  "events": [],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**: None (read operation)

---

### Endpoint: Get Available Drivers

**Path**: `GET /api/drivers/available`

**Allowed Roles**: Admin

**Description**: Retrieves a list of drivers currently available for shipment assignment.

**Query Parameters**:
- `city`: string (optional, filter by city)
- `state`: string (optional, filter by state)
- `licenseType`: string (optional, filter by license type)
- `vehicleType`: string (optional, filter by vehicle type)

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "drivers": [
      {
        "driverId": "string (UUID)",
        "name": "string",
        "phone": "string",
        "licenseType": "string",
        "vehicleId": "string (UUID)",
        "vehicleNumber": "string",
        "vehicleType": "string",
        "currentLocation": {
          "city": "string",
          "state": "string"
        },
        "totalDeliveries": "number",
        "averageRating": "number"
      }
    ]
  },
  "events": [],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**: None (read operation)

---

## Driver Status Lifecycle

Drivers progress through the following statuses:

1. **available**: Driver is available for shipment assignment
2. **on_delivery**: Driver is currently executing a delivery (automatically set when shipment assigned)
3. **unavailable**: Driver is temporarily unavailable (vehicle issue, personal reason)
4. **on_leave**: Driver is on scheduled leave
5. **inactive**: Driver account deactivated (Admin only)

## Business Rules

### Driver Registration Rules

1. **Unique Identifiers**: Phone, email, and license number must be unique across all drivers
2. **License Validation**: License must not be expired at registration time
3. **Age Requirement**: Driver must be at least 21 years old (inferred from license)
4. **License Type**: Must be valid Indian driving license type (LMV, HMV, LMV-NT, etc.)

### Driver Assignment Rules

1. **Availability Check**: Driver must be in 'available' status
2. **License Match**: Driver's license type must be appropriate for vehicle type
3. **Single Assignment**: Driver can only be assigned to one active shipment at a time
4. **Vehicle Requirement**: Driver must have an assigned vehicle
5. **License Expiry**: License must not expire before estimated delivery date

### Status Update Rules

1. **Status Transitions**:
   - available → on_delivery (automatic when shipment assigned)
   - on_delivery → available (automatic when delivery completed)
   - available ↔ unavailable (manual by driver or admin)
   - available ↔ on_leave (manual by admin)
   - any → inactive (admin only)

2. **Reason Required**: Reason mandatory for unavailable and on_leave statuses

3. **Emergency Override**: Driver can mark themselves unavailable even during active delivery (for emergencies)

### Profile Update Rules

1. **Self-Service Fields**: Driver can update: phone, email, address, emergency contact
2. **Admin-Only Fields**: Admin can update: license details, vehicle assignment, status
3. **Verification Required**: License number changes require admin approval
4. **Active Delivery Restriction**: Cannot change vehicle assignment during active delivery

### Performance Tracking Rules

1. **Delivery Count**: Incremented on each completed delivery (successful or failed)
2. **Success Rate**: Calculated as successful deliveries / total deliveries
3. **Average Rating**: Calculated from buyer feedback (future enhancement)
4. **Distance Tracking**: Accumulated from GPS location updates during deliveries

## Event Mappings

Driver APIs do not emit business events as they primarily handle configuration and status management. Driver-related events are emitted by Shipment APIs:

- **DriverAssigned**: Emitted by Shipments API when driver assigned to shipment
- **DeliveryCompleted**: Emitted by Shipments API when driver completes delivery
- **ExceptionDetected**: Emitted by Shipments API when driver reports exception

## Security Considerations

1. **Personal Data Protection**: Driver personal information (address, emergency contact) only accessible by Admin and the driver themselves
2. **License Privacy**: License number masked in list views, full number only in detail view
3. **Location Privacy**: Driver location only tracked during active deliveries
4. **Phone Privacy**: Driver phone number only visible to Admin and during active delivery to buyer

## Phase-1 Scope

**Included**:
- Driver registration and profile management
- Status tracking and availability management
- Vehicle assignment
- Delivery history tracking
- Basic performance metrics

**Excluded** (Future Enhancements):
- Driver rating and feedback system
- Automated driver assignment based on proximity
- Driver performance analytics and dashboards
- Driver training and certification tracking
- Driver incentive and bonus calculations
- Real-time driver location tracking (outside active deliveries)
- Driver mobile app integration
- Automated shift scheduling
