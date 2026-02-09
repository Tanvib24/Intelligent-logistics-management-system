/**
 * Unit tests for file-writer utility
 */

import { describe, test, expect } from '@jest/globals';
import { isPathAllowed } from './file-writer.js';

describe('File Writer Utility', () => {
  describe('isPathAllowed', () => {
    test('should allow paths in /docs/ directory', () => {
      expect(isPathAllowed('msme-smart-logistics/docs/events.md')).toBe(true);
      expect(isPathAllowed('msme-smart-logistics/docs/security.md')).toBe(true);
    });

    test('should allow paths in /backend/agents/ directory', () => {
      expect(isPathAllowed('msme-smart-logistics/backend/agents/README.md')).toBe(true);
      expect(isPathAllowed('msme-smart-logistics/backend/agents/monitoring-agent.md')).toBe(true);
    });

    test('should allow paths in /backend/api/ directory', () => {
      expect(isPathAllowed('msme-smart-logistics/backend/api/README.md')).toBe(true);
      expect(isPathAllowed('msme-smart-logistics/backend/api/orders.md')).toBe(true);
    });

    test('should reject paths in /backend/schema/ directory', () => {
      expect(isPathAllowed('msme-smart-logistics/backend/schema/schema.md')).toBe(false);
      expect(isPathAllowed('msme-smart-logistics/backend/schema/models.js')).toBe(false);
    });

    test('should reject paths in /frontend/ directory', () => {
      expect(isPathAllowed('msme-smart-logistics/frontend/index.html')).toBe(false);
      expect(isPathAllowed('msme-smart-logistics/frontend/components/Button.js')).toBe(false);
    });

    test('should reject paths not in allowed directories', () => {
      expect(isPathAllowed('msme-smart-logistics/config.json')).toBe(false);
      expect(isPathAllowed('msme-smart-logistics/backend/server.js')).toBe(false);
    });

    test('should handle paths with different separators', () => {
      expect(isPathAllowed('msme-smart-logistics\\docs\\events.md')).toBe(true);
      expect(isPathAllowed('msme-smart-logistics\\backend\\schema\\schema.md')).toBe(false);
    });
  });
});
