import { eventBus } from '../config/eventBus';
import { SystemEvent } from '../types/events';

interface AuditRecord {
  auditId: string;
  eventId: string;
  eventType: string;
  timestamp: Date;
  actor: {
    userId?: string;
    role?: string;
    msmeId?: string;
    driverId?: string;
  };
  action: string;
  affectedEntities: Array<{
    entityType: string;
    entityId: string;
  }>;
  eventPayload: any;
  immutable: boolean;
  recordedAt: Date;
}

export class AuditAgent {
  private config = {
    retentionDays: parseInt(process.env.AUDIT_RETENTION_DAYS || '2555'), // 7 years
    compressionEnabled: process.env.AUDIT_COMPRESSION_ENABLED === 'true',
    compressionAgeDays: parseInt(process.env.AUDIT_COMPRESSION_AGE_DAYS || '90'),
    batchSize: parseInt(process.env.AUDIT_BATCH_SIZE || '1000'),
    writeTimeoutMs: parseInt(process.env.AUDIT_WRITE_TIMEOUT_MS || '100'),
    maxRetryAttempts: parseInt(process.env.AUDIT_MAX_RETRY_ATTEMPTS || '5'),
  };

  private auditRecords: Map<string, AuditRecord> = new Map();

  constructor() {
    this.subscribeToAllEvents();
    console.log('[AuditAgent] Initialized - Universal event subscriber');
  }

  private subscribeToAllEvents(): void {
    // Subscribe to all event types
    const eventTypes = [
      'ShipmentCreated',
      'DriverAssigned',
      'RouteAssigned',
      'TruckLocationUpdated',
      'ExceptionDetected',
      'DeliveryCompleted',
      'OrderPlaced',
      'OrderConfirmed',
      'OrderCancelled',
      'StockInRecorded',
      'StockReserved',
      'StockOutApproved',
      'InvoiceGenerated',
      'PaymentPending',
      'PaymentReceived',
    ];

    eventTypes.forEach(eventType => {
      eventBus.subscribe(eventType, (event) => this.handleEvent(event as SystemEvent));
    });
  }

  // Rule 1: Record Every Event
  private async handleEvent(event: SystemEvent): Promise<void> {
    try {
      // Validate event structure
      if (!event.eventId || !event.eventType || !event.timestamp) {
        console.error('[AuditAgent] Malformed event - missing required fields');
        return;
      }

      console.log(`[AuditAgent] Recording event: ${event.eventType} (${event.eventId})`);

      // Rule 2: Derive human-readable action description
      const action = this.deriveActionDescription(event.eventType);

      // Rule 3: Extract affected entities
      const affectedEntities = this.extractEntities(event.payload);

      // Create audit record
      const auditRecord: AuditRecord = {
        auditId: `audit-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        eventId: event.eventId,
        eventType: event.eventType,
        timestamp: new Date(event.timestamp),
        actor: {
          userId: event.actor?.userId,
          role: event.actor?.role,
          msmeId: event.actor?.msmeId,
          driverId: event.actor?.driverId,
        },
        action,
        affectedEntities,
        eventPayload: event.payload,
        immutable: true,
        recordedAt: new Date(),
      };

      // Store audit record (in production, would write to database)
      this.auditRecords.set(auditRecord.auditId, auditRecord);

      console.log(`[AuditAgent] Audit record created: ${auditRecord.auditId}`);
    } catch (error) {
      console.error('[AuditAgent] Error recording event:', error);
      // In production, would write to backup file system
    }
  }

  // Rule 2: Derive Human-Readable Action Description
  private deriveActionDescription(eventType: string): string {
    const actionMap: Record<string, string> = {
      ShipmentCreated: 'Created new shipment',
      DriverAssigned: 'Assigned driver to shipment',
      RouteAssigned: 'Assigned route to shipment',
      TruckLocationUpdated: 'Updated truck GPS location',
      ExceptionDetected: 'Reported delivery exception',
      DeliveryCompleted: 'Completed delivery',
      StockInRecorded: 'Recorded stock received at warehouse',
      StockReserved: 'Reserved stock for shipment',
      StockOutApproved: 'Approved stock dispatch from warehouse',
      OrderPlaced: 'Placed new order',
      OrderConfirmed: 'Confirmed order',
      OrderCancelled: 'Cancelled order',
      InvoiceGenerated: 'Generated invoice',
      PaymentPending: 'Payment pending',
      PaymentReceived: 'Received payment',
    };

    return actionMap[eventType] || `Performed action: ${eventType}`;
  }

  // Rule 3: Extract Affected Entities
  private extractEntities(payload: any): Array<{ entityType: string; entityId: string }> {
    const entities: Array<{ entityType: string; entityId: string }> = [];

    if (!payload) {
      return entities;
    }

    // Extract shipment entity
    if (payload.shipmentId) {
      entities.push({
        entityType: 'Shipment',
        entityId: payload.shipmentId,
      });
    }

    // Extract driver entity
    if (payload.driverId) {
      entities.push({
        entityType: 'Driver',
        entityId: payload.driverId,
      });
    }

    // Extract vehicle entity
    if (payload.vehicleId) {
      entities.push({
        entityType: 'Vehicle',
        entityId: payload.vehicleId,
      });
    }

    // Extract warehouse entity
    if (payload.warehouseId) {
      entities.push({
        entityType: 'Warehouse',
        entityId: payload.warehouseId,
      });
    }

    // Extract MSME entities
    if (payload.msmeId) {
      entities.push({
        entityType: 'MSME',
        entityId: payload.msmeId,
      });
    }

    if (payload.buyerMsmeId) {
      entities.push({
        entityType: 'MSME',
        entityId: payload.buyerMsmeId,
      });
    }

    // Extract order entity
    if (payload.orderId) {
      entities.push({
        entityType: 'Order',
        entityId: payload.orderId,
      });
    }

    // Extract invoice entity
    if (payload.invoiceId) {
      entities.push({
        entityType: 'Invoice',
        entityId: payload.invoiceId,
      });
    }

    return entities;
  }

  // Query audit records by entity
  public getAuditsByEntity(entityType: string, entityId: string): AuditRecord[] {
    return Array.from(this.auditRecords.values()).filter(record =>
      record.affectedEntities.some(
        entity => entity.entityType === entityType && entity.entityId === entityId
      )
    );
  }

  // Query audit records by actor
  public getAuditsByActor(userId: string): AuditRecord[] {
    return Array.from(this.auditRecords.values()).filter(
      record => record.actor.userId === userId
    );
  }

  // Query audit records by time range
  public getAuditsByTimeRange(start: Date, end: Date): AuditRecord[] {
    return Array.from(this.auditRecords.values()).filter(
      record => record.timestamp >= start && record.timestamp <= end
    );
  }

  // Query audit records by event type
  public getAuditsByEventType(eventType: string): AuditRecord[] {
    return Array.from(this.auditRecords.values()).filter(
      record => record.eventType === eventType
    );
  }

  // Get complete audit trail for an entity
  public getAuditTrail(entityType: string, entityId: string): AuditRecord[] {
    return this.getAuditsByEntity(entityType, entityId).sort(
      (a, b) => a.timestamp.getTime() - b.timestamp.getTime()
    );
  }

  // Get all audit records
  public getAllAudits(): AuditRecord[] {
    return Array.from(this.auditRecords.values());
  }

  // Get audit record count
  public getAuditCount(): number {
    return this.auditRecords.size;
  }
}
