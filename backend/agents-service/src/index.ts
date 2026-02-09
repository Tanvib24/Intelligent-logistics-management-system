// Load environment variables FIRST before any other imports
import dotenv from 'dotenv';
dotenv.config();

import { MonitoringAgent } from './agents/MonitoringAgent';
import { ExceptionResolutionAgent } from './agents/ExceptionResolutionAgent';
import { AuditAgent } from './agents/AuditAgent';
import { eventBus } from './config/eventBus';

console.log('=== MSME Smart Logistics - Agents Service ===');
console.log('Initializing agents...\n');

// Initialize all agents
const monitoringAgent = new MonitoringAgent();
const exceptionResolutionAgent = new ExceptionResolutionAgent();
const auditAgent = new AuditAgent();

console.log('\n=== All agents initialized successfully ===');
console.log('- MonitoringAgent: Tracking shipment progress and ETAs');
console.log('- ExceptionResolutionAgent: Handling delivery exceptions');
console.log('- AuditAgent: Recording all system events');

// Set up periodic checks
setInterval(() => {
  monitoringAgent.checkStaleLocations();
}, 30 * 60 * 1000); // Every 30 minutes

setInterval(() => {
  exceptionResolutionAgent.checkProposalTimeouts();
}, 30 * 60 * 1000); // Every 30 minutes

console.log('\nPeriodic checks scheduled');
console.log('Agents service is running...\n');

// Export agents and eventBus for testing or external access
export {
  monitoringAgent,
  exceptionResolutionAgent,
  auditAgent,
  eventBus,
};

// Keep the process running
process.on('SIGINT', () => {
  console.log('\n\nShutting down agents service...');
  process.exit(0);
});
