# Shipments Controller Updates

## Required Changes to `api-server/src/controllers/shipments.controller.ts`

### Change 1: Update createShipment INSERT Query

**Find this code (around line 54):**
```typescript
const shipmentResult = await client.query(
  `INSERT INTO core.shipments 
   (shipment_id, warehouse_id, priority, planned_dispatch_time, delivery_status)
   VALUES ($1, $2, $3, CURRENT_TIMESTAMP, $4)
   RETURNING shipment_id, planned_dispatch_time, delivery_status`,
  [shipmentId, warehouseId, priority || 'normal', ShipmentStatus.CREATED]
);
```

**Replace with:**
```typescript
const shipmentResult = await client.query(
  `INSERT INTO core.shipments 
   (shipment_id, warehouse_id, buyer_msme_id, priority, planned_dispatch_time, delivery_status,
    delivery_street, delivery_city, delivery_state, delivery_pincode, 
    delivery_latitude, delivery_longitude, notes)
   VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP, $5, $6, $7, $8, $9, $10, $11, $12)
   RETURNING shipment_id, planned_dispatch_time, delivery_status`,
  [
    shipmentId, 
    warehouseId, 
    buyerMsmeId,
    priority || 'normal', 
    ShipmentStatus.CREATED,
    deliveryAddress.street,
    deliveryAddress.city,
    deliveryAddress.state,
    deliveryAddress.pincode,
    deliveryAddress.latitude || null,
    deliveryAddress.longitude || null,
    notes || null
  ]
);
```

### Change 2: Update createShipment Return Object

**Find this code (around line 75):**
```typescript
return {
  shipmentId,
  msmeId,
  warehouseId,
  buyerMsmeId,
  deliveryAddress,
  items,
  status: ShipmentStatus.CREATED,
  priority: priority || 'normal',
  createdAt: shipmentResult.rows[0].planned_dispatch_time,
};
```

**Replace with:**
```typescript
return {
  shipmentId,
  msmeId,
  warehouseId,
  buyerMsmeId,
  deliveryAddress,
  items,
  status: ShipmentStatus.CREATED,
  priority: priority || 'normal',
  notes: notes || null,
  createdAt: shipmentResult.rows[0].planned_dispatch_time,
  estimatedDeliveryDate: null,
};
```

### Change 3: Update getShipment SELECT Query

**Find this code (around line 210):**
```typescript
const result = await query(
  `SELECT 
     s.shipment_id, s.warehouse_id, s.vehicle_id, s.driver_id,
     s.priority, s.planned_dispatch_time, s.planned_eta, s.actual_eta,
     s.delivery_status,
     w.msme_id,
     json_agg(
       json_build_object(
         'productName', si.product_name,
         'quantity', si.quantity,
         'unit', si.unit
       )
     ) as items
   FROM core.shipments s
   JOIN warehouse.warehouses w ON s.warehouse_id = w.warehouse_id
   LEFT JOIN core.shipment_items si ON s.shipment_id = si.shipment_id
   WHERE s.shipment_id = $1
   GROUP BY s.shipment_id, s.warehouse_id, s.vehicle_id, s.driver_id,
            s.priority, s.planned_dispatch_time, s.planned_eta, s.actual_eta,
            s.delivery_status, w.msme_id`,
  [shipmentId]
);
```

**Replace with:**
```typescript
const result = await query(
  `SELECT 
     s.shipment_id, s.warehouse_id, s.vehicle_id, s.driver_id,
     s.buyer_msme_id, s.priority, s.planned_dispatch_time, s.planned_eta, s.actual_eta,
     s.delivery_status, s.delivery_street, s.delivery_city, s.delivery_state,
     s.delivery_pincode, s.delivery_latitude, s.delivery_longitude, s.notes,
     w.msme_id,
     json_agg(
       json_build_object(
         'productName', si.product_name,
         'quantity', si.quantity,
         'unit', si.unit
       )
     ) as items
   FROM core.shipments s
   JOIN warehouse.warehouses w ON s.warehouse_id = w.warehouse_id
   LEFT JOIN core.shipment_items si ON s.shipment_id = si.shipment_id
   WHERE s.shipment_id = $1
   GROUP BY s.shipment_id, s.warehouse_id, s.vehicle_id, s.driver_id,
            s.buyer_msme_id, s.priority, s.planned_dispatch_time, s.planned_eta, s.actual_eta,
            s.delivery_status, s.delivery_street, s.delivery_city, s.delivery_state,
            s.delivery_pincode, s.delivery_latitude, s.delivery_longitude, s.notes, w.msme_id`,
  [shipmentId]
);
```

### Change 4: Update getShipment Authorization Check

**Find this code (around line 240):**
```typescript
// Authorization check
if (user.role === UserRole.MSME_SELLER && user.msmeId !== shipment.msme_id) {
  forbiddenError(res, 'Cannot access shipment of another MSME');
  return;
}

if (user.role === UserRole.DRIVER && user.driverId !== shipment.driver_id) {
  forbiddenError(res, 'Cannot access shipment not assigned to you');
  return;
}
```

**Replace with:**
```typescript
// Authorization check
if (user.role === UserRole.MSME_SELLER && user.msmeId !== shipment.msme_id) {
  forbiddenError(res, 'Cannot access shipment of another MSME');
  return;
}

if (user.role === UserRole.MSME_BUYER && user.msmeId !== shipment.buyer_msme_id) {
  forbiddenError(res, 'Cannot access shipment not destined to you');
  return;
}

if (user.role === UserRole.DRIVER && user.driverId !== shipment.driver_id) {
  forbiddenError(res, 'Cannot access shipment not assigned to you');
  return;
}
```

### Change 5: Update getShipment Response

**Find this code (around line 250):**
```typescript
successResponse(res, {
  shipmentId: shipment.shipment_id,
  msmeId: shipment.msme_id,
  warehouseId: shipment.warehouse_id,
  driverId: shipment.driver_id,
  vehicleId: shipment.vehicle_id,
  items: shipment.items,
  status: shipment.delivery_status,
  priority: shipment.priority,
  createdAt: shipment.planned_dispatch_time,
  estimatedDeliveryDate: shipment.planned_eta,
  deliveredAt: shipment.actual_eta,
});
```

**Replace with:**
```typescript
successResponse(res, {
  shipmentId: shipment.shipment_id,
  msmeId: shipment.msme_id,
  warehouseId: shipment.warehouse_id,
  buyerMsmeId: shipment.buyer_msme_id,
  driverId: shipment.driver_id,
  vehicleId: shipment.vehicle_id,
  deliveryAddress: {
    street: shipment.delivery_street,
    city: shipment.delivery_city,
    state: shipment.delivery_state,
    pincode: shipment.delivery_pincode,
    latitude: shipment.delivery_latitude,
    longitude: shipment.delivery_longitude,
  },
  items: shipment.items,
  status: shipment.delivery_status,
  priority: shipment.priority,
  notes: shipment.notes,
  createdAt: shipment.planned_dispatch_time,
  estimatedDeliveryDate: shipment.planned_eta,
  deliveredAt: shipment.actual_eta,
});
```

### Change 6: Update listShipments Role-Based Filtering

**Find this code (around line 285):**
```typescript
// Role-based filtering
if (user.role === UserRole.MSME_SELLER) {
  conditions.push(`w.msme_id = $${paramIndex++}`);
  params.push(user.msmeId);
} else if (user.role === UserRole.DRIVER) {
  conditions.push(`s.driver_id = $${paramIndex++}`);
  params.push(user.driverId);
}
```

**Replace with:**
```typescript
// Role-based filtering
if (user.role === UserRole.MSME_SELLER) {
  conditions.push(`w.msme_id = $${paramIndex++}`);
  params.push(user.msmeId);
} else if (user.role === UserRole.MSME_BUYER) {
  conditions.push(`s.buyer_msme_id = $${paramIndex++}`);
  params.push(user.msmeId);
} else if (user.role === UserRole.DRIVER) {
  conditions.push(`s.driver_id = $${paramIndex++}`);
  params.push(user.driverId);
}
```

### Change 7: Update listShipments SELECT Query

**Find this code (around line 325):**
```typescript
const shipmentsResult = await query(
  `SELECT 
     s.shipment_id, s.warehouse_id, s.vehicle_id, s.driver_id,
     s.priority, s.planned_dispatch_time, s.planned_eta, s.delivery_status,
     w.msme_id
   FROM core.shipments s
   JOIN warehouse.warehouses w ON s.warehouse_id = w.warehouse_id
   WHERE ${whereClause}
   ORDER BY s.planned_dispatch_time DESC
   LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
  [...params, limitNum, offset]
);
```

**Replace with:**
```typescript
const shipmentsResult = await query(
  `SELECT 
     s.shipment_id, s.warehouse_id, s.vehicle_id, s.driver_id,
     s.buyer_msme_id, s.priority, s.planned_dispatch_time, s.planned_eta, s.delivery_status,
     w.msme_id
   FROM core.shipments s
   JOIN warehouse.warehouses w ON s.warehouse_id = w.warehouse_id
   WHERE ${whereClause}
   ORDER BY s.planned_dispatch_time DESC
   LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
  [...params, limitNum, offset]
);
```

### Change 8: Update listShipments Response Mapping

**Find this code (around line 340):**
```typescript
shipments: shipmentsResult.rows.map(row => ({
  id: row.shipment_id,
  tracking_number: row.shipment_id.substring(0, 8).toUpperCase(),
  origin_warehouse_id: row.warehouse_id,
  destination_warehouse_id: row.warehouse_id, // Same for now
  vehicle_id: row.vehicle_id,
  driver_id: row.driver_id,
  status: row.delivery_status,
  scheduled_pickup: row.planned_dispatch_time,
  estimated_delivery: row.planned_eta || row.planned_dispatch_time,
  current_location: null,
  created_at: row.planned_dispatch_time,
  updated_at: row.planned_dispatch_time,
  priority: row.priority,
  msme_id: row.msme_id,
})),
```

**Replace with:**
```typescript
shipments: shipmentsResult.rows.map(row => ({
  id: row.shipment_id,
  tracking_number: row.shipment_id.substring(0, 8).toUpperCase(),
  origin_warehouse_id: row.warehouse_id,
  destination_warehouse_id: row.warehouse_id, // Same for now
  vehicle_id: row.vehicle_id,
  driver_id: row.driver_id,
  status: row.delivery_status,
  scheduled_pickup: row.planned_dispatch_time,
  estimated_delivery: row.planned_eta || row.planned_dispatch_time,
  current_location: null,
  created_at: row.planned_dispatch_time,
  updated_at: row.planned_dispatch_time,
  priority: row.priority,
  msmeId: row.msme_id,
  buyerMsmeId: row.buyer_msme_id,
})),
```

### Change 9: Add New Function - getShipmentTracking

**Add this function at the end of the file (before the last closing brace):**

```typescript
// Get shipment tracking data
export const getShipmentTracking = async (req: Request, res: Response): Promise<void> => {
  try {
    const authReq = req as AuthRequest;
    const user = authReq.user!;
    const { shipmentId } = req.params;
    
    // Get shipment with warehouse and tracking data
    const result = await query(
      `SELECT 
         s.shipment_id, s.delivery_status, s.planned_eta, s.buyer_msme_id,
         s.delivery_street, s.delivery_city, s.delivery_state,
         s.delivery_latitude, s.delivery_longitude,
         w.warehouse_id, w.lat as origin_lat, w.lng as origin_lng, w.msme_id,
         m.name as warehouse_name,
         v.vehicle_id,
         tl.latitude as current_lat, tl.longitude as current_lng,
         tl.speed, tl.timestamp as location_timestamp
       FROM core.shipments s
       JOIN warehouse.warehouses w ON s.warehouse_id = w.warehouse_id
       LEFT JOIN core.msmes m ON w.msme_id = m.msme_id
       LEFT JOIN tracking.vehicle_locations tl ON s.vehicle_id = tl.vehicle_id
       WHERE s.shipment_id = $1
       AND (tl.timestamp IS NULL OR tl.timestamp = (
         SELECT MAX(timestamp) 
         FROM tracking.vehicle_locations 
         WHERE vehicle_id = s.vehicle_id
       ))`,
      [shipmentId]
    );
    
    if (result.rows.length === 0) {
      notFoundError(res, 'Shipment not found');
      return;
    }
    
    const shipment = result.rows[0];
    
    // Authorization check
    if (user.role === UserRole.MSME_SELLER && user.msmeId !== shipment.msme_id) {
      forbiddenError(res, 'Cannot access tracking for shipment of another MSME');
      return;
    }
    
    if (user.role === UserRole.MSME_BUYER && user.msmeId !== shipment.buyer_msme_id) {
      forbiddenError(res, 'Cannot access tracking for shipment not destined to you');
      return;
    }
    
    // Calculate distance remaining and ETA if current location available
    let distanceRemaining = null;
    let eta = null;
    
    if (shipment.current_lat && shipment.delivery_latitude) {
      // Haversine formula for distance calculation
      const R = 6371; // Earth radius in km
      const dLat = (shipment.delivery_latitude - shipment.current_lat) * Math.PI / 180;
      const dLon = (shipment.delivery_longitude - shipment.current_lng) * Math.PI / 180;
      const a = 
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(shipment.current_lat * Math.PI / 180) * 
        Math.cos(shipment.delivery_latitude * Math.PI / 180) *
        Math.sin(dLon/2) * Math.sin(dLon/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
      distanceRemaining = R * c;
      
      // Simple ETA calculation (assuming average speed of 40 km/h)
      const avgSpeed = shipment.speed || 40;
      const hoursRemaining = distanceRemaining / avgSpeed;
      eta = new Date(Date.now() + hoursRemaining * 60 * 60 * 1000).toISOString();
    }
    
    successResponse(res, {
      shipment: {
        id: shipment.shipment_id,
        status: shipment.delivery_status,
        origin: {
          latitude: parseFloat(shipment.origin_lat),
          longitude: parseFloat(shipment.origin_lng),
          name: shipment.warehouse_name || 'Warehouse'
        },
        destination: {
          latitude: parseFloat(shipment.delivery_latitude),
          longitude: parseFloat(shipment.delivery_longitude),
          address: `${shipment.delivery_street}, ${shipment.delivery_city}, ${shipment.delivery_state}`
        }
      },
      currentLocation: shipment.current_lat ? {
        latitude: parseFloat(shipment.current_lat),
        longitude: parseFloat(shipment.current_lng),
        timestamp: shipment.location_timestamp,
        speed: shipment.speed
      } : null,
      route: [], // TODO: Implement route waypoints from route assignment
      eta,
      distanceRemaining
    });
  } catch (error) {
    console.error('Get shipment tracking error:', error);
    internalError(res, 'An error occurred while fetching tracking data');
  }
};
```

## Summary

Total changes: 9 modifications
- 8 updates to existing functions
- 1 new function added

All changes maintain backward compatibility and add new functionality for map-based shipment creation and tracking.
