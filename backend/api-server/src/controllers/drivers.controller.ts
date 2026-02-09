import { Request, Response } from 'express';
import { query } from '../config/database';
import {
  successResponse,
  notFoundError,
  forbiddenError,
  internalError,
} from '../utils/response';
import { AuthRequest, UserRole } from '../types';

// Get driver details
export const getDriver = async (req: Request, res: Response): Promise<void> => {
  try {
    const authReq = req as AuthRequest;
    const user = authReq.user!;
    const { driverId } = req.params;
    
    // Authorization: Driver can only access their own profile
    if (user.role === UserRole.DRIVER && user.driverId !== driverId) {
      forbiddenError(res, 'Cannot access another driver\'s profile');
      return;
    }
    
    // Optimized query with JOIN to get driver and vehicle info
    const result = await query(
      `SELECT 
         d.driver_id, d.vehicle_id, d.experience_level, d.avg_speed_kmph,
         d.shift_start_time, d.reliability_score,
         v.type as vehicle_type, v.capacity_kg,
         u.name, u.email,
         COUNT(CASE WHEN s.delivery_status = 'delivered' THEN 1 END) as successful_deliveries,
         COUNT(CASE WHEN s.delivery_status = 'failed' THEN 1 END) as failed_deliveries,
         COUNT(s.shipment_id) as total_deliveries
       FROM core.drivers d
       LEFT JOIN core.vehicles v ON d.vehicle_id = v.vehicle_id
       LEFT JOIN core.users u ON u.driver_id = d.driver_id
       LEFT JOIN core.shipments s ON s.driver_id = d.driver_id
       WHERE d.driver_id = $1
       GROUP BY d.driver_id, d.vehicle_id, d.experience_level, d.avg_speed_kmph,
                d.shift_start_time, d.reliability_score, v.type, v.capacity_kg,
                u.name, u.email`,
      [driverId]
    );
    
    if (result.rows.length === 0) {
      notFoundError(res, 'Driver not found');
      return;
    }
    
    const driver = result.rows[0];
    
    successResponse(res, {
      driverId: driver.driver_id,
      name: driver.name,
      email: driver.email,
      vehicleId: driver.vehicle_id,
      vehicleType: driver.vehicle_type,
      experienceLevel: driver.experience_level,
      avgSpeedKmph: driver.avg_speed_kmph,
      shiftStartTime: driver.shift_start_time,
      reliabilityScore: driver.reliability_score,
      totalDeliveries: parseInt(driver.total_deliveries),
      successfulDeliveries: parseInt(driver.successful_deliveries),
      failedDeliveries: parseInt(driver.failed_deliveries),
    });
  } catch (error) {
    console.error('Get driver error:', error);
    internalError(res, 'An error occurred while fetching driver details');
  }
};

// List drivers with pagination
export const listDrivers = async (req: Request, res: Response): Promise<void> => {
  try {
    const { page, limit, status, city, state, vehicleId, licenseType } = req.query;
    
    const pageNum = parseInt(page as string) || 1;
    const limitNum = parseInt(limit as string) || 20;
    const offset = (pageNum - 1) * limitNum;
    
    // Build WHERE clause
    const conditions: string[] = ['1=1'];
    const params: any[] = [];
    let paramIndex = 1;
    
    if (vehicleId) {
      conditions.push(`d.vehicle_id = $${paramIndex++}`);
      params.push(vehicleId);
    }
    
    const whereClause = conditions.join(' AND ');
    
    // Get total count
    const countResult = await query(
      `SELECT COUNT(*) as total
       FROM core.drivers d
       WHERE ${whereClause}`,
      params
    );
    
    const total = parseInt(countResult.rows[0].total);
    
    // Get paginated results
    const driversResult = await query(
      `SELECT 
         d.driver_id, d.vehicle_id, d.experience_level, d.reliability_score,
         u.name, u.email,
         v.type as vehicle_type
       FROM core.drivers d
       LEFT JOIN core.vehicles v ON d.vehicle_id = v.vehicle_id
       LEFT JOIN core.users u ON u.driver_id = d.driver_id
       WHERE ${whereClause}
       ORDER BY d.reliability_score DESC
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      [...params, limitNum, offset]
    );
    
    successResponse(res, {
      drivers: driversResult.rows.map(row => ({
        id: row.driver_id,
        name: row.name,
        license_number: row.driver_id, // Using driver_id as license for now
        phone: row.email || 'N/A', // Using email as placeholder
        status: 'available', // Default status since not in DB
        email: row.email,
        vehicle_id: row.vehicle_id,
        vehicle_type: row.vehicle_type,
        experience_level: row.experience_level,
        reliability_score: row.reliability_score,
      })),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('List drivers error:', error);
    internalError(res, 'An error occurred while fetching drivers');
  }
};

// Get available drivers
export const getAvailableDrivers = async (req: Request, res: Response): Promise<void> => {
  try {
    // Get drivers not assigned to active shipments
    const result = await query(
      `SELECT 
         d.driver_id, d.vehicle_id, d.experience_level, d.reliability_score,
         u.name, u.email,
         v.type as vehicle_type, v.capacity_kg,
         COUNT(s.shipment_id) as total_deliveries
       FROM core.drivers d
       LEFT JOIN core.vehicles v ON d.vehicle_id = v.vehicle_id
       LEFT JOIN core.users u ON u.driver_id = d.driver_id
       LEFT JOIN core.shipments s ON s.driver_id = d.driver_id AND s.delivery_status = 'delivered'
       WHERE d.driver_id NOT IN (
         SELECT driver_id FROM core.shipments 
         WHERE delivery_status IN ('assigned', 'route_assigned', 'in_transit')
         AND driver_id IS NOT NULL
       )
       AND d.vehicle_id IS NOT NULL
       GROUP BY d.driver_id, d.vehicle_id, d.experience_level, d.reliability_score,
                u.name, u.email, v.type, v.capacity_kg
       ORDER BY d.reliability_score DESC
       LIMIT 50`
    );
    
    successResponse(res, {
      drivers: result.rows.map(row => ({
        driverId: row.driver_id,
        name: row.name,
        email: row.email,
        vehicleId: row.vehicle_id,
        vehicleType: row.vehicle_type,
        vehicleCapacityKg: row.capacity_kg,
        experienceLevel: row.experience_level,
        reliabilityScore: row.reliability_score,
        totalDeliveries: parseInt(row.total_deliveries),
      })),
    });
  } catch (error) {
    console.error('Get available drivers error:', error);
    internalError(res, 'An error occurred while fetching available drivers');
  }
};

// Get driver's current shipment
export const getCurrentShipment = async (req: Request, res: Response): Promise<void> => {
  try {
    const authReq = req as AuthRequest;
    const user = authReq.user!;
    const { driverId } = req.params;
    
    // Authorization: Driver can only access their own shipment
    if (user.role === UserRole.DRIVER && user.driverId !== driverId) {
      forbiddenError(res, 'Cannot access another driver\'s shipment');
      return;
    }
    
    const result = await query(
      `SELECT 
         s.shipment_id, s.delivery_status, s.planned_eta,
         s.planned_dispatch_time as assigned_at,
         json_agg(
           json_build_object(
             'productName', si.product_name,
             'quantity', si.quantity,
             'unit', si.unit
           )
         ) as items
       FROM core.shipments s
       LEFT JOIN core.shipment_items si ON s.shipment_id = si.shipment_id
       WHERE s.driver_id = $1 
       AND s.delivery_status IN ('assigned', 'route_assigned', 'in_transit')
       GROUP BY s.shipment_id, s.delivery_status, s.planned_eta, s.planned_dispatch_time
       LIMIT 1`,
      [driverId]
    );
    
    if (result.rows.length === 0) {
      notFoundError(res, 'No active shipment assigned');
      return;
    }
    
    const shipment = result.rows[0];
    
    successResponse(res, {
      shipmentId: shipment.shipment_id,
      status: shipment.delivery_status,
      items: shipment.items,
      estimatedDeliveryDate: shipment.planned_eta,
      assignedAt: shipment.assigned_at,
    });
  } catch (error) {
    console.error('Get current shipment error:', error);
    internalError(res, 'An error occurred while fetching current shipment');
  }
};
