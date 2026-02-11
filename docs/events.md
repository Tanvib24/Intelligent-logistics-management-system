# Event Catalog

## Table of Contents
- [Overview](#overview)
- [Event Architecture](#event-architecture)
- [Event Categories](#event-categories)
- [Event Specifications](#event-specifications)
  - [Inventory Events](#inventory-events)
  - [Logistics Events](#logistics-events)
  - [Order Events (Future)](#order-events-future)
  - [Finance Events (Future)](#finance-events-future)
- [Event Schema Structure](#event-schema-structure)

## Overview

This document defines the complete event catalog for the MSME Smart Logistics platform Phase-1. Events are immutable records of state changes that flow through the event bus to trigger agent reactions and maintain the audit trail.

**Core Principles:**
- **Immutability**: Events cannot be modified or deleted once published
- **Append-Only**: Events are added to the event log, never removed
- **Event-Driven**: All state changes emit events; agents react to events
- **Auditability**: All events are captured in the audit trail

## Event Architecture

```
API Endpoint → Database Write → Event Publication → Event Bus → Agents
                                                              → Audit Agent
```

1. **API** mutates state in database
2. **API** constructs and publishes event
3. **Event Bus** routes event to subscribed agents
4. **Agents** react to events (monitoring, exception resolution, audit)
5. **Audit Agent** records all events in immutable audit log

## Event Categories

### Phase-1 Events (Implemented)

- **Inventory Events**: Stock movements in warehouses
- **Logistics Events**: Shipment lifecycle and delivery tracking

### Future Events (Post-Phase-1)

- **Order Events**: Order placement and fulfillment
- **Finance Events**: Invoicing and payment processing

## Event Specifications

### Inventory Events

#### Event: StockInRecorded

**Description**: Emitted when stock is received and recorded at a warehouse.

**Emitted By**: `POST /api/warehouses/{id}/stock-in`

**Consumed By**: 
- Audit Agent (universal subscriber)

**Trigger Conditions**:
- Stock successfully recorded in warehouse inventory
- All validation checks passed (positive quantity, valid dates)

**Schema**:
```json
{
  "eventId": "string (UUID)",
  "eventType": "StockInRecorded",
  "timestamp": "string (ISO 8601 datetime)",
  "actor": {
    "userId": "string (UUID)",
    "role": "string (Admin | MSME_Seller)"
  },
  "payload": {
    "stockMovementId": "string (UUID)",
    "warehouseId": "string (UUID)",
    "msmeId": "string (UUID)",
    "productName": "string",
    "quantity": "number",
    "unit": "string",
    "batchNumber": "string (optional)",
    "supplierName": "string (optional)",
    "receivedDate": "string (ISO 8601 datetime)",
    "expiryDate": "string (ISO 8601 datetime, optional)"
  }
}
```

**Example**:
```json
{
  "eventId": "evt-001",
  "eventType": "StockInRecorded",
  "timestamp": "2024-01-15T10:05:00Z",
  "actor": {
    "userId": "550e8400-e29b-41d4-a716-446655440000",
    "role": "MSME_Seller"
  },
  "payload": {
    "stockMovementId": "dd0e8400-e29b-41d4-a716-446655440030",
    "warehouseId": "880e8400-e29b-41d4-a716-446655440005",
    "msmeId": "660e8400-e29b-41d4-a716-446655440001",
    "productName": "Basmati Rice",
    "quantity": 1000,
    "unit": "kg",
    "batchNumber": "BATCH-2024-001",
    "supplierName": "Punjab Rice Mills",
    "receivedDate": "2024-01-15T10:00:00Z",
    "expiryDate": "2025-01-15T00:00:00Z"
  }
}
```

---

#### Event: StockReserved

**Description**: Emitted when stock is reserved for an upcoming shipment.

**Emitted By**: `POST /api/warehouses/{id}/reserve-stock`

**Consumed By**:
- Audit Agent (universal subscriber)

**Trigger Conditions**:
- Stock successfully reserved for shipment
- Sufficient available stock exists
- Shipment is in valid status

**Schema**:
```json
{
  "eventId": "string (UUID)",
  "eventType": "StockReserved",
  "timestamp": "string (ISO 8601 datetime)",
  "actor": {
    "userId": "string (UUID)",
    "role": "string (Admin | MSME_Seller)"
  },
  "payload": {
    "reservationId": "string (UUID)",
    "warehouseId": "string (UUID)",
    "shipmentId": "string (UUID)",
    "msmeId": "string (UUID)",
    "items": [
      {
        "productName": "string",
        "quantity": "number",
        "unit": "string"
      }
    ]
  }
}
```

**Example**:
```json
{
  "eventId": "evt-002",
  "eventType": "StockReserved",
  "timestamp": "2024-01-15T10:30:00Z",
  "actor": {
    "userId": "550e8400-e29b-41d4-a716-446655440000",
    "role": "MSME_Seller"
  },
  "payload": {
    "reservationId": "ee0e8400-e29b-41d4-a716-446655440040",
    "warehouseId": "880e8400-e29b-41d4-a716-446655440005",
    "shipmentId": "aa0e8400-e29b-41d4-a716-446655440010",
    "msmeId": "660e8400-e29b-41d4-a716-446655440001",
    "items": [
      {
        "productName": "Basmati Rice",
        "quantity": 50,
        "unit": "kg"
      }
    ]
  }
}
```

---

#### Event: StockOutApproved

**Description**: Emitted when stock is approved for dispatch and leaves the warehouse.

**Emitted By**: `POST /api/warehouses/{id}/stock-out`

**Consumed By**:
- Audit Agent (universal subscriber)

**Trigger Conditions**:
- Stock out approved by authorized user
- Stock successfully deducted from warehouse inventory
- Shipment is in valid status for dispatch

**Schema**:
```json
{
  "eventId": "string (UUID)",
  "eventType": "StockOutApproved",
  "timestamp": "string (ISO 8601 datetime)",
  "actor": {
    "userId": "string (UUID)",
    "role": "string (Admin | MSME_Seller)"
  },
  "payload": {
    "stockMovementId": "string (UUID)",
    "warehouseId": "string (UUID)",
    "shipmentId": "string (UUID)",
    "msmeId": "string (UUID)",
    "items": [
      {
        "productName": "string",
        "quantity": "number",
        "unit": "string",
        "batchNumber": "string (optional)"
      }
    ],
    "dispatchedDate": "string (ISO 8601 datetime)"
  }
}
```

**Example**:
```json
{
  "eventId": "evt-003",
  "eventType": "StockOutApproved",
  "timestamp": "2024-01-15T11:05:00Z",
  "actor": {
    "userId": "550e8400-e29b-41d4-a716-446655440000",
    "role": "MSME_Seller"
  },
  "payload": {
    "stockMovementId": "ff0e8400-e29b-41d4-a716-446655440050",
    "warehouseId": "880e8400-e29b-41d4-a716-446655440005",
    "shipmentId": "aa0e8400-e29b-41d4-a716-446655440010",
    "msmeId": "660e8400-e29b-41d4-a716-446655440001",
    "items": [
      {
        "productName": "Basmati Rice",
        "quantity": 50,
        "unit": "kg",
        "batchNumber": "BATCH-2024-001"
      }
    ],
    "dispatchedDate": "2024-01-15T11:00:00Z"
  }
}
```

---

### Logistics Events

#### Event: ShipmentCreated

**Description**: Emitted when a new shipment is created for goods movement.

**Emitted By**: `POST /api/shipments`

**Consumed By**:
- Monitoring Agent (tracks shipment progress)
- Audit Agent (universal subscriber)

**Trigger Conditions**:
- Shipment successfully created in database
- All validation checks passed (valid warehouse, MSME, delivery address)

**Schema**:
```json
{
  "eventId": "string (UUID)",
  "eventType": "ShipmentCreated",
  "timestamp": "string (ISO 8601 datetime)",
  "actor": {
    "userId": "string (UUID)",
    "role": "string (Admin | MSME_Seller)"
  },
  "payload": {
    "shipmentId": "string (UUID)",
    "msmeId": "string (UUID)",
    "warehouseId": "string (UUID)",
    "buyerMsmeId": "string (UUID)",
    "deliveryAddress": {
      "street": "string",
      "city": "string",
      "state": "string",
      "pincode": "string",
      "latitude": "number (optional)",
      "longitude": "number (optional)"
    },
    "items": [
      {
        "productName": "string",
        "quantity": "number",
        "unit": "string"
      }
    ],
    "priority": "string (low | normal | high | urgent)",
    "estimatedDeliveryDate": "string (ISO 8601 datetime, optional)"
  }
}
```

**Example**:
```json
{
  "eventId": "evt-004",
  "eventType": "ShipmentCreated",
  "timestamp": "2024-01-15T10:30:00Z",
  "actor": {
    "userId": "550e8400-e29b-41d4-a716-446655440000",
    "role": "MSME_Seller"
  },
  "payload": {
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
    "priority": "normal",
    "estimatedDeliveryDate": "2024-01-17T18:00:00Z"
  }
}
```

---

#### Event: DriverAssigned

**Description**: Emitted when a driver and vehicle are assigned to a shipment.

**Emitted By**: `POST /api/shipments/{id}/assign-driver`

**Consumed By**:
- Monitoring Agent (starts tracking delivery progress)
- Audit Agent (universal subscriber)

**Trigger Conditions**:
- Driver and vehicle successfully assigned to shipment
- Driver is available and not on another active shipment
- Vehicle is available and not on another active shipment

**Schema**:
```json
{
  "eventId": "string (UUID)",
  "eventType": "DriverAssigned",
  "timestamp": "string (ISO 8601 datetime)",
  "actor": {
    "userId": "string (UUID)",
    "role": "string (Admin)"
  },
  "payload": {
    "shipmentId": "string (UUID)",
    "driverId": "string (UUID)",
    "vehicleId": "string (UUID)",
    "estimatedDeliveryDate": "string (ISO 8601 datetime)"
  }
}
```

**Example**:
```json
{
  "eventId": "evt-005",
  "eventType": "DriverAssigned",
  "timestamp": "2024-01-15T11:00:00Z",
  "actor": {
    "userId": "admin-user-id",
    "role": "Admin"
  },
  "payload": {
    "shipmentId": "aa0e8400-e29b-41d4-a716-446655440010",
    "driverId": "770e8400-e29b-41d4-a716-446655440003",
    "vehicleId": "bb0e8400-e29b-41d4-a716-446655440008",
    "estimatedDeliveryDate": "2024-01-17T18:00:00Z"
  }
}
```

---

#### Event: RouteAssigned

**Description**: Emitted when a route is assigned to a shipment for navigation.

**Emitted By**: `POST /api/shipments/{id}/assign-route`

**Consumed By**:
- Monitoring Agent (uses route for ETA calculation)
- Audit Agent (universal subscriber)

**Trigger Conditions**:
- Route successfully assigned to shipment
- Shipment has assigned driver
- Route waypoints are valid

**Schema**:
```json
{
  "eventId": "string (UUID)",
  "eventType": "RouteAssigned",
  "timestamp": "string (ISO 8601 datetime)",
  "actor": {
    "userId": "string (UUID)",
    "role": "string (Admin)"
  },
  "payload": {
    "shipmentId": "string (UUID)",
    "routeWaypoints": [
      {
        "latitude": "number",
        "longitude": "number",
        "sequenceNumber": "number",
        "description": "string (optional)"
      }
    ],
    "estimatedDistance": "number (in kilometers)",
    "estimatedDuration": "number (in minutes)"
  }
}
```

**Example**:
```json
{
  "eventId": "evt-006",
  "eventType": "RouteAssigned",
  "timestamp": "2024-01-15T11:15:00Z",
  "actor": {
    "userId": "admin-user-id",
    "role": "Admin"
  },
  "payload": {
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
    "estimatedDuration": 45
  }
}
```

---

#### Event: TruckLocationUpdated

**Description**: Emitted when driver updates truck GPS location during delivery.

**Emitted By**: `POST /api/shipments/{id}/update-location`

**Consumed By**:
- Monitoring Agent (tracks progress, detects delays)
- Audit Agent (universal subscriber)

**Trigger Conditions**:
- Location successfully updated
- Shipment is in active delivery status
- Driver is authorized for this shipment

**Schema**:
```json
{
  "eventId": "string (UUID)",
  "eventType": "TruckLocationUpdated",
  "timestamp": "string (ISO 8601 datetime)",
  "actor": {
    "userId": "string (UUID)",
    "role": "string (Driver)"
  },
  "payload": {
    "shipmentId": "string (UUID)",
    "driverId": "string (UUID)",
    "currentLocation": {
      "latitude": "number",
      "longitude": "number",
      "timestamp": "string (ISO 8601 datetime)",
      "speed": "number (optional, in km/h)",
      "heading": "number (optional, in degrees 0-360)"
    },
    "distanceRemaining": "number (optional, in kilometers)",
    "estimatedTimeRemaining": "number (optional, in minutes)"
  }
}
```

**Example**:
```json
{
  "eventId": "evt-007",
  "eventType": "TruckLocationUpdated",
  "timestamp": "2024-01-16T14:30:00Z",
  "actor": {
    "userId": "770e8400-e29b-41d4-a716-446655440003",
    "role": "Driver"
  },
  "payload": {
    "shipmentId": "aa0e8400-e29b-41d4-a716-446655440010",
    "driverId": "770e8400-e29b-41d4-a716-446655440003",
    "currentLocation": {
      "latitude": 12.9750,
      "longitude": 77.5970,
      "timestamp": "2024-01-16T14:30:00Z",
      "speed": 45,
      "heading": 90
    },
    "distanceRemaining": 5.2,
    "estimatedTimeRemaining": 15
  }
}
```

---

#### Event: ExceptionDetected

**Description**: Emitted when a delivery exception or issue is reported.

**Emitted By**: `POST /api/shipments/{id}/report-exception`

**Consumed By**:
- Exception Resolution Agent (analyzes and proposes resolutions)
- Monitoring Agent (updates tracking status)
- Audit Agent (universal subscriber)

**Trigger Conditions**:
- Exception successfully reported
- Shipment is in active status
- Reporter is authorized (driver or admin)

**Schema**:
```json
{
  "eventId": "string (UUID)",
  "eventType": "ExceptionDetected",
  "timestamp": "string (ISO 8601 datetime)",
  "actor": {
    "userId": "string (UUID)",
    "role": "string (Driver | Admin)"
  },
  "payload": {
    "exceptionId": "string (UUID)",
    "shipmentId": "string (UUID)",
    "exceptionType": "string (delay | accident | breakdown | weather | road_closure | other)",
    "description": "string",
    "severity": "string (low | medium | high | critical)",
    "location": {
      "latitude": "number (optional)",
      "longitude": "number (optional)"
    },
    "estimatedDelay": "number (optional, in minutes)"
  }
}
```

**Example**:
```json
{
  "eventId": "evt-008",
  "eventType": "ExceptionDetected",
  "timestamp": "2024-01-16T15:00:00Z",
  "actor": {
    "userId": "770e8400-e29b-41d4-a716-446655440003",
    "role": "Driver"
  },
  "payload": {
    "exceptionId": "cc0e8400-e29b-41d4-a716-446655440020",
    "shipmentId": "aa0e8400-e29b-41d4-a716-446655440010",
    "exceptionType": "delay",
    "description": "Heavy traffic on highway due to accident",
    "severity": "medium",
    "location": {
      "latitude": 12.9750,
      "longitude": 77.5970
    },
    "estimatedDelay": 60
  }
}
```

---

#### Event: DeliveryCompleted

**Description**: Emitted when a shipment delivery is successfully completed.

**Emitted By**: `POST /api/shipments/{id}/complete`

**Consumed By**:
- Monitoring Agent (records delivery metrics)
- Audit Agent (universal subscriber)

**Trigger Conditions**:
- Delivery successfully marked as complete
- Proof of delivery provided
- Driver is authorized for this shipment

**Schema**:
```json
{
  "eventId": "string (UUID)",
  "eventType": "DeliveryCompleted",
  "timestamp": "string (ISO 8601 datetime)",
  "actor": {
    "userId": "string (UUID)",
    "role": "string (Driver)"
  },
  "payload": {
    "shipmentId": "string (UUID)",
    "driverId": "string (UUID)",
    "deliveredAt": "string (ISO 8601 datetime)",
    "proofOfDelivery": {
      "recipientName": "string",
      "recipientSignature": "string (optional, base64 encoded)",
      "deliveryPhoto": "string (optional, base64 encoded)",
      "notes": "string (optional)"
    },
    "actualLocation": {
      "latitude": "number",
      "longitude": "number"
    }
  }
}
```

**Example**:
```json
{
  "eventId": "evt-009",
  "eventType": "DeliveryCompleted",
  "timestamp": "2024-01-17T16:30:00Z",
  "actor": {
    "userId": "770e8400-e29b-41d4-a716-446655440003",
    "role": "Driver"
  },
  "payload": {
    "shipmentId": "aa0e8400-e29b-41d4-a716-446655440010",
    "driverId": "770e8400-e29b-41d4-a716-446655440003",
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
}
```

---

### Order Events (Future)

These events will be implemented in future phases when order management is added:

- **OrderPlaced**: Customer places an order
- **OrderConfirmed**: Seller confirms order
- **OrderCancelled**: Order is cancelled

### Finance Events (Future)

These events will be implemented in future phases when billing is added:

- **InvoiceGenerated**: Invoice created for completed delivery
- **PaymentPending**: Payment awaited from buyer
- **PaymentReceived**: Payment received and recorded

---

## Event Schema Structure

All events follow a common base structure:

```typescript
interface BaseEvent {
  eventId: string;           // UUID, unique identifier
  eventType: string;         // Event type from catalog
  timestamp: string;         // ISO 8601 datetime, when event occurred
  actor: {
    userId: string;          // UUID, who triggered the event
    role: string;            // User's role (Admin, MSME_Seller, Driver, etc.)
  };
  payload: object;           // Event-specific data
}
```

### Field Constraints

- **eventId**: Must be unique UUID, generated by API
- **eventType**: Must match one of the defined event types in this catalog
- **timestamp**: Must be ISO 8601 format, typically current server time
- **actor.userId**: Must be valid user ID from authentication token
- **actor.role**: Must be one of: Super_Admin, Admin, MSME_Seller, MSME_Buyer, Driver
- **payload**: Structure varies by event type, see individual event specifications

### Immutability Rules

1. Events cannot be modified after publication
2. Events cannot be deleted from the event log
3. Events are append-only in the audit trail
4. Event corrections require publishing a new compensating event

### Event Ordering

- Events are ordered by timestamp
- Events for the same entity (e.g., shipment) maintain causal ordering
- Agents may receive events in near-real-time but should handle out-of-order delivery

### Even
