import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query, transaction } from '../config/database';
import {
  successResponse,
  badRequestError,
  notFoundError,
  conflictError,
  internalError,
} from '../utils/response';
import { VehicleStatus, AuthRequest } from '../types';
import { cacheService } from '../services/cache.service';

// Register vehicle
export const registerVehicle = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      vehicleNumber,
      vehicleType,
      make,
      model,
      year,
      capacity,
      registrationExpiry,
      insuranceExpiry,
      pucExpiry,
      fuelType,
      driverId,
    } = req.body;
    
    const result = await transaction(async (client) => {
      // Check if vehicle number already exists
      const existingVehicle = await client.query(
        'SELECT vehicle_id FROM core.vehicles WHERE vehicle_id = $1',
        [vehicleNumber]
      );
      
      if (existingVehicle.rows.length > 0) {
        throw new Error('VEHICLE_EXISTS');
      }
      
      // If driverId provided, verify driver exists
      if (driverId) {
        const driverCheck = await client.query(
          'SELECT driver_id FROM core.drivers WHERE driver_id = $1',
          [driverId]
        );
        
        if (driverCheck.rows.length === 0) {
          throw new Error('DRIVER_NOT_FOUND');
        }
      }
      
      // Insert vehicle
      const vehicleId = uuidv4();
      await client.query(
        `INSERT INTO core.vehicles 
         (vehicle_id, type, capacity_kg, height_limit_m, fuel_type)
         VALUES ($1, $2, $3, $4, $5)`,
        [vehicleId, vehicleType, capacity.weight, capacity.volume || null, fuelType || null]
      );
      
      // Update driver if provided
      if (driverId) {
        await client.query(
          'UPDATE core.drivers SET vehicle_id = $1 WHERE driver_id = $2',
          [vehicleId, driverId]
        );
      }
      
      return {
        vehicleId,
        vehicleNumber,
        vehicleType,
        make,
        model,
        year,
        capacity,
        registrationExpiry,
        insuranceExpiry,
        pucExpiry,
        fuelType,
        driverId,
        status: VehicleStatus.AVAILABLE,
        createdAt: new Date().toISOString(),
      };
    });
    
    // Invalidate caches
    const authReq = req as AuthRequest;
    const user = authReq.user!;
    const msmeId = user.msmeId || 'default';
    await cacheService.invalidateVehicleLists(msmeId);
    await cacheService.invalidateDashboardStats(user.userId);
    
    successResponse(res, result, [], 201);
  } catch (error: any) {
    console.error('Register vehicle error:', error);
    
    if (error.message === 'VEHICLE_EXISTS') {
      conflictError(res, 'Vehicle number already exists');
      return;
    }
    
    if (error.message === 'DRIVER_NOT_FOUND') {
      notFoundError(res, 'Driver not found');
      return;
    }
    
    internalError(res, 'An error occurred while registering vehicle');
  }
};

// Get vehicle details
export const getVehicle = async (req: Request, res: Response): Promise<void> => {
  try {
    const { vehicleId } = req.params;
    
    const result = await query(
      `SELECT DISTINCT ON (v.vehicle_id) v.vehicle_id, v.type, v.capacity_kg, v.height_limit_m, v.fuel_type,
         d.driver_id,
         u.name as driver_name,
         COUNT(CASE WHEN s.delivery_status = 'delivered' THEN 1 END) as total_deliveries
       FROM core.vehicles v
       LEFT JOIN core.drivers d ON v.vehicle_id = d.vehicle_id
       LEFT JOIN core.users u ON u.driver_id = d.driver_id
       LEFT JOIN core.shipments s ON s.vehicle_id = v.vehicle_id
       WHERE v.vehicle_id = $1
       GROUP BY v.vehicle_id, v.type, v.capacity_kg, v.height_limit_m, v.fuel_type,
                d.driver_id, u.name`,
      [vehicleId]
    );
    
    if (result.rows.length === 0) {
      notFoundError(res, 'Vehicle not found');
      return;
    }
    
    const vehicle = result.rows[0];
    
    successResponse(res, {
      vehicleId: vehicle.vehicle_id,
      vehicleType: vehicle.type,
      capacityKg: vehicle.capacity_kg,
      heightLimitM: vehicle.height_limit_m,
      fuelType: vehicle.fuel_type,
      driverId: vehicle.driver_id,
      driverName: vehicle.driver_name,
      totalDeliveries: parseInt(vehicle.total_deliveries),
    });
  } catch (error) {
    console.error('Get vehicle error:', error);
    internalError(res, 'An error occurred while fetching vehicle details');
  }
};

// List vehicles with pagination
export const listVehicles = async (req: Request, res: Response): Promise<void> => {
  try {
    const { page, limit, status, vehicleType, driverId, make } = req.query;
    
    const pageNum = parseInt(page as string) || 1;
    const limitNum = parseInt(limit as string) || 20;
    const offset = (pageNum - 1) * limitNum;
    
    // Build WHERE clause
    const conditions: string[] = ['1=1'];
    const params: any[] = [];
    let paramIndex = 1;
    
    if (vehicleType) {
      conditions.push(`v.type = $${paramIndex++}`);
      params.push(vehicleType);
    }
    
    if (driverId) {
      conditions.push(`d.driver_id = $${paramIndex++}`);
      params.push(driverId);
    }
    
    const whereClause = conditions.join(' AND ');
    
    // Get total count
    const countResult = await query(
      `SELECT COUNT(*) as total
       FROM core.vehicles v
       LEFT JOIN core.drivers d ON v.vehicle_id = d.vehicle_id
       WHERE ${whereClause}`,
      params
    );
    
    const total = parseInt(countResult.rows[0].total);
    
    // Get paginated results
    const vehiclesResult = await query(
      `SELECT DISTINCT ON (v.vehicle_id) v.vehicle_id, v.type, v.capacity_kg, v.fuel_type,
         d.driver_id,
         u.name as driver_name
       FROM core.vehicles v
       LEFT JOIN core.drivers d ON v.vehicle_id = d.vehicle_id
       LEFT JOIN core.users u ON u.driver_id = d.driver_id
       WHERE ${whereClause}
       ORDER BY v.vehicle_id, u.user_id LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      [...params, limitNum, offset]
    );
    
    successResponse(res, {
      vehicles: vehiclesResult.rows.map(row => ({
        id: row.vehicle_id,
        registration_number: row.vehicle_id, // Using vehicle_id as registration for now
        type: row.type,
        capacity: row.capacity_kg,
        status: 'available', // Default status since not in DB
        current_location: null,
        fuel_type: row.fuel_type,
        driver_id: row.driver_id,
        driver_name: row.driver_name,
      })),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('List vehicles error:', error);
    internalError(res, 'An error occurred while fetching vehicles');
  }
};

// Get available vehicles
export const getAvailableVehicles = async (req: Request, res: Response): Promise<void> => {
  try {
    const { vehicleType, minCapacity, fuelType } = req.query;
    
    // Build WHERE clause
    const conditions: string[] = ['1=1'];
    const params: any[] = [];
    let paramIndex = 1;
    
    if (vehicleType) {
      conditions.push(`v.type = $${paramIndex++}`);
      params.push(vehicleType);
    }
    
    if (minCapacity) {
      conditions.push(`v.capacity_kg >= $${paramIndex++}`);
      params.push(minCapacity);
    }
    
    if (fuelType) {
      conditions.push(`v.fuel_type = $${paramIndex++}`);
      params.push(fuelType);
    }
    
    const whereClause = conditions.join(' AND ');
    
    // Get vehicles not assigned to active shipments
    const result = await query(
      `SELECT DISTINCT ON (v.vehicle_id) v.vehicle_id, v.type, v.capacity_kg, v.fuel_type,
         d.driver_id,
         u.name as driver_name,
         COUNT(s.shipment_id) as total_deliveries
       FROM core.vehicles v
       LEFT JOIN core.drivers d ON v.vehicle_id = d.vehicle_id
       LEFT JOIN core.users u ON u.driver_id = d.driver_id
       LEFT JOIN core.shipments s ON s.vehicle_id = v.vehicle_id AND s.delivery_status = 'delivered'
       WHERE ${whereClause}
       AND v.vehicle_id NOT IN (
         SELECT vehicle_id FROM core.shipments 
         WHERE delivery_status IN ('assigned', 'route_assigned', 'in_transit')
         AND vehicle_id IS NOT NULL
       )
       AND d.driver_id IS NOT NULL
       GROUP BY v.vehicle_id, v.type, v.capacity_kg, v.fuel_type, d.driver_id, u.name
       ORDER BY v.capacity_kg DESC
       LIMIT 50`,
      params
    );
    
    successResponse(res, {
      vehicles: result.rows.map(row => ({
        vehicleId: row.vehicle_id,
        vehicleType: row.type,
        capacityKg: row.capacity_kg,
        fuelType: row.fuel_type,
        driverId: row.driver_id,
        driverName: row.driver_name,
        totalDeliveries: parseInt(row.total_deliveries),
      })),
    });
  } catch (error) {
    console.error('Get available vehicles error:', error);
    internalError(res, 'An error occurred while fetching available vehicles');
  }
};

// Assign driver to vehicle
export const assignDriverToVehicle = async (req: Request, res: Response): Promise<void> => {
  try {
    const { vehicleId } = req.params;
    const { driverId } = req.body;
    
    const result = await transaction(async (client) => {
      // Check vehicle exists
      const vehicleCheck = await client.query(
        'SELECT vehicle_id FROM core.vehicles WHERE vehicle_id = $1',
        [vehicleId]
      );
      
      if (vehicleCheck.rows.length === 0) {
        throw new Error('VEHICLE_NOT_FOUND');
      }
      
      // Check driver exists
      const driverCheck = await client.query(
        'SELECT driver_id, vehicle_id FROM core.drivers WHERE driver_id = $1',
        [driverId]
      );
      
      if (driverCheck.rows.length === 0) {
        throw new Error('DRIVER_NOT_FOUND');
      }
      
      // Check driver not already assigned to another vehicle
      if (driverCheck.rows[0].vehicle_id && driverCheck.rows[0].vehicle_id !== vehicleId) {
        throw new Error('DRIVER_ALREADY_ASSIGNED');
      }
      
      // Update driver's vehicle
      await client.query(
        'UPDATE core.drivers SET vehicle_id = $1 WHERE driver_id = $2',
        [vehicleId, driverId]
      );
      
      return {
        vehicleId,
        driverId,
        assignedAt: new Date().toISOString(),
      };
    });
    
    successResponse(res, result);
  } catch (error: any) {
    console.error('Assign driver to vehicle error:', error);
    
    if (error.message === 'VEHICLE_NOT_FOUND') {
      notFoundError(res, 'Vehicle not found');
      return;
    }
    
    if (error.message === 'DRIVER_NOT_FOUND') {
      notFoundError(res, 'Driver not found');
      return;
    }
    
    if (error.message === 'DRIVER_ALREADY_ASSIGNED') {
      conflictError(res, 'Driver already assigned to another vehicle');
      return;
    }
    
    internalError(res, 'An error occurred while assigning driver to vehicle');
  }
};
