/**
 * Event Bus Service
 * 
 * Publishes geofence events to the event bus for monitoring agent processing
 * 
 * Requirements: 4.7, 13.4
 */

import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';

// ============================================================================
// Event Types
// ============================================================================

export interface GeofenceEntryEvent {
  eventId: string;
  eventType: 'GeofenceEntry';
  timestamp: string;
  actor: {
    userId: string;
    role: string;
  };
  payload: {
    geofenceEventId: string;
    geofenceId: string;
    geofenceName: string;
    geofenceType: 'warehouse_zone' | 'buyer_location' | 'risk_zone' | 'custom_zone';
    vehicleId: string;
    shipmentId: string | null;
    location: {
      latitude: number;
      longitude: number;
    };
    timestamp: string;
  };
}

export interface GeofenceExitEvent {
  eventId: string;
  eventType: 'GeofenceExit';
  timestamp: string;
  actor: {
    userId: string;
    role: string;
  };
  payload: {
    geofenceEventId: string;
    geofenceId: string;
    geofenceName: string;
    geofenceType: 'warehouse_zone' | 'buyer_location' | 'risk_zone' | 'custom_zone';
    vehicleId: string;
    shipmentId: string | null;
    location: {
      latitude: number;
      longitude: number;
    };
    timestamp: string;
  };
}

export type GeofenceEvent = GeofenceEntryEvent | GeofenceExitEvent;

// ============================================================================
// Event Bus Service
// ============================================================================

class EventBusService extends EventEmitter {
  private static instance: EventBusService;

  private constructor() {
    super();
    this.setMaxListeners(100); // Allow many subscribers
  }

  public static getInstance(): EventBusService {
    if (!EventBusService.instance) {
      EventBusService.instance = new EventBusService();
    }
    return EventBusService.instance;
  }

  /**
   * Publish geofence entry event
   * 
   * Requirement 4.7: Publish geofence events to event bus
   */
  publishGeofenceEntry(data: {
    geofenceEventId: string;
    geofenceId: string;
    geofenceName: string;
    geofenceType: 'warehouse_zone' | 'buyer_location' | 'risk_zone' | 'custom_zone';
    vehicleId: string;
    shipmentId: string | null;
    location: {
      latitude: number;
      longitude: number;
    };
    timestamp: Date;
  }): void {
    const event: GeofenceEntryEvent = {
      eventId: uuidv4(),
      eventType: 'GeofenceEntry',
      timestamp: new Date().toISOString(),
      actor: {
        userId: 'system',
        role: 'System'
      },
      payload: {
        ...data,
        timestamp: data.timestamp.toISOString()
      }
    };

    console.log(`[EventBus] Publishing GeofenceEntry event: ${event.eventId}`);
    
    // Emit to specific event type subscribers
    this.emit('GeofenceEntry', event);
    
    // Emit to universal subscribers (e.g., Audit Agent)
    this.emit('*', event);
  }

  /**
   * Publish geofence exit event
   * 
   * Requirement 4.7: Publish geofence events to event bus
   */
  publishGeofenceExit(data: {
    geofenceEventId: string;
    geofenceId: string;
    geofenceName: string;
    geofenceType: 'warehouse_zone' | 'buyer_location' | 'risk_zone' | 'custom_zone';
    vehicleId: string;
    shipmentId: string | null;
    location: {
      latitude: number;
      longitude: number;
    };
    timestamp: Date;
  }): void {
    const event: GeofenceExitEvent = {
      eventId: uuidv4(),
      eventType: 'GeofenceExit',
      timestamp: new Date().toISOString(),
      actor: {
        userId: 'system',
        role: 'System'
      },
      payload: {
        ...data,
        timestamp: data.timestamp.toISOString()
      }
    };

    console.log(`[EventBus] Publishing GeofenceExit event: ${event.eventId}`);
    
    // Emit to specific event type subscribers
    this.emit('GeofenceExit', event);
    
    // Emit to universal subscribers (e.g., Audit Agent)
    this.emit('*', event);
  }

  /**
   * Subscribe to specific event type
   */
  subscribe(eventType: string, handler: (event: GeofenceEvent) => void): void {
    console.log(`[EventBus] Subscribing to event type: ${eventType}`);
    this.on(eventType, handler);
  }

  /**
   * Subscribe to all events
   */
  subscribeAll(handler: (event: GeofenceEvent) => void): void {
    console.log(`[EventBus] Subscribing to all events`);
    this.on('*', handler);
  }

  /**
   * Unsubscribe from event type
   */
  unsubscribe(eventType: string, handler: (event: GeofenceEvent) => void): void {
    this.off(eventType, handler);
  }
}

// Export singleton instance
export const eventBusService = EventBusService.getInstance();

// Also export as 'eventBus' for compatibility with geofenceDetection service
export const eventBus = eventBusService;
