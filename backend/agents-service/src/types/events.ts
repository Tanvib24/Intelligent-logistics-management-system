// Event type definitions based on events.md catalog

export interface BaseEvent {
  eventId: string;
  eventType: string;
  timestamp: string;
  actor: {
    userId: string;
    role: string;
    msmeId?: string;
    driverId?: string;
  };
  payload: any;
}

// Inventory Events
export interface StockInRecordedEvent extends BaseEvent {
  eventType: 'StockInRecorded';
  payload: {
    stockMovementId: string;
    warehouseId: string;
    msmeId: string;
    productName: string;
    quantity: number;
    unit: string;
    batchNumber?: string;
    supplierName?: string;
    receivedDate: string;
    expiryDate?: string;
  };
}

export interface StockReservedEvent extends BaseEvent {
  eventType: 'StockReserved';
  payload: {
    reservationId: string;
    warehouseId: string;
    shipmentId: string;
    msmeId: string;
    items: Array<{
      productName: string;
      quantity: number;
      unit: string;
    }>;
  };
}

export interface StockOutApprovedEvent extends BaseEvent {
  eventType: 'StockOutApproved';
  payload: {
    stockMovementId: string;
    warehouseId: string;
    shipmentId: string;
    msmeId: string;
    items: Array<{
      productName: string;
      quantity: number;
      unit: string;
      batchNumber?: string;
    }>;
    dispatchedDate: string;
  };
}

// Logistics Events
export interface ShipmentCreatedEvent extends BaseEvent {
  eventType: 'ShipmentCreated';
  payload: {
    shipmentId: string;
    msmeId: string;
    warehouseId: string;
    buyerMsmeId: string;
    deliveryAddress: {
      street: string;
      city: string;
      state: string;
      pincode: string;
      latitude?: number;
      longitude?: number;
    };
    items: Array<{
      productName: string;
      quantity: number;
      unit: string;
    }>;
    priority: 'low' | 'normal' | 'high' | 'urgent';
    estimatedDeliveryDate?: string;
  };
}

export interface DriverAssignedEvent extends BaseEvent {
  eventType: 'DriverAssigned';
  payload: {
    shipmentId: string;
    driverId: string;
    vehicleId: string;
    estimatedDeliveryDate: string;
  };
}

export interface RouteAssignedEvent extends BaseEvent {
  eventType: 'RouteAssigned';
  payload: {
    shipmentId: string;
    routeWaypoints: Array<{
      latitude: number;
      longitude: number;
      sequenceNumber: number;
      description?: string;
    }>;
    estimatedDistance: number;
    estimatedDuration: number;
  };
}

export interface TruckLocationUpdatedEvent extends BaseEvent {
  eventType: 'TruckLocationUpdated';
  payload: {
    shipmentId: string;
    driverId: string;
    currentLocation: {
      latitude: number;
      longitude: number;
      timestamp: string;
      speed?: number;
      heading?: number;
    };
    distanceRemaining?: number;
    estimatedTimeRemaining?: number;
  };
}

export interface ExceptionDetectedEvent extends BaseEvent {
  eventType: 'ExceptionDetected';
  payload: {
    exceptionId: string;
    shipmentId: string;
    exceptionType: 'delay' | 'accident' | 'breakdown' | 'weather' | 'road_closure' | 'other';
    description: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    location?: {
      latitude: number;
      longitude: number;
    };
    estimatedDelay?: number;
  };
}

export interface DeliveryCompletedEvent extends BaseEvent {
  eventType: 'DeliveryCompleted';
  payload: {
    shipmentId: string;
    driverId: string;
    deliveredAt: string;
    proofOfDelivery: {
      recipientName: string;
      recipientSignature?: string;
      deliveryPhoto?: string;
      notes?: string;
    };
    actualLocation: {
      latitude: number;
      longitude: number;
    };
    status?: 'success' | 'failed';
    failureReason?: string;
  };
}

// Geofence Events (Phase-1)
export interface GeofenceEnteredEvent extends BaseEvent {
  eventType: 'GeofenceEntered';
  payload: {
    event_id: string;
    vehicle_id: string;
    shipment_id?: string;
    zone_id: string;
    zone_name: string;
    zone_type: 'CONGESTION_ZONE' | 'WAREHOUSE_ZONE' | 'RESTRICTED_ZONE';
    severity: 'LOW' | 'MEDIUM' | 'HIGH';
    location: {
      lat: number;
      lng: number;
    };
    metadata?: any;
  };
}

export interface GeofenceExitedEvent extends BaseEvent {
  eventType: 'GeofenceExited';
  payload: {
    event_id: string;
    vehicle_id: string;
    shipment_id?: string;
    zone_id: string;
    zone_name: string;
    zone_type: 'CONGESTION_ZONE' | 'WAREHOUSE_ZONE' | 'RESTRICTED_ZONE';
    dwell_time_minutes: number;
    location: {
      lat: number;
      lng: number;
    };
    metadata?: any;
  };
}

export interface ProlongedStayInZoneEvent extends BaseEvent {
  eventType: 'ProlongedStayInZone';
  payload: {
    event_id: string;
    vehicle_id: string;
    shipment_id?: string;
    zone_id: string;
    zone_name: string;
    zone_type: 'CONGESTION_ZONE' | 'WAREHOUSE_ZONE' | 'RESTRICTED_ZONE';
    severity: 'LOW' | 'MEDIUM' | 'HIGH';
    dwell_time_minutes: number;
    max_dwell_time_minutes?: number;
    location: {
      lat: number;
      lng: number;
    };
    reason: 'warehouse_delay' | 'congestion_delay';
  };
}

export interface RouteRestrictionViolatedEvent extends BaseEvent {
  eventType: 'RouteRestrictionViolated';
  payload: {
    event_id: string;
    vehicle_id: string;
    shipment_id?: string;
    zone_id: string;
    zone_name: string;
    zone_type: 'CONGESTION_ZONE' | 'WAREHOUSE_ZONE' | 'RESTRICTED_ZONE';
    severity: 'LOW' | 'MEDIUM' | 'HIGH';
    violation_reason: string;
    location: {
      lat: number;
      lng: number;
    };
    metadata?: any;
  };
}

export interface RerouteProposedEvent extends BaseEvent {
  eventType: 'RerouteProposed';
  payload: {
    proposal_id: string;
    shipment_id: string;
    vehicle_id: string;
    from_route_id: string;
    to_route_id: string;
    reason: 'congestion' | 'restriction' | 'breakdown' | 'other';
    reason_description: string;
    eta_impact: {
      time_difference_minutes: number;
      distance_difference_km: number;
      impact_description: string;
    };
    requires_approval: boolean;
    expires_at: string;
  };
}

export interface DeliveryReassignedProposedEvent extends BaseEvent {
  eventType: 'DeliveryReassignedProposed';
  payload: {
    proposal_id: string;
    shipment_id: string;
    current_vehicle_id: string;
    proposed_vehicle_id: string;
    reason: string;
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    requires_approval: boolean;
    expires_at: string;
  };
}

// Union type for all events
export type SystemEvent =
  | StockInRecordedEvent
  | StockReservedEvent
  | StockOutApprovedEvent
  | ShipmentCreatedEvent
  | DriverAssignedEvent
  | RouteAssignedEvent
  | TruckLocationUpdatedEvent
  | ExceptionDetectedEvent
  | DeliveryCompletedEvent
  | GeofenceEnteredEvent
  | GeofenceExitedEvent
  | ProlongedStayInZoneEvent
  | RouteRestrictionViolatedEvent
  | RerouteProposedEvent
  | DeliveryReassignedProposedEvent;
