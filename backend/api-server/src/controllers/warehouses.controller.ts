import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query, transaction } from '../config/database';
import {
  successResponse,
  notFoundError,
  conflictError,
  forbiddenError,
  internalError,
} from '../utils/response';
import { AuthRequest, UserRole, WarehouseStatus } from '../types';

// Register warehouse
export const registerWarehouse = async (req: Request, res: Response): Promise<void> => {
  try {
    const authReq = req as AuthRequest;
    const user = authReq.user!;
    const { name, address, capacity, contactPerson, operatingHours } = req.body;
    
    // Use msmeId from request body if provided (for admins), otherwise use user's msmeId
    let msmeId = req.body.msmeId;
    
    // For MSME_Seller, always use their own msmeId
    if (user.role === UserRole.MSME_SELLER) {
      msmeId = user.msmeId;
    }
    
    // For Admin/Super_Admin, require msmeId in request body
    if ((user.role === UserRole.ADMIN || user.role === UserRole.SUPER_ADMIN) && !msmeId) {
      forbiddenError(res, 'msmeId is required for admin users');
      return;
    }
    
    // Ensure user has an msmeId
    if (!msmeId) {
      forbiddenError(res, 'User does not have an associated MSME');
      return;
    }
    
    const result = await transaction(async (client) => {
      // Verify MSME exists
      const msmeCheck = await client.query(
        'SELECT msme_id FROM core.msmes WHERE msme_id = $1',
        [msmeId]
      );
      
      if (msmeCheck.rows.length === 0) {
        throw new Error('MSME_NOT_FOUND');
      }
      
      // Check for duplicate warehouse name within MSME
      const duplicateCheck = await client.query(
        'SELECT warehouse_id FROM warehouse.warehouses WHERE msme_id = $1',
        [msmeId]
      );
      
      // Insert warehouse
      const warehouseId = uuidv4();
      await client.query(
        `INSERT INTO warehouse.warehouses 
         (warehouse_id, msme_id, lat, lng, current_stock, reorder_threshold, daily_outflow_rate)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          warehouseId,
          msmeId,
          address.latitude || 0,
          address.longitude || 0,
          0, // initial stock
          100, // default reorder threshold
          10, // default daily outflow
        ]
      );
      
      return {
        warehouseId,
        msmeId,
        name,
        address,
        capacity,
        contactPerson,
        operatingHours,
        status: WarehouseStatus.ACTIVE,
        createdAt: new Date().toISOString(),
      };
    });
    
    successResponse(res, result, [], 201);
  } catch (error: any) {
    console.error('Register warehouse error:', error);
    
    if (error.message === 'MSME_NOT_FOUND') {
      notFoundError(res, 'MSME not found');
      return;
    }
    
    internalError(res, 'An error occurred while registering warehouse');
  }
};

// Get warehouse details
export const getWarehouse = async (req: Request, res: Response): Promise<void> => {
  try {
    const authReq = req as AuthRequest;
    const user = authReq.user!;
    const { warehouseId } = req.params;
    
    const result = await query(
      `SELECT 
         w.warehouse_id, w.msme_id, w.lat, w.lng,
         w.current_stock, w.reorder_threshold, w.daily_outflow_rate,
         m.name as msme_name
       FROM warehouse.warehouses w
       JOIN core.msmes m ON w.msme_id = m.msme_id
       WHERE w.warehouse_id = $1`,
      [warehouseId]
    );
    
    if (result.rows.length === 0) {
      notFoundError(res, 'Warehouse not found');
      return;
    }
    
    const warehouse = result.rows[0];
    
    // Authorization: MSME_Seller can only access their own warehouses
    if (user.role === UserRole.MSME_SELLER && user.msmeId !== warehouse.msme_id) {
      forbiddenError(res, 'Cannot access warehouse of another MSME');
      return;
    }
    
    successResponse(res, {
      warehouseId: warehouse.warehouse_id,
      msmeId: warehouse.msme_id,
      msmeName: warehouse.msme_name,
      latitude: warehouse.lat,
      longitude: warehouse.lng,
      currentStock: warehouse.current_stock,
      reorderThreshold: warehouse.reorder_threshold,
      dailyOutflowRate: warehouse.daily_outflow_rate,
    });
  } catch (error) {
    console.error('Get warehouse error:', error);
    internalError(res, 'An error occurred while fetching warehouse details');
  }
};

// List warehouses with pagination
export const listWarehouses = async (req: Request, res: Response): Promise<void> => {
  try {
    const authReq = req as AuthRequest;
    const user = authReq.user!;
    const { page, limit, msmeId, status, city, state } = req.query;
    
    const pageNum = parseInt(page as string) || 1;
    const limitNum = parseInt(limit as string) || 20;
    const offset = (pageNum - 1) * limitNum;
    
    // Build WHERE clause
    const conditions: string[] = ['1=1'];
    const params: any[] = [];
    let paramIndex = 1;
    
    // Role-based filtering
    if (user.role === UserRole.MSME_SELLER) {
      conditions.push(`w.msme_id = $${paramIndex++}`);
      params.push(user.msmeId);
    } else if (msmeId && (user.role === UserRole.ADMIN || user.role === UserRole.SUPER_ADMIN)) {
      conditions.push(`w.msme_id = $${paramIndex++}`);
      params.push(msmeId);
    }
    
    const whereClause = conditions.join(' AND ');
    
    // Get total count
    const countResult = await query(
      `SELECT COUNT(*) as total
       FROM warehouse.warehouses w
       WHERE ${whereClause}`,
      params
    );
    
    const total = parseInt(countResult.rows[0].total);
    
    // Get paginated results
    const warehousesResult = await query(
      `SELECT 
         w.warehouse_id, w.msme_id, w.lat, w.lng,
         w.current_stock, w.reorder_threshold,
         m.name as msme_name
       FROM warehouse.warehouses w
       JOIN core.msmes m ON w.msme_id = m.msme_id
       WHERE ${whereClause}
       ORDER BY w.warehouse_id
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      [...params, limitNum, offset]
    );
    
    successResponse(res, {
      warehouses: warehousesResult.rows.map(row => ({
        id: row.warehouse_id,
        name: row.msme_name || `Warehouse ${row.warehouse_id.substring(0, 8)}`,
        location: `${row.lat}, ${row.lng}`,
        capacity: row.reorder_threshold * 10, // Estimate capacity from threshold
        current_stock: row.current_stock,
        msme_id: row.msme_id,
        msme_name: row.msme_name,
        latitude: row.lat,
        longitude: row.lng,
      })),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('List warehouses error:', error);
    internalError(res, 'An error occurred while fetching warehouses');
  }
};

// Record stock in
export const recordStockIn = async (req: Request, res: Response): Promise<void> => {
  try {
    const authReq = req as AuthRequest;
    const user = authReq.user!;
    const { warehouseId } = req.params;
    const { productName, quantity, unit, batchNumber, supplierName, receivedDate, expiryDate, notes } = req.body;
    
    const result = await transaction(async (client) => {
      // Check warehouse exists and user has access
      const warehouseCheck = await client.query(
        'SELECT warehouse_id, msme_id, current_stock FROM warehouse.warehouses WHERE warehouse_id = $1',
        [warehouseId]
      );
      
      if (warehouseCheck.rows.length === 0) {
        throw new Error('WAREHOUSE_NOT_FOUND');
      }
      
      const warehouse = warehouseCheck.rows[0];
      
      // Authorization check
      if (user.role === UserRole.MSME_SELLER && user.msmeId !== warehouse.msme_id) {
        throw new Error('FORBIDDEN');
      }
      
      // Update warehouse stock
      await client.query(
        'UPDATE warehouse.warehouses SET current_stock = current_stock + $1 WHERE warehouse_id = $2',
        [quantity, warehouseId]
      );
      
      const stockMovementId = uuidv4();
      
      return {
        stockMovementId,
        warehouseId,
        productName,
        quantity,
        unit,
        movementType: 'stock_in',
        batchNumber,
        supplierName,
        receivedDate,
        expiryDate,
        recordedBy: user.userId,
        recordedAt: new Date().toISOString(),
      };
    });
    
    successResponse(res, result, ['StockInRecorded']);
  } catch (error: any) {
    console.error('Record stock in error:', error);
    
    if (error.message === 'WAREHOUSE_NOT_FOUND') {
      notFoundError(res, 'Warehouse not found');
      return;
    }
    
    if (error.message === 'FORBIDDEN') {
      forbiddenError(res, 'Cannot record stock for warehouse of another MSME');
      return;
    }
    
    internalError(res, 'An error occurred while recording stock in');
  }
};

// Reserve stock for shipment
export const reserveStock = async (req: Request, res: Response): Promise<void> => {
  try {
    const authReq = req as AuthRequest;
    const user = authReq.user!;
    const { warehouseId } = req.params;
    const { shipmentId, items } = req.body;
    
    const result = await transaction(async (client) => {
      // Check warehouse and shipment
      const warehouseCheck = await client.query(
        'SELECT warehouse_id, msme_id, current_stock FROM warehouse.warehouses WHERE warehouse_id = $1',
        [warehouseId]
      );
      
      if (warehouseCheck.rows.length === 0) {
        throw new Error('WAREHOUSE_NOT_FOUND');
      }
      
      const warehouse = warehouseCheck.rows[0];
      
      // Authorization check
      if (user.role === UserRole.MSME_SELLER && user.msmeId !== warehouse.msme_id) {
        throw new Error('FORBIDDEN');
      }
      
      // Check shipment exists
      const shipmentCheck = await client.query(
        'SELECT shipment_id, warehouse_id FROM core.shipments WHERE shipment_id = $1',
        [shipmentId]
      );
      
      if (shipmentCheck.rows.length === 0) {
        throw new Error('SHIPMENT_NOT_FOUND');
      }
      
      if (shipmentCheck.rows[0].warehouse_id !== warehouseId) {
        throw new Error('WAREHOUSE_MISMATCH');
      }
      
      // Calculate total quantity
      const totalQuantity = items.reduce((sum: number, item: any) => sum + item.quantity, 0);
      
      // Check sufficient stock
      if (warehouse.current_stock < totalQuantity) {
        throw new Error('INSUFFICIENT_STOCK');
      }
      
      const reservationId = uuidv4();
      
      return {
        reservationId,
        warehouseId,
        shipmentId,
        items,
        reservedBy: user.userId,
        reservedAt: new Date().toISOString(),
        status: 'reserved',
      };
    });
    
    successResponse(res, result, ['StockReserved']);
  } catch (error: any) {
    console.error('Reserve stock error:', error);
    
    if (error.message === 'WAREHOUSE_NOT_FOUND') {
      notFoundError(res, 'Warehouse not found');
      return;
    }
    
    if (error.message === 'SHIPMENT_NOT_FOUND') {
      notFoundError(res, 'Shipment not found');
      return;
    }
    
    if (error.message === 'WAREHOUSE_MISMATCH') {
      conflictError(res, 'Shipment warehouse does not match');
      return;
    }
    
    if (error.message === 'INSUFFICIENT_STOCK') {
      conflictError(res, 'Insufficient stock available');
      return;
    }
    
    if (error.message === 'FORBIDDEN') {
      forbiddenError(res, 'Cannot reserve stock from warehouse of another MSME');
      return;
    }
    
    internalError(res, 'An error occurred while reserving stock');
  }
};

// Approve stock out
export const approveStockOut = async (req: Request, res: Response): Promise<void> => {
  try {
    const authReq = req as AuthRequest;
    const user = authReq.user!;
    const { warehouseId } = req.params;
    const { shipmentId, reservationId, items, dispatchedDate, notes } = req.body;
    
    const result = await transaction(async (client) => {
      // Check warehouse
      const warehouseCheck = await client.query(
        'SELECT warehouse_id, msme_id, current_stock FROM warehouse.warehouses WHERE warehouse_id = $1',
        [warehouseId]
      );
      
      if (warehouseCheck.rows.length === 0) {
        throw new Error('WAREHOUSE_NOT_FOUND');
      }
      
      const warehouse = warehouseCheck.rows[0];
      
      // Authorization check
      if (user.role === UserRole.MSME_SELLER && user.msmeId !== warehouse.msme_id) {
        throw new Error('FORBIDDEN');
      }
      
      // Calculate total quantity
      const totalQuantity = items.reduce((sum: number, item: any) => sum + item.quantity, 0);
      
      // Check sufficient stock
      if (warehouse.current_stock < totalQuantity) {
        throw new Error('INSUFFICIENT_STOCK');
      }
      
      // Update warehouse stock
      await client.query(
        'UPDATE warehouse.warehouses SET current_stock = current_stock - $1 WHERE warehouse_id = $2',
        [totalQuantity, warehouseId]
      );
      
      const stockMovementId = uuidv4();
      
      return {
        stockMovementId,
        warehouseId,
        shipmentId,
        items,
        movementType: 'stock_out',
        dispatchedDate,
        approvedBy: user.userId,
        approvedAt: new Date().toISOString(),
      };
    });
    
    successResponse(res, result, ['StockOutApproved']);
  } catch (error: any) {
    console.error('Approve stock out error:', error);
    
    if (error.message === 'WAREHOUSE_NOT_FOUND') {
      notFoundError(res, 'Warehouse not found');
      return;
    }
    
    if (error.message === 'INSUFFICIENT_STOCK') {
      conflictError(res, 'Insufficient stock available');
      return;
    }
    
    if (error.message === 'FORBIDDEN') {
      forbiddenError(res, 'Cannot approve stock out from warehouse of another MSME');
      return;
    }
    
    internalError(res, 'An error occurred while approving stock out');
  }
};

// Update warehouse
export const updateWarehouse = async (req: Request, res: Response): Promise<void> => {
  try {
    const authReq = req as AuthRequest;
    const user = authReq.user!;
    const { warehouseId } = req.params;
    const { name, address, capacity, contactPerson, operatingHours } = req.body;
    
    const result = await transaction(async (client) => {
      // Check warehouse exists
      const warehouseCheck = await client.query(
        'SELECT warehouse_id, msme_id FROM warehouse.warehouses WHERE warehouse_id = $1',
        [warehouseId]
      );
      
      if (warehouseCheck.rows.length === 0) {
        throw new Error('WAREHOUSE_NOT_FOUND');
      }
      
      const warehouse = warehouseCheck.rows[0];
      
      // Authorization check
      if (user.role === UserRole.MSME_SELLER && user.msmeId !== warehouse.msme_id) {
        throw new Error('FORBIDDEN');
      }
      
      // Update warehouse
      await client.query(
        `UPDATE warehouse.warehouses 
         SET lat = COALESCE($1, lat),
             lng = COALESCE($2, lng)
         WHERE warehouse_id = $3`,
        [
          address?.latitude,
          address?.longitude,
          warehouseId
        ]
      );
      
      return {
        warehouseId,
        name,
        address,
        capacity,
        contactPerson,
        operatingHours,
        updatedAt: new Date().toISOString(),
      };
    });
    
    successResponse(res, result, ['WarehouseUpdated']);
  } catch (error: any) {
    console.error('Update warehouse error:', error);
    
    if (error.message === 'WAREHOUSE_NOT_FOUND') {
      notFoundError(res, 'Warehouse not found');
      return;
    }
    
    if (error.message === 'FORBIDDEN') {
      forbiddenError(res, 'Cannot update warehouse of another MSME');
      return;
    }
    
    internalError(res, 'An error occurred while updating warehouse');
  }
};
