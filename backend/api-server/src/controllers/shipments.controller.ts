import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query, transaction } from '../config/database';
import {
  successResponse,
  badRequestError,
  notFoundError,
  conflictError,
  forbiddenError,
  internalError,
} from '../utils/response';
import { AuthRequest, UserRole, ShipmentStatus } from '../types';
import { cacheService } from '../services/cache.service';

// Create shipment
export const createShipment = async (req: Request, res: Response): Promise<void> => {
  try {
    const authReq = req as AuthRequest;
    const user = authReq.user!;
    const { msmeId, warehouseId, buyerMsmeId, deliveryAddress, items, priority, notes } = req.body;
    
    // Authorization: MSME_Seller can only create shipments for their own MSME
    if (user.role === UserRole.MSME_SELLER && user.msmeId !== msmeId) {
      forbiddenError(res, 'Cannot create shipment for another MSME');
      return;
    }
    
    // Use transaction for atomicity
    const result = await transaction(async (client) => {
      // Verify warehouse belongs to seller MSME
      const warehouseCheck = await client.query(
        'SELECT warehouse_id FROM warehouse.warehouses WHERE warehouse_id = $1 AND msme_id = $2',
        [warehouseId, msmeId]
      );
      
      if (warehouseCheck.rows.length === 0) {
        throw new Error('WAREHOUSE_NOT_FOUND');
      }
      
      // Verify buyer MSME exists
      const buyerCheck = await client.query(
        'SELECT msme_id FROM core.msmes WHERE msme_id = $1',
        [buyerMsmeId]
      );
      
      if (buyerCheck.rows.length === 0) {
        throw new Error('BUYER_NOT_FOUND');
      }
      
      // Create shipment
      const shipmentId = uuidv4();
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
      
      // Insert shipment items
      for (const item of items) {
        await client.query(
          `INSERT INTO core.shipment_items 
           (item_id, shipment_id, product_name, quantity, unit)
           VALUES ($1, $2, $3, $4, $5)`,
          [uuidv4(), shipmentId, item.productName, item.quantity, item.unit]
        );
      }
      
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
    });
    
    // Invalidate caches
    await cacheService.invalidateDashboardStats(user.userId);
    await cacheService.invalidateShipmentLists(user.userId);
    
    successResponse(res, result, ['ShipmentCreated'], 201);
  } catch (error: any) {
    console.error('Create shipment error:', error);
    
    if (error.message === 'WAREHOUSE_NOT_FOUND') {
      notFoundError(res, 'Warehouse not found or does not belong to seller MSME');
      return;
    }
    
    if (error.message === 'BUYER_NOT_FOUND') {
      notFoundError(res, 'Buyer MSME not found');
      return;
    }
    
    internalError(res, 'An error occurred while creating shipment');
  }
};

// Assign driver to shipment
export const assignDriver = async (req: Request, res: Response): Promise<void> => {
  try {
    const { shipmentId } = req.params;
    const { driverId, vehicleId, estimatedDeliveryDate } = req.body;
    
    const result = await transaction(async (client) => {
      // Check shipment exists and is in 'created' status
      const shipmentCheck = await client.query(
        'SELECT shipment_id, delivery_status FROM core.shipments WHERE shipment_id = $1',
        [shipmentId]
      );
      
      if (shipmentCheck.rows.length === 0) {
        throw new Error('SHIPMENT_NOT_FOUND');
      }
      
      if (shipmentCheck.rows[0].delivery_status !== ShipmentStatus.CREATED) {
        throw new Error('INVALID_STATUS');
      }
      
      // Check driver exists and is available
      const driverCheck = await client.query(
        'SELECT driver_id, vehicle_id FROM core.drivers WHERE driver_id = $1',
        [driverId]
      );
      
      if (driverCheck.rows.length === 0) {
        throw new Error('DRIVER_NOT_FOUND');
      }
      
      // Check vehicle exists
      const vehicleCheck = await client.query(
        'SELECT vehicle_id FROM core.vehicles WHERE vehicle_id = $1',
        [vehicleId]
      );
      
      if (vehicleCheck.rows.length === 0) {
        throw new Error('VEHICLE_NOT_FOUND');
      }
      
      // Check driver not assigned to another active shipment
      const activeShipmentCheck = await client.query(
        `SELECT shipment_id FROM core.shipments 
         WHERE driver_id = $1 
         AND delivery_status IN ('assigned', 'route_assigned', 'in_transit')`,
        [driverId]
      );
      
      if (activeShipmentCheck.rows.length > 0) {
        throw new Error('DRIVER_BUSY');
      }
      
      // Update shipment
      const updateResult = await client.query(
        `UPDATE core.shipments 
         SET driver_id = $1, vehicle_id = $2, delivery_status = $3, 
             planned_eta = $4
         WHERE shipment_id = $5
         RETURNING shipment_id, driver_id, vehicle_id, delivery_status, planned_eta`,
        [
          driverId,
          vehicleId,
          ShipmentStatus.ASSIGNED,
          estimatedDeliveryDate || null,
          shipmentId
        ]
      );
      
      return {
        shipmentId: updateResult.rows[0].shipment_id,
        driverId: updateResult.rows[0].driver_id,
        vehicleId: updateResult.rows[0].vehicle_id,
        status: updateResult.rows[0].delivery_status,
        assignedAt: new Date().toISOString(),
        estimatedDeliveryDate: updateResult.rows[0].planned_eta,
      };
    });
    
    // Invalidate caches
    const authReq = req as AuthRequest;
    const user = authReq.user!;
    await cacheService.invalidateDashboardStats(user.userId);
    await cacheService.invalidateShipmentLists(user.userId);
    
    successResponse(res, result, ['DriverAssigned']);
  } catch (error: any) {
    console.error('Assign driver error:', error);
    
    if (error.message === 'SHIPMENT_NOT_FOUND') {
      notFoundError(res, 'Shipment not found');
      return;
    }
    
    if (error.message === 'INVALID_STATUS') {
      conflictError(res, 'Shipment must be in created status');
      return;
    }
    
    if (error.message === 'DRIVER_NOT_FOUND') {
      notFoundError(res, 'Driver not found');
      return;
    }
    
    if (error.message === 'VEHICLE_NOT_FOUND') {
      notFoundError(res, 'Vehicle not found');
      return;
    }
    
    if (error.message === 'DRIVER_BUSY') {
      conflictError(res, 'Driver already assigned to another active shipment');
      return;
    }
    
    internalError(res, 'An error occurred while assigning driver');
  }
};

// Get shipment details
export const getShipment = async (req: Request, res: Response): Promise<void> => {
  try {
    const authReq = req as AuthRequest;
    const user = authReq.user!;
    const { shipmentId } = req.params;
    
    // Optimized query with JOIN to get all data in one query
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
    
    if (result.rows.length === 0) {
      notFoundError(res, 'Shipment not found');
      return;
    }
    
    const shipment = result.rows[0];
    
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
  } catch (error) {
    console.error('Get shipment error:', error);
    internalError(res, 'An error occurred while fetching shipment');
  }
};

// List shipments with pagination
export const listShipments = async (req: Request, res: Response): Promise<void> => {
  try {
    const authReq = req as AuthRequest;
    const user = authReq.user!;
    const { page, limit, status, msmeId, buyerMsmeId, driverId, priority } = req.query;
    
    const pageNum = parseInt(page as string) || 1;
    const limitNum = parseInt(limit as string) || 20;
    const offset = (pageNum - 1) * limitNum;
    
    // Build WHERE clause based on filters and user role
    const conditions: string[] = ['1=1'];
    const params: any[] = [];
    let paramIndex = 1;
    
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
    
    // Additional filters
    if (status) {
      conditions.push(`s.delivery_status = $${paramIndex++}`);
      params.push(status);
    }
    
    if (msmeId && (user.role === UserRole.ADMIN || user.role === UserRole.SUPER_ADMIN)) {
      conditions.push(`w.msme_id = $${paramIndex++}`);
      params.push(msmeId);
    }
    
    if (driverId && (user.role === UserRole.ADMIN || user.role === UserRole.SUPER_ADMIN)) {
      conditions.push(`s.driver_id = $${paramIndex++}`);
      params.push(driverId);
    }
    
    if (priority) {
      conditions.push(`s.priority = $${paramIndex++}`);
      params.push(priority);
    }
    
    const whereClause = conditions.join(' AND ');
    
    // Get total count
    const countResult = await query(
      `SELECT COUNT(*) as total
       FROM core.shipments s
       JOIN warehouse.warehouses w ON s.warehouse_id = w.warehouse_id
       WHERE ${whereClause}`,
      params
    );
    
    const total = parseInt(countResult.rows[0].total);
    
    // Get paginated results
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
    
    successResponse(res, {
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
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('List shipments error:', error);
    internalError(res, 'An error occurred while fetching shipments');
  }
};

// Complete delivery
export const completeDelivery = async (req: Request, res: Response): Promise<void> => {
  try {
    const authReq = req as AuthRequest;
    const user = authReq.user!;
    const { shipmentId } = req.params;
    const { deliveredAt, proofOfDelivery, actualLocation } = req.body;
    
    const result = await transaction(async (client) => {
      // Check shipment exists and driver is assigned
      const shipmentCheck = await client.query(
        'SELECT shipment_id, driver_id, delivery_status FROM core.shipments WHERE shipment_id = $1',
        [shipmentId]
      );
      
      if (shipmentCheck.rows.length === 0) {
        throw new Error('SHIPMENT_NOT_FOUND');
      }
      
      const shipment = shipmentCheck.rows[0];
      
      // Only assigned driver can complete delivery
      if (user.driverId !== shipment.driver_id) {
        throw new Error('FORBIDDEN');
      }
      
      if (shipment.delivery_status !== ShipmentStatus.IN_TRANSIT) {
        throw new Error('INVALID_STATUS');
      }
      
      // Update shipment status
      await client.query(
        `UPDATE core.shipments 
         SET delivery_status = $1, actual_eta = $2
         WHERE shipment_id = $3`,
        [ShipmentStatus.DELIVERED, deliveredAt, shipmentId]
      );
      
      return {
        shipmentId,
        status: ShipmentStatus.DELIVERED,
        deliveredAt,
        proofOfDelivery,
        actualLocation,
      };
    });
    
    // Invalidate caches
    await cacheService.invalidateDashboardStats(user.userId);
    await cacheService.invalidateShipmentLists(user.userId);
    
    successResponse(res, result, ['DeliveryCompleted']);
  } catch (error: any) {
    console.error('Complete delivery error:', error);
    
    if (error.message === 'SHIPMENT_NOT_FOUND') {
      notFoundError(res, 'Shipment not found');
      return;
    }
    
    if (error.message === 'FORBIDDEN') {
      forbiddenError(res, 'Can only complete delivery for your assigned shipments');
      return;
    }
    
    if (error.message === 'INVALID_STATUS') {
      conflictError(res, 'Shipment must be in transit to complete delivery');
      return;
    }
    
    internalError(res, 'An error occurred while completing delivery');
  }
};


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
