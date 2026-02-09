/**
 * Agent Architecture README Generator
 * 
 * Generates the /backend/agents/README.md file with agent architecture overview.
 */

import { heading, paragraph, unorderedList, codeBlock, table } from '../utils/markdown-template.js';

/**
 * Generates the agent architecture README content
 * @param {Object} systemDef - System definition object
 * @returns {string} - Generated markdown content
 */
export function generateAgentsReadme(systemDef) {
  let content = '';
  
  // Title and overview
  content += heading('Agent Architecture', 1);
  content += paragraph(
    'Agents are stateless, event-driven components that react to business events emitted by APIs. ' +
    'They implement deterministic business logic and either invoke APIs to perform actions or emit ' +
    'proposals that require human approval for high-risk operations.'
  );
  content += paragraph('**Core Principle**: Agents observe events, make decisions, and act through APIs. They never write directly to the database.');
  
  // Architecture principles
  content += heading('Architecture Principles', 2);
  
  content += heading('1. Stateless Operation', 3);
  content += unorderedList([
    'Agents do not maintain state between invocations',
    'Each event is processed independently',
    'All necessary context is contained in the event payload or retrieved via read-only API calls',
    'No in-memory caching or session management',
  ]);
  
  content += heading('2. Event-Driven Activation', 3);
  content += unorderedList([
    'Agents subscribe to specific event types from the event bus',
    'Agents are triggered only when subscribed events are published',
    'Multiple agents can subscribe to the same event',
    'Event processing is asynchronous and non-blocking',
  ]);
  
  content += heading('3. No Direct Database Access', 3);
  content += unorderedList([
    'Agents never write to database tables directly',
    'All state mutations go through API endpoints',
    'Agents can read from database for decision-making (read-only queries)',
    'This ensures audit trail completeness and RBAC enforcement',
  ]);
  
  content += heading('4. Deterministic Logic (Phase-1)', 3);
  content += unorderedList([
    'All agent decision rules are deterministic and rule-based',
    'No AI/ML, predictive analytics, or optimization algorithms',
    'Simple threshold-based rules and conditional logic',
    'Predictable behavior for all inputs',
  ]);
  
  content += heading('5. Proposal-Based High-Risk Operations', 3);
  content += unorderedList([
    'High-risk actions (refunds, cancellations, exceptions) generate proposals',
    'Proposals require human approval before execution',
    'Approval workflow: Agent → Proposal → Human Review → API Call',
    'Timeout and escalation policies for pending approvals',
  ]);
  
  // Agent lifecycle
  content += heading('Agent Lifecycle', 2);
  content += codeBlock(
    '1. Event Published (by API)\n' +
    '   ↓\n' +
    '2. Event Bus Routes to Subscribed Agents\n' +
    '   ↓\n' +
    '3. Agent Receives Event\n' +
    '   ↓\n' +
    '4. Agent Processes Event (deterministic rules)\n' +
    '   ↓\n' +
    '5a. Low-Risk Action → Agent Calls API Directly\n' +
    '   OR\n' +
    '5b. High-Risk Action → Agent Emits Proposal\n' +
    '   ↓\n' +
    '6. (For Proposals) Human Approves/Rejects\n' +
    '   ↓\n' +
    '7. (If Approved) Agent Calls API\n' +
    '   ↓\n' +
    '8. API Emits New Event (cycle continues)'
  );
  
  // Phase-1 agent catalog
  content += heading('Phase-1 Agent Catalog', 2);
  
  for (const agent of systemDef.agents) {
    content += heading(`${systemDef.agents.indexOf(agent) + 1}. ${agent.name}`, 3);
    content += paragraph(`**Purpose**: ${agent.purpose}`);
    content += paragraph(`**Events Consumed**: ${agent.eventsConsumed.join(', ')}`);
    content += paragraph(`**Actions**: ${agent.actions.join(', ')}`);
    content += paragraph(
      `**Human Approval**: ${agent.humanApprovalRequired ? `Required (${agent.approvalRole} role)` : 'Not required'}`
    );
    content += paragraph('---');
  }
  
  // Event subscription model
  content += heading('Event Subscription Model', 2);
  const subscriptionRows = systemDef.agents.map(agent => [
    agent.name,
    agent.eventsConsumed.join(', '),
  ]);
  content += table(['Agent', 'Subscribed Events'], subscriptionRows);
  
  // Phase-1 scope
  content += heading('Phase-1 Scope Constraints', 2);
  content += paragraph('**Included**:');
  content += unorderedList([
    'Deterministic, rule-based agent logic',
    'Event subscription and processing',
    'API invocation for actions',
    'Proposal generation for high-risk operations',
    'Basic monitoring and exception handling',
    'Append-only audit logging',
  ]);
  
  content += paragraph('**Excluded** (Future Enhancements):');
  content += unorderedList([
    'AI/ML-based decision making',
    'Predictive analytics for delays',
    'Automated route optimization',
    'Dynamic driver reassignment algorithms',
    'Real-time anomaly detection',
    'Complex multi-agent coordination',
    'Agent learning from historical data',
    'Automated proposal approval (all require human review in Phase-1)',
  ]);
  
  return content;
}
