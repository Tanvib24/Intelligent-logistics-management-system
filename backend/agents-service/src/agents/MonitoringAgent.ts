import { eventBus } from '../config/eventBus';
import {
  ShipmentCreatedEvent,
  DriverAssignedEvent,
  RouteAssignedEvent,
  TruckLocationUpdatedEvent,
  DeliveryCompletedEvent,
  GeofenceEnteredEvent,
  GeofenceExitedEvent,
  ProlongedStayInZoneEvent,
  RouteRestrictionViolatedEvent
} from '../types/events';

interface MonitoringMetrics {
  shipmentId: string;
  currentStatus: string;
  estimatedDeliveryTime?: Date;
  progressPercentage: number;
  delayStatus: 'on_time' | 'at_risk' | 'delayed';
  estimatedDelayMinutes: number;
  lastLocationUpdate?: Date;
  distanceRemaining?: number;
  timeRemaining?: number;
  // Phase-1 Geofencing additions
  currentZones?: string[];
  delayAttribution?: {
    reason: 'traffic_delay' | 'warehouse_delay' | 'compliance_delay' | 'unknown';
    zone_id?: string;
    zone_name?: string;
    detected_at: Date;
    description: string;
  };
}

export class MonitoringAgent {
  private config = {
    averageSpeedKmh: parseInt(process.env.MONITORING_AVERAGE_SPEED_KMH || '40'),
    roadDistanceFactor: parseFloat(process.env.MONITORING_ROAD_DISTANCE_FACTOR || '1.3'),
    loadingTimeMinutes: parseInt(process.env.MONITORING_LOADING_TIME_MINUTES || '30'),
    bufferTimeMinutes: parseInt(process.env.MONITORING_BUFFER_TIME_MINUTES || '15'),
    delayThresholdMinutes: parseInt(process.env.MONITORING_DELAY_THRESHOLD_MINUTES || '30'),
    criticalDelayMinutes: parseInt(process.env.MONITORING_CRITICAL_DELAY_MINUTES || '120'),
    atRiskSpeedThreshold: parseInt(process.env.MONITORING_AT_RISK_SPEED_THRESHOLD || '60'),
    delayedSpeedThreshold: parseInt(process.env.MONITORING_DELAYED_SPEED_THRESHOLD || '80'),
    warningThresholdMinutes: parseInt(process.env.MONITORING_WARNING_THRESHOLD_MINUTES || '30'),
    criticalThresholdMinutes: parseInt(process.env.MONITORING_CRITICAL_THRESHOLD_MINUTES || '60'),
    locationAccuracyThresholdMeters: parseInt(process.env.MONITORING_LOCATION_ACCURACY_THRESHOLD_METERS || '1000'),
  };

  private metrics: Map<string, MonitoringMetrics> = new Map();

  constructor() {
    this.subscribeToEvents();
    console.log('[MonitoringAgent] Initialized');
  }

  private subscribeToEvents(): void {
    eventBus.subscribe('ShipmentCreated', (event) => this.handleShipmentCreated(event as ShipmentCreatedEvent));
    eventBus.subscribe('DriverAssigned', (event) => this.handleDriverAssigned(event as DriverAssignedEvent));
    eventBus.subscribe('RouteAssigned', (event) => this.handleRouteAssigned(event as RouteAssignedEvent));
    eventBus.subscribe('TruckLocationUpdated', (event) => this.handleTruckLocationUpdated(event as TruckLocationUpdatedEvent));
    eventBus.subscribe('DeliveryCompleted', (event) => this.handleDeliveryCompleted(event as DeliveryCompletedEvent));
    
    // Phase-1 Geofencing event subscriptions
    eventBus.subscribe('GeofenceEntered', (event) => this.handleGeofenceEntered(event as GeofenceEnteredEvent));
    eventBus.subscribe('GeofenceExited', (event) => this.handleGeofenceExited(event as GeofenceExitedEvent));
    eventBus.subscribe('ProlongedStayInZone', (event) => this.handleProlongedStay(event as ProlongedStayInZoneEvent));
    eventBus.subscribe('RouteRestrictionViolated', (event) => this.handleRestrictionViolation(event as RouteRestrictionViolatedEvent));
  }

  // Rule 1: Calculate Initial ETA
  private handleShipmentCreated(event: ShipmentCreatedEvent): void {
    console.log(`[MonitoringAgent] Processing ShipmentCreated: ${event.payload.shipmentId}`);

    const { shipmentId, deliveryAddress } = event.payload;

    // Initialize metrics
    const metrics: MonitoringMetrics = {
      shipmentId,
      currentStatus: 'created',
      progressPercentage: 0,
      delayStatus: 'on_time',
      estimatedDelayMinutes: 0,
    };

    // Calculate initial ETA if coordinates available
    if (deliveryAddress.latitude && deliveryAddress.longitude) {
      // For initial ETA, we'd need pickup location - skip for now
      // Will be calculated when route is assigned
      console.log(`[MonitoringAgent] Shipment created with delivery coordinates`);
    }

    this.metrics.set(shipmentId, metrics);
    console.log(`[MonitoringAgent] Tracking started for shipment ${shipmentId}`);
  }

  // Rule 2: Update ETA on Route Assignment
  private handleRouteAssigned(event: RouteAssignedEvent): void {
    console.log(`[MonitoringAgent] Processing RouteAssigned: ${event.payload.shipmentId}`);

    const { shipmentId, estimatedDistance, estimatedDuration } = event.payload;
    const metrics = this.metrics.get(shipmentId);

    if (!metrics) {
      console.warn(`[MonitoringAgent] No metrics found for shipment ${shipmentId}`);
      return;
    }

    // Calculate ETA based on route
    const currentTime = new Date();
    const etaMinutes = estimatedDuration + this.config.bufferTimeMinutes;
    const estimatedDeliveryTime = new Date(currentTime.getTime() + etaMinutes * 60000);

    metrics.estimatedDeliveryTime = estimatedDeliveryTime;
    metrics.distanceRemaining = estimatedDistance;
    metrics.timeRemaining = etaMinutes;

    this.metrics.set(shipmentId, metrics);
    console.log(`[MonitoringAgent] ETA calculated: ${estimatedDeliveryTime.toISOString()}`);
  }

  // Rule 2 (continued): Update ETA on Driver Assignment
  private handleDriverAssigned(event: DriverAssignedEvent): void {
    console.log(`[MonitoringAgent] Processing DriverAssigned: ${event.payload.shipmentId}`);

    const { shipmentId, estimatedDeliveryDate } = event.payload;
    const metrics = this.metrics.get(shipmentId);

    if (!metrics) {
      console.warn(`[MonitoringAgent] No metrics found for shipment ${shipmentId}`);
      return;
    }

    metrics.currentStatus = 'assigned';
    metrics.estimatedDeliveryTime = new Date(estimatedDeliveryDate);

    this.metrics.set(shipmentId, metrics);
    console.log(`[MonitoringAgent] Driver assigned, ETA: ${estimatedDeliveryDate}`);
  }

  // Rule 3: Detect Delay Based on Location Updates
  private handleTruckLocationUpdated(event: TruckLocationUpdatedEvent): void {
    console.log(`[MonitoringAgent] Processing TruckLocationUpdated: ${event.payload.shipmentId}`);

    const { shipmentId, currentLocation, distanceRemaining, estimatedTimeRemaining } = event.payload;
    const metrics = this.metrics.get(shipmentId);

    if (!metrics) {
      console.warn(`[MonitoringAgent] No metrics found for shipment ${shipmentId}`);
      return;
    }

    metrics.currentStatus = 'in_transit';
    metrics.lastLocationUpdate = new Date(currentLocation.timestamp);

    // Update distance and time remaining if provided
    if (distanceRemaining !== undefined) {
      metrics.distanceRemaining = distanceRemaining;
    }
    if (estimatedTimeRemaining !== undefined) {
      metrics.timeRemaining = estimatedTimeRemaining;
    }

    // Calculate delay status
    if (metrics.estimatedDeliveryTime && metrics.timeRemaining !== undefined && metrics.distanceRemaining !== undefined) {
      const timeUntilEta = (metrics.estimatedDeliveryTime.getTime() - Date.now()) / 60000; // minutes
      const requiredSpeed = metrics.distanceRemaining / (timeUntilEta / 60); // km/h

      if (requiredSpeed > this.config.delayedSpeedThreshold) {
        metrics.delayStatus = 'delayed';
        metrics.estimatedDelayMinutes = Math.round((metrics.distanceRemaining / this.config.averageSpeedKmh) * 60 - timeUntilEta);
        
        if (metrics.estimatedDelayMinutes > this.config.delayThresholdMinutes) {
          console.warn(`[MonitoringAgent] ALERT: Shipment ${shipmentId} delayed by ${metrics.estimatedDelayMinutes} minutes`);
        }
      } else if (requiredSpeed > this.config.atRiskSpeedThreshold) {
        metrics.delayStatus = 'at_risk';
        metrics.estimatedDelayMinutes = 0;
      } else {
        metrics.delayStatus = 'on_time';
        metrics.estimatedDelayMinutes = 0;
      }
    }

    // Rule 4: Calculate Progress Percentage
    // Use time-based progress as fallback
    if (metrics.estimatedDeliveryTime) {
      const startTime = new Date(event.timestamp).getTime() - (metrics.timeRemaining || 0) * 60000;
      const totalTime = metrics.estimatedDeliveryTime.getTime() - startTime;
      const elapsedTime = Date.now() - startTime;
      metrics.progressPercentage = Math.min(100, Math.round((elapsedTime / totalTime) * 100));
    }

    this.metrics.set(shipmentId, metrics);
    console.log(`[MonitoringAgent] Progress: ${metrics.progressPercentage}%, Status: ${metrics.delayStatus}`);
  }

  // Rule 6: Verify Delivery Completion
  private handleDeliveryCompleted(event: DeliveryCompletedEvent): void {
    console.log(`[MonitoringAgent] Processing DeliveryCompleted: ${event.payload.shipmentId}`);

    const { shipmentId, deliveredAt } = event.payload;
    const metrics = this.metrics.get(shipmentId);

    if (!metrics) {
      console.warn(`[MonitoringAgent] No metrics found for shipment ${shipmentId}`);
      return;
    }

    metrics.currentStatus = 'delivered';
    metrics.progressPercentage = 100;

    // Calculate delivery performance
    if (metrics.estimatedDeliveryTime) {
      const actualDeliveryTime = new Date(deliveredAt);
      const timeDifference = actualDeliveryTime.getTime() - metrics.estimatedDeliveryTime.getTime();
      const differenceMinutes = Math.round(timeDifference / 60000);

      if (differenceMinutes > 0) {
        console.log(`[MonitoringAgent] Delivery LATE by ${differenceMinutes} minutes`);
      } else if (differenceMinutes < -30) {
        console.log(`[MonitoringAgent] Delivery EARLY by ${Math.abs(differenceMinutes)} minutes`);
      } else {
        console.log(`[MonitoringAgent] Delivery ON TIME`);
      }
    }

    this.metrics.set(shipmentId, metrics);
    console.log(`[MonitoringAgent] Delivery completed for shipment ${shipmentId}`);
  }

  // Rule 5: Detect Stale Location Updates (periodic check)
  public async checkStaleLocations(): Promise<void> {
    console.log('[MonitoringAgent] Checking for stale location updates');

    const currentTime = Date.now();

    for (const [shipmentId, metrics] of this.metrics.entries()) {
      if (metrics.currentStatus !== 'in_transit' || !metrics.lastLocationUpdate) {
        continue;
      }

      const timeSinceUpdate = (currentTime - metrics.lastLocationUpdate.getTime()) / 60000; // minutes

      if (timeSinceUpdate > this.config.criticalThresholdMinutes) {
        console.error(`[MonitoringAgent] CRITICAL: No location update for shipment ${shipmentId} for ${Math.round(timeSinceUpdate)} minutes`);
        // In production, this would trigger an alert to Admin dashboard
      } else if (timeSinceUpdate > this.config.warningThresholdMinutes) {
        console.warn(`[MonitoringAgent] WARNING: No location update for shipment ${shipmentId} for ${Math.round(timeSinceUpdate)} minutes`);
      }
    }
  }

  public getMetrics(shipmentId: string): MonitoringMetrics | undefined {
    return this.metrics.get(shipmentId);
  }

  public getAllMetrics(): MonitoringMetrics[] {
    return Array.from(this.metrics.values());
  }

  // ==========================================================================
  // Phase-1 Geofencing Event Handlers
  // ==========================================================================

  /**
   * Handle vehicle entering a geofence zone
   */
  private handleGeofenceEntered(event: GeofenceEnteredEvent): void {
    console.log(`[MonitoringAgent] Vehicle ${event.payload.vehicle_id} entered zone ${event.payload.zone_id}`);

    const shipmentId = event.payload.shipment_id;
    if (!shipmentId) {
      console.warn(`[MonitoringAgent] No shipment associated with vehicle ${event.payload.vehicle_id}`);
      return;
    }

    const metrics = this.metrics.get(shipmentId);
    if (!metrics) {
      console.warn(`[MonitoringAgent] No metrics found for shipment ${shipmentId}`);
      return;
    }

    // Track current zones
    if (!metrics.currentZones) {
      metrics.currentZones = [];
    }
    if (!metrics.currentZones.includes(event.payload.zone_id)) {
      metrics.currentZones.push(event.payload.zone_id);
    }

    this.metrics.set(shipmentId, metrics);
    console.log(`[MonitoringAgent] Shipment ${shipmentId} now in zones: ${metrics.currentZones.join(', ')}`);
  }

  /**
   * Handle vehicle exiting a geofence zone
   */
  private handleGeofenceExited(event: GeofenceExitedEvent): void {
    console.log(`[MonitoringAgent] Vehicle ${event.payload.vehicle_id} exited zone ${event.payload.zone_id} after ${event.payload.dwell_time_minutes} minutes`);

    const shipmentId = event.payload.shipment_id;
    if (!shipmentId) return;

    const metrics = this.metrics.get(shipmentId);
    if (!metrics) return;

    // Remove from current zones
    if (metrics.currentZones) {
      metrics.currentZones = metrics.currentZones.filter(z => z !== event.payload.zone_id);
    }

    this.metrics.set(shipmentId, metrics);
  }

  /**
   * Handle prolonged stay in zone - DELAY ATTRIBUTION LOGIC
   * 
   * RULE: Attribute delay based on zone type and dwell time
   * - CONGESTION_ZONE > 15 min → traffic delay
   * - WAREHOUSE_ZONE, no dispatch → warehouse delay
   * - RESTRICTED_ZONE, low speed → compliance delay
   */
  private handleProlongedStay(event: ProlongedStayInZoneEvent): void {
    console.log(`[MonitoringAgent] PROLONGED STAY detected for vehicle ${event.payload.vehicle_id} in zone ${event.payload.zone_id}`);

    const shipmentId = event.payload.shipment_id;
    if (!shipmentId) return;

    const metrics = this.metrics.get(shipmentId);
    if (!metrics) return;

    // Determine delay reason based on zone type
    let delayReason: 'traffic_delay' | 'warehouse_delay' | 'compliance_delay' | 'unknown' = 'unknown';
    let description = '';

    if (event.payload.zone_type === 'CONGESTION_ZONE') {
      delayReason = 'traffic_delay';
      description = `Vehicle stuck in congestion zone '${event.payload.zone_name}' for ${event.payload.dwell_time_minutes} minutes`;
    } else if (event.payload.zone_type === 'WAREHOUSE_ZONE') {
      delayReason = 'warehouse_delay';
      description = `Vehicle delayed at warehouse '${event.payload.zone_name}' for ${event.payload.dwell_time_minutes} minutes (expected: ${event.payload.max_dwell_time_minutes || 'N/A'} min)`;
    } else if (event.payload.zone_type === 'RESTRICTED_ZONE') {
      delayReason = 'compliance_delay';
      description = `Vehicle delayed in restricted zone '${event.payload.zone_name}' for ${event.payload.dwell_time_minutes} minutes`;
    }

    // Update delay attribution
    metrics.delayAttribution = {
      reason: delayReason,
      zone_id: event.payload.zone_id,
      zone_name: event.payload.zone_name,
      detected_at: new Date(),
      description
    };

    // Update delay status
    metrics.delayStatus = 'delayed';
    metrics.estimatedDelayMinutes = event.payload.dwell_time_minutes;

    this.metrics.set(shipmentId, metrics);

    // Emit ExceptionDetected event for Exception Resolution Agent
    eventBus.emit('ExceptionDetected', {
      eventId: `EXCEPTION_${Date.now()}_${shipmentId}`,
      eventType: 'ExceptionDetected',
      timestamp: new Date().toISOString(),
      actor: {
        userId: 'monitoring-agent',
        role: 'Agent'
      },
      payload: {
        exceptionId: `EXC_${Date.now()}`,
        shipmentId,
        exceptionType: event.payload.zone_type === 'CONGESTION_ZONE' ? 'delay' : 'other',
        description,
        severity: event.payload.severity.toLowerCase() as 'low' | 'medium' | 'high',
        location: event.payload.location,
        estimatedDelay: event.payload.dwell_time_minutes,
        // Additional context for rerouting
        context: {
          zone_id: event.payload.zone_id,
          zone_type: event.payload.zone_type,
          delay_reason: delayReason,
          vehicle_id: event.payload.vehicle_id
        }
      }
    });

    console.warn(`[MonitoringAgent] EXCEPTION DETECTED: ${description}`);
  }

  /**
   * Handle route restriction violation
   */
  private handleRestrictionViolation(event: RouteRestrictionViolatedEvent): void {
    console.error(`[MonitoringAgent] RESTRICTION VIOLATION: Vehicle ${event.payload.vehicle_id} - ${event.payload.violation_reason}`);

    const shipmentId = event.payload.shipment_id;
    if (!shipmentId) return;

    const metrics = this.metrics.get(shipmentId);
    if (!metrics) return;

    // Update delay attribution
    metrics.delayAttribution = {
      reason: 'compliance_delay',
      zone_id: event.payload.zone_id,
      zone_name: event.payload.zone_name,
      detected_at: new Date(),
      description: `Route restriction violated: ${event.payload.violation_reason}`
    };

    this.metrics.set(shipmentId, metrics);

    // Emit ExceptionDetected event
    eventBus.emit('ExceptionDetected', {
      eventId: `EXCEPTION_${Date.now()}_${shipmentId}`,
      eventType: 'ExceptionDetected',
      timestamp: new Date().toISOString(),
      actor: {
        userId: 'monitoring-agent',
        role: 'Agent'
      },
      payload: {
        exceptionId: `EXC_${Date.now()}`,
        shipmentId,
        exceptionType: 'other',
        description: `Route restriction violation: ${event.payload.violation_reason}`,
        severity: event.payload.severity.toLowerCase() as 'low' | 'medium' | 'high',
        location: event.payload.location,
        context: {
          zone_id: event.payload.zone_id,
          zone_type: event.payload.zone_type,
          violation_reason: event.payload.violation_reason,
          vehicle_id: event.payload.vehicle_id
        }
      }
    });

    console.error(`[MonitoringAgent] EXCEPTION DETECTED: Restriction violation in zone ${event.payload.zone_id}`);
  }
}
