import { Request, Response } from 'express';
import { query } from '../config/database';
import { successResponse, errorResponse } from '../utils/response';

export const getDashboardStats = async (req: Request, res: Response) => {
  try {
    // Get shipment stats - using delivery_status column (UPPERCASE values in DB)
    const shipmentStats = await query(`
      SELECT 
        COUNT(*) as total_shipments,
        COUNT(*) FILTER (WHERE delivery_status NOT IN ('DELIVERED', 'CANCELLED')) as active_shipments,
        COUNT(*) FILTER (WHERE delivery_status = 'DELIVERED' AND DATE(actual_eta) = CURRENT_DATE) as delivered_today,
        COUNT(*) FILTER (WHERE delivery_status IN ('PENDING', 'DELAYED')) as pending_shipments
      FROM core.shipments
    `);

    // Get vehicle stats - no status column, just count all
    const vehicleStats = await query(`
      SELECT 
        COUNT(*) as total_vehicles,
        COUNT(*) as available_vehicles
      FROM core.vehicles
    `);

    // Get driver stats - no status column, just count all
    const driverStats = await query(`
      SELECT 
        COUNT(*) as total_drivers,
        COUNT(*) as available_drivers
      FROM core.drivers
    `);

    const stats = {
      totalShipments: parseInt(shipmentStats.rows[0].total_shipments) || 0,
      activeShipments: parseInt(shipmentStats.rows[0].active_shipments) || 0,
      deliveredToday: parseInt(shipmentStats.rows[0].delivered_today) || 0,
      pendingShipments: parseInt(shipmentStats.rows[0].pending_shipments) || 0,
      totalVehicles: parseInt(vehicleStats.rows[0].total_vehicles) || 0,
      availableVehicles: parseInt(vehicleStats.rows[0].available_vehicles) || 0,
      totalDrivers: parseInt(driverStats.rows[0].total_drivers) || 0,
      availableDrivers: parseInt(driverStats.rows[0].available_drivers) || 0,
    };

    successResponse(res, stats);
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    errorResponse(res, 'DATABASE_ERROR', 'Failed to fetch dashboard stats', 500);
  }
};
