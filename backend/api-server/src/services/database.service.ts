/**
 * Database Service - Supabase Edition
 * 
 * Provides a unified interface for database operations using Supabase REST API
 * All operations now use Supabase client instead of direct PostgreSQL
 */

import { supabase } from '../config/supabase';

/**
 * Supabase Database Service
 * Handles all database operations through Supabase REST API
 */
export const db = {
  /**
   * Users Operations
   */
  users: {
    async findByEmail(email: string) {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('email', email)
        .maybeSingle(); // Use maybeSingle instead of single to handle no results
      
      if (error) throw error;
      return data;
    },

    async create(userData: any) {
      const { data, error } = await supabase
        .from('users')
        .insert([userData])
        .select()
        .maybeSingle(); // Use maybeSingle
      
      if (error) throw error;
      return data;
    },

    async findById(userId: string) {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle(); // Use maybeSingle
      
      if (error) throw error;
      return data;
    },

    async update(userId: string, updates: any) {
      const { data, error } = await supabase
        .from('users')
        .update(updates)
        .eq('user_id', userId)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },

    async list(filters?: any) {
      let query = supabase.from('users').select('*');
      
      if (filters) {
        Object.keys(filters).forEach(key => {
          query = query.eq(key, filters[key]);
        });
      }
      
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  },

  /**
   * Vehicles Operations
   */
  vehicles: {
    async create(vehicleData: any) {
      const { data, error } = await supabase
        .from('vehicles')
        .insert([vehicleData])
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },

    async findById(vehicleId: string) {
      const { data, error } = await supabase
        .from('vehicles')
        .select('*')
        .eq('vehicle_id', vehicleId)
        .single();
      
      if (error) throw error;
      return data;
    },

    async list(filters?: any) {
      let query = supabase.from('vehicles').select('*');
      
      if (filters) {
        Object.keys(filters).forEach(key => {
          query = query.eq(key, filters[key]);
        });
      }
      
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },

    async update(vehicleId: string, updates: any) {
      const { data, error } = await supabase
        .from('vehicles')
        .update(updates)
        .eq('vehicle_id', vehicleId)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },

    async delete(vehicleId: string) {
      const { error } = await supabase
        .from('vehicles')
        .delete()
        .eq('vehicle_id', vehicleId);
      
      if (error) throw error;
      return true;
    },
  },

  /**
   * Drivers Operations
   */
  drivers: {
    async create(driverData: any) {
      const { data, error } = await supabase
        .from('drivers')
        .insert([driverData])
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },

    async findById(driverId: string) {
      const { data, error } = await supabase
        .from('drivers')
        .select('*')
        .eq('driver_id', driverId)
        .single();
      
      if (error) throw error;
      return data;
    },

    async list(filters?: any) {
      let query = supabase.from('drivers').select('*');
      
      if (filters) {
        Object.keys(filters).forEach(key => {
          query = query.eq(key, filters[key]);
        });
      }
      
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },

    async update(driverId: string, updates: any) {
      const { data, error } = await supabase
        .from('drivers')
        .update(updates)
        .eq('driver_id', driverId)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
  },

  /**
   * Shipments Operations
   */
  shipments: {
    async create(shipmentData: any) {
      const { data, error } = await supabase
        .from('shipments')
        .insert([shipmentData])
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },

    async findById(shipmentId: string) {
      const { data, error } = await supabase
        .from('shipments')
        .select('*')
        .eq('shipment_id', shipmentId)
        .single();
      
      if (error) throw error;
      return data;
    },

    async list(filters?: any) {
      let query = supabase.from('shipments').select('*');
      
      if (filters) {
        Object.keys(filters).forEach(key => {
          query = query.eq(key, filters[key]);
        });
      }
      
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },

    async update(shipmentId: string, updates: any) {
      const { data, error } = await supabase
        .from('shipments')
        .update(updates)
        .eq('shipment_id', shipmentId)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
  },

  /**
   * Warehouses Operations
   */
  warehouses: {
    async create(warehouseData: any) {
      const { data, error } = await supabase
        .schema('warehouse')
        .from('warehouses')
        .insert([warehouseData])
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },

    async findById(warehouseId: string) {
      const { data, error } = await supabase
        .schema('warehouse')
        .from('warehouses')
        .select('*')
        .eq('warehouse_id', warehouseId)
        .single();
      
      if (error) throw error;
      return data;
    },

    async list(filters?: any) {
      let query = supabase.schema('warehouse').from('warehouses').select('*');
      
      if (filters) {
        Object.keys(filters).forEach(key => {
          query = query.eq(key, filters[key]);
        });
      }
      
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },

    async update(warehouseId: string, updates: any) {
      const { data, error } = await supabase
        .schema('warehouse')
        .from('warehouses')
        .update(updates)
        .eq('warehouse_id', warehouseId)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
  },

  /**
   * Generic query helper (for backward compatibility)
   * Converts SQL-like queries to Supabase operations
   */
  async query(text: string, params?: any[]) {
    // This is a compatibility layer for existing code
    // In production, all queries should use the specific methods above
    console.warn('Using legacy query method. Consider migrating to Supabase-specific methods.');
    throw new Error('Direct SQL queries not supported with Supabase REST API. Use specific db methods instead.');
  },

  /**
   * Generic select operation
   */
  async select(table: string, columns = '*', filters?: any) {
    let query = supabase.from(table).select(columns);
    
    if (filters) {
      Object.keys(filters).forEach(key => {
        query = query.eq(key, filters[key]);
      });
    }
    
    const { data, error } = await query;
    if (error) throw error;
    return data;
  },

  /**
   * Generic insert operation
   */
  async insert(table: string, data: any) {
    const { data: result, error } = await supabase
      .from(table)
      .insert([data])
      .select()
      .single();
    
    if (error) throw error;
    return result;
  },

  /**
   * Generic update operation
   */
  async update(table: string, id: string, data: any, idColumn = 'id') {
    const { data: result, error } = await supabase
      .from(table)
      .update(data)
      .eq(idColumn, id)
      .select()
      .single();
    
    if (error) throw error;
    return result;
  },

  /**
   * Generic delete operation
   */
  async delete(table: string, id: string, idColumn = 'id') {
    const { error } = await supabase
      .from(table)
      .delete()
      .eq(idColumn, id);
    
    if (error) throw error;
    return true;
  },
};

export default db;
