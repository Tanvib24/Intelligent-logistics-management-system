import { eventBus } from '../config/eventBus';
import { ExceptionDetectedEvent, DeliveryCompletedEvent } from '../types/events';
import { v4 as uuidv4 } from 'uuid';

type ExceptionSeverity = 'low' | 'medium' | 'high' | 'critical';
type ResponseUrgency = 'standard' | 'urgent' | 'immediate';
type ProposalStatus = 'pending' | 'approved' | 'rejected' | 'expired';

interface Proposal {
  proposalId: string;
  agentName: string;
  proposalType: string;
  triggerEvent: { eventId: string; eventType: string; payload?: any };
  proposedAction: { apiEndpoint: string; parameters: any; reason: string; };
  requiresApproval: boolean;
  approvalRole: string;
  status: ProposalStatus;
  createdAt: Date;
  expiresAt: Date;
  severity?: ExceptionSeverity;
  urgency?: ResponseUrgency;
}

interface ExceptionTracking {
  exceptionId: string;
  shipmentId: string;
  exceptionType: string;
  severity: ExceptionSeverity;
  urgency: ResponseUrgency;
  status: 'pending' | 'resolved' | 'unresolved' | 'escalated';
  proposalId?: string;
  createdAt: Date;
  resolvedAt?: Date;
  resolvedBy?: string;
  resolution?: string;
}

export class ExceptionResolutionAgent {
  private config = {
    criticalTimeoutMinutes: parseInt(process.env.EXCEPTION_CRITICAL_TIMEOUT_MINUTES || '30'),
    urgentTimeoutMinutes: parseInt(process.env.EXCEPTION_URGENT_TIMEOUT_MINUTES || '60'),
    standardTimeoutMinutes: parseInt(process.env.EXCEPTION_STANDARD_TIMEOUT_MINUTES || '120'),
    escalationTimeoutHours: parseInt(process.env.EXCEPTION_ESCALATION_TIMEOUT_HOURS || '4'),
    autoEscalateCritical: process.env.EXCEPTION_AUTO_ESCALATE_CRITICAL === 'true',
    escalationWarningThreshold: parseFloat(process.env.EXCEPTION_ESCALATION_WARNING_THRESHOLD || '0.75'),
    searchRadiusKm: parseInt(process.env.EXCEPTION_SEARCH_RADIUS_KM || '50'),
    majorDelayThresholdMinutes: parseInt(process.env.EXCEPTION_MAJOR_DELAY_THRESHOLD_MINUTES || '180'),
    moderateDelayThresholdMinutes: parseInt(process.env.EXCEPTION_MODERATE_DELAY_THRESHOLD_MINUTES || '60'),
    maxRetryAttempts: parseInt(process.env.EXCEPTION_MAX_RETRY_ATTEMPTS || '3'),
  };

  private proposals: Map<string, Proposal> = new Map();
  private exceptions: Map<string, ExceptionTracking> = new Map();

  constructor() {
    this.subscribeToEvents();
    console.log('[ExceptionResolutionAgent] Initialized');
  }

  private subscribeToEvents(): void {
    eventBus.subscribe('ExceptionDetected', (event) => this.handleExceptionDetected(event as ExceptionDetectedEvent));
    eventBus.subscribe('DeliveryCompleted', (event) => this.handleDeliveryCompleted(event as DeliveryCompletedEvent));
  }

  // Rule 1: Analyze Exception Severity
  private analyzeSeverity(event: ExceptionDetectedEvent): { severity: ExceptionSeverity; urgency: ResponseUrgency } {
    const { exceptionType, severity: reportedSeverity, estimatedDelay } = event.payload;
    
    let calculatedSeverity: ExceptionSeverity = reportedSeverity || 'medium';
    
    // Override severity based on exception type
    if (['accident', 'breakdown'].includes(exceptionType)) {
      calculatedSeverity = 'critical';
    } else if (exceptionType === 'delay' && estimatedDelay && estimatedDelay > 120) {
      calculatedSeverity = 'high';
    } else if (['weather', 'road_closure'].includes(exceptionType)) {
      calculatedSeverity = 'medium';
    }
    
    // Determine urgency
    let urgency: ResponseUrgency;
    if (calculatedSeverity === 'critical') {
      urgency = 'immediate';
    } else if (calculatedSeverity === 'high') {
      urgency = 'urgent';
    } else {
      urgency = 'standard';
    }
    
    console.log(`[ExceptionResolutionAgent] Severity analysis: ${calculatedSeverity}, Urgency: ${urgency}`);
    return { severity: calculatedSeverity, urgency };
  }

  // Rule 2: Propose Driver Reassignment
  private async proposeDriverReassignment(event: ExceptionDetectedEvent, severity: ExceptionSeverity, urgency: ResponseUrgency): Promise<void> {
    const { shipmentId, exceptionType, description } = event.payload;
    
    console.log(`[ExceptionResolutionAgent] Proposing driver reassignment for shipment ${shipmentId}`);
    
    // In production, this would call GET /api/drivers/available
    // For now, we'll simulate the logic
    const availableDriversFound = true; // Simulated
    
    let proposalType: string;
    let proposedAction: any;
    
    if (availableDriversFound) {
      proposalType = 'reassign_driver';
      proposedAction = {
        apiEndpoint: `POST /api/shipments/${shipmentId}/assign-driver`,
        parameters: {
          driverId: 'replacement-driver-id', // Would come from API
          vehicleId: 'replacement-vehicle-id'
        },
        reason: `Original driver reported ${exceptionType}: ${description}`
      };
    } else {
      proposalType = 'cancel_shipment';
      proposedAction = {
        apiEndpoint: `POST /api/shipments/${shipmentId}/cancel`,
        parameters: {
          reason: `No available drivers for reassignment after ${exceptionType}`
        },
        reason: 'No available drivers found for reassignment'
      };
    }
    
    this.createProposal(event, proposalType, proposedAction, severity, urgency);
  }

  // Rule 3: Propose Delivery Rescheduling
  private async proposeRescheduling(event: ExceptionDetectedEvent, severity: ExceptionSeverity, urgency: ResponseUrgency): Promise<void> {
    const { shipmentId, exceptionType, estimatedDelay } = event.payload;
    const delayMinutes = estimatedDelay || 0;
    
    console.log(`[ExceptionResolutionAgent] Analyzing delay of ${delayMinutes} minutes for shipment ${shipmentId}`);
    
    if (delayMinutes > this.config.majorDelayThresholdMinutes) {
      // Major delay - reschedule to next day
      const newDate = new Date();
      newDate.setDate(newDate.getDate() + 1);
      
      const proposedAction = {
        apiEndpoint: `PUT /api/shipments/${shipmentId}`,
        parameters: {
          estimatedDeliveryDate: newDate.toISOString(),
          status: 'rescheduled'
        },
        reason: `Delay of ${delayMinutes} minutes due to ${exceptionType}`
      };
      
      this.createProposal(event, 'reschedule_delivery', proposedAction, severity, urgency);
      
    } else if (delayMinutes > this.config.moderateDelayThresholdMinutes) {
      // Moderate delay - update ETA
      const newDate = new Date();
      newDate.setMinutes(newDate.getMinutes() + delayMinutes);
      
      const proposedAction = {
        apiEndpoint: `PUT /api/shipments/${shipmentId}`,
        parameters: {
          estimatedDeliveryDate: newDate.toISOString()
        },
        reason: `Updated ETA due to ${exceptionType} causing ${delayMinutes} min delay`
      };
      
      this.createProposal(event, 'update_eta', proposedAction, severity, urgency);
      
    } else {
      // Minor delay - just log
      console.log(`[ExceptionResolutionAgent] Minor delay of ${delayMinutes} minutes, monitoring`);
    }
  }

  // Rule 4: Handle Delivery Failure
  private async handleFailedDelivery(event: DeliveryCompletedEvent): Promise<void> {
    const { shipmentId, status, failureReason } = event.payload;
    
    if (status !== 'failed' || !failureReason) {
      return;
    }
    
    console.log(`[ExceptionResolutionAgent] Handling failed delivery for shipment ${shipmentId}: ${failureReason}`);
    
    // Categorize failure reason
    let failureCategory: string;
    let recommendedAction: string;
    
    const reason = failureReason.toLowerCase();
    
    if (reason.includes('customer unavailable') || reason.includes('address not found')) {
      failureCategory = 'customer_issue';
      recommendedAction = 'reschedule';
    } else if (reason.includes('damaged') || reason.includes('wrong items')) {
      failureCategory = 'product_issue';
      recommendedAction = 'return_to_warehouse';
    } else if (reason.includes('refused') || reason.includes('cancelled')) {
      failureCategory = 'cancellation';
      recommendedAction = 'return_to_warehouse';
    } else {
      failureCategory = 'other';
      recommendedAction = 'manual_review';
    }
    
    console.log(`[ExceptionResolutionAgent] Failure category: ${failureCategory}, Recommended: ${recommendedAction}`);
    
    // Generate appropriate proposal
    let proposalType: string;
    let proposedAction: any;
    
    if (recommendedAction === 'reschedule') {
      proposalType = 'reschedule_failed_delivery';
      proposedAction = {
        apiEndpoint: 'POST /api/shipments',
        parameters: {
          // Would include full shipment details from original
          notes: `Rescheduled after failed delivery: ${failureReason}`
        },
        reason: 'Customer unavailable, reschedule delivery'
      };
    } else if (recommendedAction === 'return_to_warehouse') {
      proposalType = 'return_shipment';
      proposedAction = {
        apiEndpoint: `POST /api/warehouses/{warehouseId}/stock-in`,
        parameters: {
          shipmentId,
          notes: `Returned from failed delivery: ${failureReason}`
        },
        reason: 'Return items to warehouse after failed delivery'
      };
    } else {
      proposalType = 'manual_review_required';
      proposedAction = {
        reason: `Delivery failed with unclear reason: ${failureReason}`,
        requiresInvestigation: true
      };
    }
    
    // Create proposal with medium severity and urgent urgency
    const mockEvent = {
      eventId: event.eventId,
      eventType: 'DeliveryCompleted',
      timestamp: event.timestamp,
      payload: event.payload
    } as any;
    
    this.createProposal(mockEvent, proposalType, proposedAction, 'medium', 'urgent');
  }

  // Main event handler for ExceptionDetected
  private async handleExceptionDetected(event: ExceptionDetectedEvent): Promise<void> {
    console.log(`[ExceptionResolutionAgent] Processing ExceptionDetected: ${event.payload.exceptionId}`);
    
    // Rule 1: Analyze severity
    const { severity, urgency } = this.analyzeSeverity(event);
    
    // Track exception
    const exceptionTracking: ExceptionTracking = {
      exceptionId: event.payload.exceptionId,
      shipmentId: event.payload.shipmentId,
      exceptionType: event.payload.exceptionType,
      severity,
      urgency,
      status: 'pending',
      createdAt: new Date()
    };
    this.exceptions.set(event.payload.exceptionId, exceptionTracking);
    
    // Rule 2: Handle critical exceptions (breakdown, accident)
    if (['breakdown', 'accident'].includes(event.payload.exceptionType) && 
        (severity === 'critical' || severity === 'high')) {
      await this.proposeDriverReassignment(event, severity, urgency);
    }
    // Rule 3: Handle delays and weather
    else if (['delay', 'weather', 'road_closure'].includes(event.payload.exceptionType) &&
             (severity === 'medium' || severity === 'high')) {
      await this.proposeRescheduling(event, severity, urgency);
    }
    // Other exception types
    else {
      console.log(`[ExceptionResolutionAgent] Exception type ${event.payload.exceptionType} - monitoring`);
    }
  }

  // Main event handler for DeliveryCompleted
  private async handleDeliveryCompleted(event: DeliveryCompletedEvent): Promise<void> {
    console.log(`[ExceptionResolutionAgent] Processing DeliveryCompleted: ${event.payload.shipmentId}`);
    
    // Rule 4: Handle failed deliveries
    if (event.payload.status === 'failed') {
      await this.handleFailedDelivery(event);
    }
  }

  // Create a proposal
  private createProposal(
    triggerEvent: any,
    proposalType: string,
    proposedAction: any,
    severity: ExceptionSeverity,
    urgency: ResponseUrgency
  ): void {
    const proposalId = uuidv4();
    
    // Calculate timeout based on urgency
    let timeoutMinutes: number;
    if (urgency === 'immediate') {
      timeoutMinutes = this.config.criticalTimeoutMinutes;
    } else if (urgency === 'urgent') {
      timeoutMinutes = this.config.urgentTimeoutMinutes;
    } else {
      timeoutMinutes = this.config.standardTimeoutMinutes;
    }
    
    const createdAt = new Date();
    const expiresAt = new Date(createdAt.getTime() + timeoutMinutes * 60000);
    
    const proposal: Proposal = {
      proposalId,
      agentName: 'exception-resolution-agent',
      proposalType,
      triggerEvent: {
        eventId: triggerEvent.eventId,
        eventType: triggerEvent.eventType,
        payload: triggerEvent.payload
      },
      proposedAction,
      requiresApproval: true,
      approvalRole: 'Admin',
      status: 'pending',
      createdAt,
      expiresAt,
      severity,
      urgency
    };
    
    this.proposals.set(proposalId, proposal);
    
    console.log(`[ExceptionResolutionAgent] Proposal created: ${proposalType} (${proposalId}), expires in ${timeoutMinutes} minutes`);
    
    // Update exception tracking
    if (triggerEvent.payload?.exceptionId) {
      const exception = this.exceptions.get(triggerEvent.payload.exceptionId);
      if (exception) {
        exception.proposalId = proposalId;
        this.exceptions.set(triggerEvent.payload.exceptionId, exception);
      }
    }
  }

  // Rule 5: Check for proposal timeouts and escalate
  public async checkProposalTimeouts(): Promise<void> {
    console.log('[ExceptionResolutionAgent] Checking proposal timeouts');
    
    const currentTime = Date.now();
    
    for (const [proposalId, proposal] of this.proposals.entries()) {
      if (proposal.status !== 'pending') {
        continue;
      }
      
      const timeSinceCreation = currentTime - proposal.createdAt.getTime();
      const timeoutThreshold = proposal.expiresAt.getTime() - proposal.createdAt.getTime();
      
      // Check if 75% of timeout reached (warning)
      if (timeSinceCreation > (timeoutThreshold * this.config.escalationWarningThreshold) &&
          timeSinceCreation < timeoutThreshold) {
        const minutesSinceCreation = Math.round(timeSinceCreation / 60000);
        console.warn(`[ExceptionResolutionAgent] WARNING: Proposal ${proposalId} pending for ${minutesSinceCreation} minutes`);
        // In production, this would send an alert to Admin
      }
      
      // Check if timeout reached
      if (currentTime >= proposal.expiresAt.getTime()) {
        const minutesSinceCreation = Math.round(timeSinceCreation / 60000);
        console.error(`[ExceptionResolutionAgent] CRITICAL: Proposal ${proposalId} timed out after ${minutesSinceCreation} minutes`);
        
        // Auto-reject proposal
        proposal.status = 'expired';
        this.proposals.set(proposalId, proposal);
        
        // Escalate to Super_Admin
        console.error(`[ExceptionResolutionAgent] Escalating to Super_Admin: Proposal ${proposalId}`);
        // In production, this would send an alert to Super_Admin
        
        // Update exception status
        const exception = Array.from(this.exceptions.values()).find(e => e.proposalId === proposalId);
        if (exception) {
          exception.status = 'escalated';
          this.exceptions.set(exception.exceptionId, exception);
        }
      }
    }
  }

  // Rule 6: Track exception resolution (called when proposal is approved/rejected)
  public approveProposal(proposalId: string, approvedBy: string): void {
    const proposal = this.proposals.get(proposalId);
    if (!proposal) {
      console.error(`[ExceptionResolutionAgent] Proposal ${proposalId} not found`);
      return;
    }
    
    proposal.status = 'approved';
    this.proposals.set(proposalId, proposal);
    
    console.log(`[ExceptionResolutionAgent] Proposal ${proposalId} approved by ${approvedBy}`);
    console.log(`[ExceptionResolutionAgent] Executing action: ${proposal.proposedAction.apiEndpoint}`);
    
    // In production, this would execute the actual API call
    // For now, just log the action
    
    // Update exception status
    const exception = Array.from(this.exceptions.values()).find(e => e.proposalId === proposalId);
    if (exception) {
      exception.status = 'resolved';
      exception.resolution = proposal.proposalType;
      exception.resolvedAt = new Date();
      exception.resolvedBy = approvedBy;
      this.exceptions.set(exception.exceptionId, exception);
      
      console.log(`[ExceptionResolutionAgent] Exception ${exception.exceptionId} resolved`);
    }
  }

  public rejectProposal(proposalId: string, rejectedBy: string, reason: string): void {
    const proposal = this.proposals.get(proposalId);
    if (!proposal) {
      console.error(`[ExceptionResolutionAgent] Proposal ${proposalId} not found`);
      return;
    }
    
    proposal.status = 'rejected';
    this.proposals.set(proposalId, proposal);
    
    console.log(`[ExceptionResolutionAgent] Proposal ${proposalId} rejected by ${rejectedBy}: ${reason}`);
    
    // Update exception status
    const exception = Array.from(this.exceptions.values()).find(e => e.proposalId === proposalId);
    if (exception) {
      exception.status = 'unresolved';
      this.exceptions.set(exception.exceptionId, exception);
      
      console.log(`[ExceptionResolutionAgent] Exception ${exception.exceptionId} marked as unresolved, may need alternative proposal`);
    }
  }

  // Getters
  public getProposal(proposalId: string): Proposal | undefined {
    return this.proposals.get(proposalId);
  }

  public getAllProposals(): Proposal[] {
    return Array.from(this.proposals.values());
  }

  public getPendingProposals(): Proposal[] {
    return Array.from(this.proposals.values()).filter(p => p.status === 'pending');
  }

  public getException(exceptionId: string): ExceptionTracking | undefined {
    return this.exceptions.get(exceptionId);
  }

  public getAllExceptions(): ExceptionTracking[] {
    return Array.from(this.exceptions.values());
  }
}
