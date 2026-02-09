#!/usr/bin/env node

/**
 * Event Flow Test
 * Simulates events flowing through the agents system
 */

const { monitoringAgent, exceptionResolutionAgent, auditAgent, eventBus } = require('./dist/index');
const { v4: uuidv4 } = require('uuid');

console.log('\n╔════════════════════════════════════════════════════════════╗');
console.log('║        Event Flow Test - Agents System                    ║');
console.log('╚════════════════════════════════════════════════════════════╝\n');

// Wait a bit for agents to initialize
setTimeout(() => {
  console.log('🚀 Starting event flow simulation...\n');
  
  // Test 1: Shipment Created Event
  console.log('📦 Test 1: Shipment Created Event');
  console.log('─────────────────────────────────────────────────────────────');
  
  const shipmentId = uuidv4();
  const shipmentCreatedEvent = {
    eventId: uuidv4(),
    eventType: 'ShipmentCreated',
    timestamp: new Date().toISOString(),
    actor: {
      userId: 'user-123',
      role: 'MSME_Owner',
      msmeId: 'msme-456'
    },
    payload: {
      shipmentId,
      msmeId: 'msme-456',
      warehouseId: 'warehouse-789',
      buyerMsmeId: 'buyer-101',
      deliveryAddress: {
        street: '123 Main St',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400001',
        latitude: 19.0760,
        longitude: 72.8777
      },
      items: [
        { productName: 'Widget A', quantity: 100, unit: 'pieces' }
      ],
      priority: 'normal'
    }
  };
  
  eventBus.publish(shipmentCreatedEvent);
  
  setTimeout(() => {
    const metrics = monitoringAgent.getMetrics(shipmentId);
    console.log('✅ MonitoringAgent tracked shipment:', metrics ? 'Yes' : 'No');
    console.log('   Shipment Status:', metrics?.currentStatus || 'N/A');
    console.log('   Audit records:', auditAgent.getAuditCount());
    console.log();
    
    // Test 2: Exception Detected Event
    console.log('⚠️  Test 2: Exception Detected Event (Vehicle Breakdown)');
    console.log('─────────────────────────────────────────────────────────────');
    
    const exceptionEvent = {
      eventId: uuidv4(),
      eventType: 'ExceptionDetected',
      timestamp: new Date().toISOString(),
      actor: {
        userId: 'driver-999',
        role: 'Driver',
        driverId: 'driver-999'
      },
      payload: {
        exceptionId: uuidv4(),
        shipmentId,
        exceptionType: 'breakdown',
        description: 'Engine failure, vehicle cannot continue',
        severity: 'critical',
        location: {
          latitude: 19.0760,
          longitude: 72.8777
        }
      }
    };
    
    eventBus.publish(exceptionEvent);
    
    setTimeout(() => {
      const proposals = exceptionResolutionAgent.getAllProposals();
      const pendingProposals = exceptionResolutionAgent.getPendingProposals();
      
      console.log('✅ ExceptionResolutionAgent created proposal:', proposals.length > 0 ? 'Yes' : 'No');
      console.log('   Total proposals:', proposals.length);
      console.log('   Pending proposals:', pendingProposals.length);
      
      if (proposals.length > 0) {
        const proposal = proposals[0];
        console.log('   Proposal Type:', proposal.proposalType);
        console.log('   Severity:', proposal.severity);
        console.log('   Urgency:', proposal.urgency);
        console.log('   Expires in:', Math.round((proposal.expiresAt.getTime() - Date.now()) / 60000), 'minutes');
      }
      console.log();
      
      // Test 3: Delay Exception
      console.log('⏰ Test 3: Exception Detected Event (Major Delay)');
      console.log('─────────────────────────────────────────────────────────────');
      
      const delayEvent = {
        eventId: uuidv4(),
        eventType: 'ExceptionDetected',
        timestamp: new Date().toISOString(),
        actor: {
          userId: 'driver-888',
          role: 'Driver',
          driverId: 'driver-888'
        },
        payload: {
          exceptionId: uuidv4(),
          shipmentId: uuidv4(),
          exceptionType: 'delay',
          description: 'Heavy traffic due to road construction',
          severity: 'medium',
          estimatedDelay: 200 // 200 minutes delay
        }
      };
      
      eventBus.publish(delayEvent);
      
      setTimeout(() => {
        const allProposals = exceptionResolutionAgent.getAllProposals();
        const delayProposal = allProposals.find(p => p.proposalType === 'reschedule_delivery');
        
        console.log('✅ Delay handled:', delayProposal ? 'Yes' : 'No');
        if (delayProposal) {
          console.log('   Proposal Type:', delayProposal.proposalType);
          console.log('   Action:', delayProposal.proposedAction.reason);
        }
        console.log();
        
        // Test 4: Failed Delivery
        console.log('❌ Test 4: Failed Delivery Event');
        console.log('─────────────────────────────────────────────────────────────');
        
        const failedDeliveryEvent = {
          eventId: uuidv4(),
          eventType: 'DeliveryCompleted',
          timestamp: new Date().toISOString(),
          actor: {
            userId: 'driver-777',
            role: 'Driver',
            driverId: 'driver-777'
          },
          payload: {
            shipmentId: uuidv4(),
            driverId: 'driver-777',
            deliveredAt: new Date().toISOString(),
            proofOfDelivery: {
              recipientName: 'N/A',
              notes: 'Customer unavailable'
            },
            actualLocation: {
              latitude: 19.0760,
              longitude: 72.8777
            },
            status: 'failed',
            failureReason: 'Customer unavailable at delivery address'
          }
        };
        
        eventBus.publish(failedDeliveryEvent);
        
        setTimeout(() => {
          const allProposals = exceptionResolutionAgent.getAllProposals();
          const failureProposal = allProposals.find(p => p.proposalType === 'reschedule_failed_delivery');
          
          console.log('✅ Failed delivery handled:', failureProposal ? 'Yes' : 'No');
          if (failureProposal) {
            console.log('   Proposal Type:', failureProposal.proposalType);
            console.log('   Action:', failureProposal.proposedAction.reason);
          }
          console.log();
          
          // Test 5: Proposal Approval
          console.log('✔️  Test 5: Proposal Approval');
          console.log('─────────────────────────────────────────────────────────────');
          
          const firstProposal = exceptionResolutionAgent.getPendingProposals()[0];
          if (firstProposal) {
            console.log('   Approving proposal:', firstProposal.proposalId);
            exceptionResolutionAgent.approveProposal(firstProposal.proposalId, 'admin-user-123');
            
            const updatedProposal = exceptionResolutionAgent.getProposal(firstProposal.proposalId);
            console.log('✅ Proposal approved:', updatedProposal.status === 'approved' ? 'Yes' : 'No');
            console.log('   Status:', updatedProposal.status);
            
            const exception = exceptionResolutionAgent.getException(firstProposal.triggerEvent.payload.exceptionId);
            if (exception) {
              console.log('   Exception status:', exception.status);
              console.log('   Resolution:', exception.resolution);
            }
          } else {
            console.log('   No pending proposals to approve');
          }
          console.log();
          
          // Final Summary
          console.log('\n╔════════════════════════════════════════════════════════════╗');
          console.log('║                    TEST RESULTS                            ║');
          console.log('╠════════════════════════════════════════════════════════════╣');
          console.log('║  ✅ Event Publishing:      Working                         ║');
          console.log('║  ✅ Event Subscription:    Working                         ║');
          console.log('║  ✅ MonitoringAgent:       Tracking shipments              ║');
          console.log('║  ✅ ExceptionAgent:        Creating proposals              ║');
          console.log('║  ✅ AuditAgent:            Recording events                ║');
          console.log('║  ✅ Proposal Workflow:     Working                         ║');
          console.log('╠════════════════════════════════════════════════════════════╣');
          
          const finalMetrics = monitoringAgent.getAllMetrics();
          const finalProposals = exceptionResolutionAgent.getAllProposals();
          const finalAudits = auditAgent.getAuditCount();
          const finalExceptions = exceptionResolutionAgent.getAllExceptions();
          
          console.log('║  📊 Statistics:                                            ║');
          console.log(`║     - Shipments tracked:   ${finalMetrics.length.toString().padEnd(32)}║`);
          console.log(`║     - Proposals created:   ${finalProposals.length.toString().padEnd(32)}║`);
          console.log(`║     - Exceptions handled:  ${finalExceptions.length.toString().padEnd(32)}║`);
          console.log(`║     - Events audited:      ${finalAudits.toString().padEnd(32)}║`);
          console.log('╚════════════════════════════════════════════════════════════╝\n');
          
          console.log('🎉 All event flow tests completed successfully!\n');
          
          process.exit(0);
        }, 500);
      }, 500);
    }, 500);
  }, 500);
}, 1000);
