/**
 * Alerts Controller Tests
 * 
 * Tests for alert acknowledgment and retrieval endpoints.
 * 
 * Requirements: 13.6, 13.7
 */

import request from 'supertest';
import app from '../../app';
import { alertService } from '../../services/alert.service';
import { cleanupTestData, createTestUser, generateTestToken } from '../setup';
import { pool } from '../../config/database';

describe('Alerts Controller', () => {
  let adminToken: string;
  let adminUserId: string;
  let sellerToken: string;
  let sellerUserId: string;
  let testAlertId: string;
  
  beforeAll(async () => {
    // Create test users
    adminUserId = await createTestUser('Admin');
    sellerUserId = await createTestUser('MSME_Seller');
    
    // Generate tokens
    adminToken = generateTestToken(adminUserId, 'Admin');
    sellerToken = generateTestToken(sellerUserId, 'MSME_Seller');
    
    // Ensure alerts table exists
    await alertService['ensureAlertsTable']();
  });
  
  beforeEach(async () => {
    // Create a test alert
    const alert = await alertService.createAlert({
      type: 'geofence_entry',
      priority: 'high',
      message: 'Test alert message',
      vehicleId: '123e4567-e89b-12d3-a456-426614174000'
    });
    testAlertId = alert.id;
  });
  
  afterEach(async () => {
    await cleanupTestData();
  });
  
  // ==========================================================================
  // GET /api/alerts/unacknowledged
  // ==========================================================================
  
  describe('GET /api/alerts/unacknowledged', () => {
    
    // Requirement 13.6: Display unacknowledged alerts
    it('should return unacknowledged alerts for authenticated user', async () => {
      const response = await request(app)
        .get('/api/alerts/unacknowledged')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
      
      const alert = response.body.data[0];
      expect(alert).toHaveProperty('id');
      expect(alert).toHaveProperty('type');
      expect(alert).toHaveProperty('priority');
      expect(alert).toHaveProperty('message');
      expect(alert).toHaveProperty('status');
      expect(alert.status).toBe('unacknowledged');
    });
    
    it('should respect limit query parameter', async () => {
      // Create multiple alerts
      await alertService.createAlert({
        type: 'geofence_exit',
        priority: 'medium',
        message: 'Alert 2'
      });
      await alertService.createAlert({
        type: 'geofence_entry',
        priority: 'low',
        message: 'Alert 3'
      });
      
      const response = await request(app)
        .get('/api/alerts/unacknowledged?limit=2')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      
      expect(response.body.data.length).toBeLessThanOrEqual(2);
    });
    
    it('should reject invalid limit values', async () => {
      const response = await request(app)
        .get('/api/alerts/unacknowledged?limit=0')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(400);
      
      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain('Limit must be between 1 and 100');
    });
    
    it('should reject limit > 100', async () => {
      const response = await request(app)
        .get('/api/alerts/unacknowledged?limit=101')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(400);
      
      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain('Limit must be between 1 and 100');
    });
    
    it('should require authentication', async () => {
      const response = await request(app)
        .get('/api/alerts/unacknowledged')
        .expect(401);
      
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });
    
    it('should work for all authenticated roles', async () => {
      const response = await request(app)
        .get('/api/alerts/unacknowledged')
        .set('Authorization', `Bearer ${sellerToken}`)
        .expect(200);
      
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
    });
  });
  
  // ==========================================================================
  // POST /api/alerts/:alertId/acknowledge
  // ==========================================================================
  
  describe('POST /api/alerts/:alertId/acknowledge', () => {
    
    // Requirement 13.7: Update alert status on acknowledgment
    it('should acknowledge an alert successfully', async () => {
      const response = await request(app)
        .post(`/api/alerts/${testAlertId}/acknowledge`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id', testAlertId);
      expect(response.body.data.status).toBe('acknowledged');
      expect(response.body.data.acknowledgedAt).toBeDefined();
      expect(response.body.data.acknowledgedBy).toBe(adminUserId);
    });
    
    it('should update alert in database', async () => {
      await request(app)
        .post(`/api/alerts/${testAlertId}/acknowledge`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      
      // Verify in database
      const result = await pool.query(
        'SELECT status, acknowledged_by, acknowledged_at FROM tracking.alerts WHERE id = $1',
        [testAlertId]
      );
      
      expect(result.rows[0].status).toBe('acknowledged');
      expect(result.rows[0].acknowledged_by).toBe(adminUserId);
      expect(result.rows[0].acknowledged_at).toBeDefined();
    });
    
    it('should allow any authenticated user to acknowledge alerts', async () => {
      const response = await request(app)
        .post(`/api/alerts/${testAlertId}/acknowledge`)
        .set('Authorization', `Bearer ${sellerToken}`)
        .expect(200);
      
      expect(response.body.success).toBe(true);
      expect(response.body.data.acknowledgedBy).toBe(sellerUserId);
    });
    
    it('should return 404 for non-existent alert', async () => {
      const fakeAlertId = '123e4567-e89b-12d3-a456-426614174999';
      
      const response = await request(app)
        .post(`/api/alerts/${fakeAlertId}/acknowledge`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
      
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('NOT_FOUND');
      expect(response.body.error.message).toContain('not found');
    });
    
    it('should require authentication', async () => {
      const response = await request(app)
        .post(`/api/alerts/${testAlertId}/acknowledge`)
        .expect(401);
      
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });
    
    it('should handle already acknowledged alerts', async () => {
      // Acknowledge once
      await request(app)
        .post(`/api/alerts/${testAlertId}/acknowledge`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      
      // Acknowledge again (should still succeed but update timestamp)
      const response = await request(app)
        .post(`/api/alerts/${testAlertId}/acknowledge`)
        .set('Authorization', `Bearer ${sellerToken}`)
        .expect(200);
      
      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe('acknowledged');
      // The acknowledgedBy should be updated to the new user
      expect(response.body.data.acknowledgedBy).toBe(sellerUserId);
    });
  });
  
  // ==========================================================================
  // Integration Tests
  // ==========================================================================
  
  describe('Integration: Alert workflow', () => {
    
    it('should complete full alert lifecycle', async () => {
      // 1. Create alert
      const alert = await alertService.createAlert({
        type: 'geofence_entry',
        priority: 'high',
        message: 'Integration test alert'
      });
      
      // 2. Retrieve unacknowledged alerts
      const getResponse = await request(app)
        .get('/api/alerts/unacknowledged')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      
      const foundAlert = getResponse.body.data.find((a: any) => a.id === alert.id);
      expect(foundAlert).toBeDefined();
      expect(foundAlert.status).toBe('unacknowledged');
      
      // 3. Acknowledge alert
      const ackResponse = await request(app)
        .post(`/api/alerts/${alert.id}/acknowledge`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      
      expect(ackResponse.body.data.status).toBe('acknowledged');
      
      // 4. Verify it's no longer in unacknowledged list
      const getResponse2 = await request(app)
        .get('/api/alerts/unacknowledged')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      
      const notFoundAlert = getResponse2.body.data.find((a: any) => a.id === alert.id);
      expect(notFoundAlert).toBeUndefined();
    });
  });
});
