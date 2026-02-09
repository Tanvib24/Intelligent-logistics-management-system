// Simple test to verify agents service works
const { monitoringAgent, exceptionResolutionAgent, auditAgent } = require('./dist/index');

console.log('\n=== Testing Agents Service ===\n');

// Test MonitoringAgent
console.log('1. MonitoringAgent:');
console.log('   - getAllMetrics():', monitoringAgent.getAllMetrics().length, 'metrics');

// Test ExceptionResolutionAgent
console.log('\n2. ExceptionResolutionAgent:');
console.log('   - getAllProposals():', exceptionResolutionAgent.getAllProposals().length, 'proposals');
console.log('   - getPendingProposals():', exceptionResolutionAgent.getPendingProposals().length, 'pending');

// Test AuditAgent
console.log('\n3. AuditAgent:');
console.log('   - getAllAudits():', auditAgent.getAllAudits().length, 'audit records');
console.log('   - getAuditCount():', auditAgent.getAuditCount());

console.log('\n=== All agents working correctly! ===\n');

process.exit(0);
