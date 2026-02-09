/**
 * Unit tests for agents-readme-generator
 */

import { describe, test, expect } from '@jest/globals';
import { generateAgentsReadme } from './agents-readme-generator.js';

describe('Agents README Generator', () => {
  const mockSystemDef = {
    agents: [
      {
        name: 'Test Agent',
        purpose: 'Test purpose',
        eventsConsumed: ['Event1', 'Event2'],
        actions: ['Action1', 'Action2'],
        humanApprovalRequired: false,
      },
      {
        name: 'Approval Agent',
        purpose: 'Requires approval',
        eventsConsumed: ['Event3'],
        actions: ['Action3'],
        humanApprovalRequired: true,
        approvalRole: 'Admin',
      },
    ],
  };

  test('should generate valid markdown', () => {
    const result = generateAgentsReadme(mockSystemDef);
    expect(result).toBeTruthy();
    expect(typeof result).toBe('string');
  });

  test('should include main heading', () => {
    const result = generateAgentsReadme(mockSystemDef);
    expect(result).toContain('# Agent Architecture');
  });

  test('should include architecture principles', () => {
    const result = generateAgentsReadme(mockSystemDef);
    expect(result).toContain('## Architecture Principles');
    expect(result).toContain('Stateless Operation');
    expect(result).toContain('Event-Driven Activation');
    expect(result).toContain('No Direct Database Access');
  });

  test('should include agent lifecycle', () => {
    const result = generateAgentsReadme(mockSystemDef);
    expect(result).toContain('## Agent Lifecycle');
  });

  test('should include all agents from system definition', () => {
    const result = generateAgentsReadme(mockSystemDef);
    expect(result).toContain('Test Agent');
    expect(result).toContain('Approval Agent');
    expect(result).toContain('Test purpose');
    expect(result).toContain('Requires approval');
  });

  test('should show human approval requirements correctly', () => {
    const result = generateAgentsReadme(mockSystemDef);
    expect(result).toContain('**Human Approval**: Not required');
    expect(result).toContain('**Human Approval**: Required (Admin role)');
  });

  test('should include event subscription model table', () => {
    const result = generateAgentsReadme(mockSystemDef);
    expect(result).toContain('## Event Subscription Model');
    expect(result).toContain('| Agent | Subscribed Events |');
  });

  test('should include Phase-1 scope constraints', () => {
    const result = generateAgentsReadme(mockSystemDef);
    expect(result).toContain('## Phase-1 Scope Constraints');
    expect(result).toContain('**Included**:');
    expect(result).toContain('**Excluded**');
  });

  test('should list agent actions', () => {
    const result = generateAgentsReadme(mockSystemDef);
    expect(result).toContain('Action1, Action2');
    expect(result).toContain('Action3');
  });

  test('should list consumed events', () => {
    const result = generateAgentsReadme(mockSystemDef);
    expect(result).toContain('Event1, Event2');
    expect(result).toContain('Event3');
  });
});
