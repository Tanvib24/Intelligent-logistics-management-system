/**
 * Unit tests for validator utility
 */

import { describe, test, expect } from '@jest/globals';
import {
  validateEventDocumentation,
  validateRoleDocumentation,
  validateApiEndpointDocumentation,
  validateAgentSpecification,
  validatePhase1Scope,
} from './validator.js';

describe('Validator Utility', () => {
  describe('validateEventDocumentation', () => {
    test('should validate complete event', () => {
      const event = {
        name: 'TestEvent',
        description: 'Test description',
        schema: {
          eventId: 'uuid',
          eventType: 'TestEvent',
          timestamp: 'ISO 8601',
          actor: {},
          payload: {},
        },
        triggers: 'API call',
        consumers: ['Agent1'],
      };
      
      const result = validateEventDocumentation(event);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should detect missing required fields', () => {
      const event = {
        name: 'TestEvent',
        // Missing other required fields
      };
      
      const result = validateEventDocumentation(event);
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });
  });

  describe('validateRoleDocumentation', () => {
    test('should validate complete role', () => {
      const role = {
        name: 'TestRole',
        permissions: ['permission1', 'permission2'],
      };
      
      const result = validateRoleDocumentation(role);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should detect missing permissions', () => {
      const role = {
        name: 'TestRole',
        permissions: [],
      };
      
      const result = validateRoleDocumentation(role);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Role must have at least one permission');
    });
  });

  describe('validateApiEndpointDocumentation', () => {
    test('should validate complete endpoint', () => {
      const endpoint = {
        path: '/api/test',
        method: 'GET',
        allowedRoles: ['Admin'],
        requestSchema: {},
        responseSchema: {},
        eventsEmitted: [],
        errorScenarios: [],
      };
      
      const result = validateApiEndpointDocumentation(endpoint);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should detect invalid HTTP method', () => {
      const endpoint = {
        path: '/api/test',
        method: 'INVALID',
        allowedRoles: ['Admin'],
        requestSchema: {},
        responseSchema: {},
        eventsEmitted: [],
        errorScenarios: [],
      };
      
      const result = validateApiEndpointDocumentation(endpoint);
      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('Invalid HTTP method'))).toBe(true);
    });
  });

  describe('validateAgentSpecification', () => {
    test('should validate complete agent', () => {
      const agent = {
        name: 'TestAgent',
        purpose: 'Test purpose',
        triggerEvents: ['Event1'],
        processingRules: ['Rule1'],
        outputEvents: ['Event2'],
        errorHandling: 'Error handling',
        stateless: true,
        directDbAccess: false,
      };
      
      const result = validateAgentSpecification(agent);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should detect direct DB access violation', () => {
      const agent = {
        name: 'TestAgent',
        purpose: 'Test purpose',
        triggerEvents: ['Event1'],
        processingRules: ['Rule1'],
        outputEvents: ['Event2'],
        errorHandling: 'Error handling',
        stateless: true,
        directDbAccess: true, // Violation
      };
      
      const result = validateAgentSpecification(agent);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Agent must not have direct database access');
    });
  });

  describe('validatePhase1Scope', () => {
    test('should pass for Phase-1 compliant content', () => {
      const markdown = `
        # Test Document
        This uses deterministic rules and simple logic.
        No advanced features here.
      `;
      
      const result = validatePhase1Scope(markdown);
      expect(result.valid).toBe(true);
      expect(result.violations).toHaveLength(0);
    });

    test('should detect forbidden ML terms', () => {
      const markdown = `
        # Test Document
        We will use machine learning to predict delays.
      `;
      
      const result = validatePhase1Scope(markdown);
      expect(result.valid).toBe(false);
      expect(result.violations.length).toBeGreaterThan(0);
    });

    test('should allow ML terms if marked as post-Phase-1', () => {
      const markdown = `
        # Test Document
        Future enhancement (post-Phase-1): machine learning for predictions.
      `;
      
      const result = validatePhase1Scope(markdown);
      expect(result.valid).toBe(true);
      expect(result.violations).toHaveLength(0);
    });
  });
});
