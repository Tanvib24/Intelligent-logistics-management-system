/**
 * Alert Service
 * 
 * Handles alert generation based on geofence events
 * 
 * Requirements: 13.1, 13.2, 13.3, 13.5, 13.7
 */

import { pool } from '../config/database';
import { eventBusService, GeofenceEvent } from './eventBus.service';
import { websocketService } from './websocket.service';

// ============================================================================
// Alert Types
// ============================================================================

export type AlertPriority = 'high' | 'medium' | 'low';
export type AlertStatus = 'unacknowledged' | 'acknowledged' | 'resolved';

export interface Alert {
  id: string;
  type: string;
  priority: AlertPriority;
  message: string;
  geofenceEventId: string | null;
  vehicleId: string | null;
  shipmentId: string | null;
  status: AlertStatus;
  createdAt: Date;
  acknowledgedAt: Date | null;
  acknowledgedBy: string | null;
}

export interface CreateAlertData {
  type: string;
  priority: AlertPriority;
  message: string;
  geofenceEventId?: string;
  vehicleId?: string;
  shipmentId?: string;
}

// ============================================================================
// Alert Service
// ============================================================================

export class AlertService {
  
  /**
   * Initialize alert service and subscribe to geofence events
   */
  initialize(): void {
    // Subscribe to geofence entry events
    eventBusService.subscribe('GeofenceEntry', this.handleGeofenceEntry.bind(this));
    
    // Subscribe to geofence exit events
    eventBusService.subscribe('GeofenceExit', this.handleGeofenceExit.bind(this));
    
    console.log('Alert service initialized and subscribed to geofence events');
  }
  
  /**
   * Handle geofence entry event
   * 
   * Requirements:
   * - 13.1: Create high-priority alert for risk_zone entry
   * - 13.3: Create low-priority alert for buyer_location entry
   */
  private async handleGeofenceEntry(event: GeofenceEvent): Promise<void> {
    try {
      const { payload } = event;
      
      let priority: AlertPriority;
      let message: string;
      
      // Determine priority based on geofence type (Requirement 13.1, 13.3)
      switch (payload.geofenceType) {
        case 'risk_zone':
          priority = 'high';
          message = `Vehicle ${payload.vehicleId} entered risk zone: ${payload.geofenceName}`;
          break;
        case 'buyer_location':
          priority = 'low';
          message = `Vehicle ${payload.vehicleId} arrived at buyer location: ${payload.geofenceName}`;
          break;
        case 'warehouse_zone':
          priority = 'low';
          message = `Vehicle ${payload.vehicleId} entered warehouse zone: ${payload.geofenceName}`;
          break;
        case 'custom_zone':
          priority = 'medium';
          message = `Vehicle ${payload.vehicleId} entered zone: ${payload.geofenceName}`;
          break;
        default:
          priority = 'low';
          message = `Vehicle ${payload.vehicleId} entered geofence: ${payload.geofenceName}`;
      }
      
      // Create alert
      await this.createAlert({
        type: 'geofence_entry',
        priority,
        message,
        geofenceEventId: payload.geofenceEventId,
        vehicleId: payload.vehicleId,
        shipmentId: payload.shipmentId || undefined
      });
      
    } catch (error) {
      console.error('Error handling geofence entry event:', error);
    }
  }
  
  /**
   * Handle geofence exit event
   * 
   * Requirement 13.2: Create medium-priority alert for warehouse_zone exit
   */
  private async handleGeofenceExit(event: GeofenceEvent): Promise<void> {
    try {
      const { payload } = event;
      
      let priority: AlertPriority;
      let message: string;
      
      // Determine priority based on geofence type (Requirement 13.2)
      switch (payload.geofenceType) {
        case 'warehouse_zone':
          priority = 'medium';
          message = `Vehicle ${payload.vehicleId} exited warehouse zone: ${payload.geofenceName}`;
          break;
        case 'risk_zone':
          priority = 'medium';
          message = `Vehicle ${payload.vehicleId} exited risk zone: ${payload.geofenceName}`;
          break;
        case 'buyer_location':
          priority = 'low';
          message = `Vehicle ${payload.vehicleId} left buyer location: ${payload.geofenceName}`;
          break;
        case 'custom_zone':
          priority = 'low';
          message = `Vehicle ${payload.vehicleId} exited zone: ${payload.geofenceName}`;
          break;
        default:
          priority = 'low';
          message = `Vehicle ${payload.vehicleId} exited geofence: ${payload.geofenceName}`;
      }
      
      // Create alert
      await this.createAlert({
        type: 'geofence_exit',
        priority,
        message,
        geofenceEventId: payload.geofenceEventId,
        vehicleId: payload.vehicleId,
        shipmentId: payload.shipmentId || undefined
      });
      
    } catch (error) {
      console.error('Error handling geofence exit event:', error);
    }
  }
  
  /**
   * Create a new alert
   * 
   * Requirement 13.5: Store alerts in database
   */
  async createAlert(data: CreateAlertData): Promise<Alert> {
    // First, ensure the alerts table exists
    await this.ensureAlertsTable();
    
    const query = `
      INSERT INTO tracking.alerts (
        type,
        priority,
        message,
        geofence_event_id,
        vehicle_id,
        shipment_id,
        status
      ) VALUES ($1, $2, $3, $4, $5, $6, 'unacknowledged')
      RETURNING 
        id,
        type,
        priority,
        message,
        geofence_event_id,
        vehicle_id,
        shipment_id,
        status,
        created_at,
        acknowledged_at,
        acknowledged_by
    `;
    
    const values = [
      data.type,
      data.priority,
      data.message,
      data.geofenceEventId || null,
      data.vehicleId || null,
      data.shipmentId || null
    ];
    
    const result = await pool.query(query, values);
    const alert = this.mapRowToAlert(result.rows[0]);
    
    // Broadcast alert via WebSocket
    websocketService.broadcastAlert({
      alertId: alert.id,
      type: alert.type,
      priority: alert.priority,
      message: alert.message,
      timestamp: alert.createdAt,
      metadata: {
        geofenceEventId: alert.geofenceEventId,
        vehicleId: alert.vehicleId,
        shipmentId: alert.shipmentId
      }
    });
    
    console.log(`Alert created: ${alert.id} (${alert.priority} priority)`);
    
    return alert;
  }
  
  /**
   * Get unacknowledged alerts
   */
  async getUnacknowledgedAlerts(limit: number = 50): Promise<Alert[]> {
    await this.ensureAlertsTable();
    
    const query = `
      SELECT 
        id,
        type,
        priority,
        message,
        geofence_event_id,
        vehicle_id,
        shipment_id,
        status,
        created_at,
        acknowledged_at,
        acknowledged_by
      FROM tracking.alerts
      WHERE status = 'unacknowledged'
      ORDER BY created_at DESC
      LIMIT $1
    `;
    
    const result = await pool.query(query, [limit]);
    return result.rows.map(row => this.mapRowToAlert(row));
  }
  
  /**
   * Acknowledge an alert
   * 
   * Requirement 13.7: Update alert status on acknowledgment
   */
  async acknowledgeAlert(alertId: string, userId: string): Promise<Alert> {
    const query = `
      UPDATE tracking.alerts
      SET 
        status = 'acknowledged',
        acknowledged_at = CURRENT_TIMESTAMP,
        acknowledged_by = $2
      WHERE id = $1
      RETURNING 
        id,
        type,
        priority,
        message,
        geofence_event_id,
        vehicle_id,
        shipment_id,
        status,
        created_at,
        acknowledged_at,
        acknowledged_by
    `;
    
    const result = await pool.query(query, [alertId, userId]);
    
    if (result.rows.length === 0) {
      throw new Error(`Alert not found: ${alertId}`);
    }
    
    return this.mapRowToAlert(result.rows[0]);
  }
  
  /**
   * Ensure alerts table exists (create if not exists)
   */
  private async ensureAlertsTable(): Promise<void> {
    const query = `
      CREATE TABLE IF NOT EXISTS tracking.alerts (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        type VARCHAR(50) NOT NULL,
        priority VARCHAR(20) NOT NULL CHECK (priority IN ('high', 'medium', 'low')),
        message TEXT NOT NULL,
        geofence_event_id UUID REFERENCES tracking.geofence_events(id),
        vehicle_id UUID REFERENCES core.vehicles(id),
        shipment_id UUID REFERENCES core.shipments(id),
        status VARCHAR(20) NOT NULL DEFAULT 'unacknowledged' CHECK (status IN ('unacknowledged', 'acknowledged', 'resolved')),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        acknowledged_at TIMESTAMP WITH TIME ZONE,
        acknowledged_by UUID REFERENCES auth.users(id)
      );
      
      CREATE INDEX IF NOT EXISTS idx_alerts_status ON tracking.alerts(status);
      CREATE INDEX IF NOT EXISTS idx_alerts_priority ON tracking.alerts(priority);
      CREATE INDEX IF NOT EXISTS idx_alerts_created_at ON tracking.alerts(created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_alerts_vehicle_id ON tracking.alerts(vehicle_id);
      CREATE INDEX IF NOT EXISTS idx_alerts_shipment_id ON tracking.alerts(shipment_id);
    `;
    
    await pool.query(query);
  }
  
  /**
   * Map database row to Alert object
   */
  private mapRowToAlert(row: any): Alert {
    return {
      id: row.id,
      type: row.type,
      priority: row.priority,
      message: row.message,
      geofenceEventId: row.geofence_event_id,
      vehicleId: row.vehicle_id,
      shipmentId: row.shipment_id,
      status: row.status,
      createdAt: row.created_at,
      acknowledgedAt: row.acknowledged_at,
      acknowledgedBy: row.acknowledged_by
    };
  }
}

// Export singleton instance
export const alertService = new AlertService();
