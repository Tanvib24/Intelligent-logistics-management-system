/**
 * Tracking Service Tests
 * 
 * Tests for location updates, session management, and coordinate validation.
 * 
 * Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 14.1, 14.4, 14.5, 14.7
 */

import { trackingService } from '../../services/tracking.service';
import { SessionStatus } from '../../types/tracking.types';
import { cleanupTestData, createTestVehicle, createTestShipment } from '../setup';

describe('TrackingService', () => {
  let testVehicleId: string;
  let testShipmentId: string;
  
  beforeAll(async () => {
    testVehicleId = await createTestVehicle();
    testShipmentId = await createTestShipment(testVehicleId);
  });
  
  afterEach(async () => {
    await cleanupTestData();
  });
  
  // ==========================================================================
  // Update Location Tests
  // ==========================================================================
  
  describe('updateLocation', () => {
    
    it('should update vehicle location with valid coordinates', async () => {
      const locationData = {
        vehicleId: testVehicleId,
        latitude: 28.6139,
        longitude: 77.2090,
        speed: 45.5,
        heading: 90,
        accuracy: 10,
        timestamp: new Date()
      };
      
      const location = await trackingService.updateLocation(locationData);
      
      expect(location).toBeDefined();
      expect(location.id).toBeDefined();
      expect(location.vehicleId).toBe(testVehicleId);
      expect(location.location.latitude).toBeCloseTo(28.6139, 4);
      expect(location.location.longitude).toBeCloseTo(77.2090, 4);
      expect(location.speed).toBe(45.5);
      expect(location.heading).toBe(90);
    });
    
    // Requirement 3.2: Validate latitude bounds
    it('should reject latitude < -90', async () => {
      const locationData = {
        vehicleId: testVehicleId,
        latitude: -95,
        longitude: 77.2090,
        timestamp: new Date()
      };
      
      await expect(
        trackingService.updateLocation(locationData)
      ).rejects.toThrow('Latitude must be between -90 and 90');
    });
    
    it('should reject latitude > 90', async () => {
      const locationData = {
        vehicleId: testVehicleId,
        latitude: 95,
        longitude: 77.2090,
        timestamp: new Date()
      };
      
      await expect(
        trackingService.updateLocation(locationData)
      ).rejects.toThrow('Latitude must be between -90 and 90');
    });
    
    it('should accept latitude = -90 (boundary)', async () => {
      const locationData = {
        vehicleId: testVehicleId,
        latitude: -90,
        longitude: 77.2090,
        timestamp: new Date()
      };
      
      const location = await trackingService.updateLocation(locationData);
      expect(location.location.latitude).toBe(-90);
    });
    
    it('should accept latitude = 90 (boundary)', async () => {
      const locationData = {
        vehicleId: testVehicleId,
        latitude: 90,
        longitude: 77.2090,
        timestamp: new Date()
      };
      
      const location = await trackingService.updateLocation(locationData);
      expect(location.location.latitude).toBe(90);
    });
    
    // Requirement 3.3: Validate longitude bounds
    it('should reject longitude < -180', async () => {
      const locationData = {
        vehicleId: testVehicleId,
        latitude: 28.6139,
        longitude: -185,
        timestamp: new Date()
      };
      
      await expect(
        trackingService.updateLocation(locationData)
      ).rejects.toThrow('Longitude must be between -180 and 180');
    });
    
    it('should reject longitude > 180', async () => {
      const locationData = {
        vehicleId: testVehicleId,
        latitude: 28.6139,
        longitude: 185,
        timestamp: new Date()
      };
      
      await expect(
        trackingService.updateLocation(locationData)
      ).rejects.toThrow('Longitude must be between -180 and 180');
    });
    
    it('should accept longitude = -180 (boundary)', async () => {
      const locationData = {
        vehicleId: testVehicleId,
        latitude: 28.6139,
        longitude: -180,
        timestamp: new Date()
      };
      
      const location = await trackingService.updateLocation(locationData);
      expect(location.location.longitude).toBe(-180);
    });
    
    it('should accept longitude = 180 (boundary)', async () => {
      const locationData = {
        vehicleId: testVehicleId,
        latitude: 28.6139,
        longitude: 180,
        timestamp: new Date()
      };
      
      const location = await trackingService.updateLocation(locationData);
      expect(location.location.longitude).toBe(180);
    });
    
    // Requirement 3.4: Store with timestamp
    it('should store location with provided timestamp', async () => {
      const timestamp = new Date('2024-01-15T10:30:00Z');
      const locationData = {
        vehicleId: testVehicleId,
        latitude: 28.6139,
        longitude: 77.2090,
        timestamp
      };
      
      const location = await trackingService.updateLocation(locationData);
      expect(location.timestamp.toISOString()).toBe(timestamp.toISOString());
    });
    
    it('should use current timestamp if not provided', async () => {
      const before = new Date();
      const locationData = {
        vehicleId: testVehicleId,
        latitude: 28.6139,
        longitude: 77.2090
      };
      
      const location = await trackingService.updateLocation(locationData);
      const after = new Date();
      
      expect(location.timestamp.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(location.timestamp.getTime()).toBeLessThanOrEqual(after.getTime());
    });
    
    it('should associate location with active session', async () => {
      // Start a session
      const session = await trackingService.startSession(testVehicleId, testShipmentId);
      
      const locationData = {
        vehicleId: testVehicleId,
        latitude: 28.6139,
        longitude: 77.2090,
        timestamp: new Date()
      };
      
      const location = await trackingService.updateLocation(locationData);
      expect(location.sessionId).toBe(session.id);
    });
  });
  
  // ==========================================================================
  // Get Current Location Tests
  // ==========================================================================
  
  describe('getCurrentLocation', () => {
    
    it('should retrieve current location for vehicle', async () => {
      const locationData = {
        vehicleId: testVehicleId,
        latitude: 28.6139,
        longitude: 77.2090,
        speed: 50,
        timestamp: new Date()
      };
      
      await trackingService.updateLocation(locationData);
      
      const current = await trackingService.getCurrentLocation(testVehicleId);
      
      expect(current).toBeDefined();
      expect(current?.vehicleId).toBe(testVehicleId);
      expect(current?.location.latitude).toBeCloseTo(28.6139, 4);
      expect(current?.speed).toBe(50);
    });
    
    it('should return null for vehicle with no locations', async () => {
      const newVehicleId = await createTestVehicle();
      const current = await trackingService.getCurrentLocation(newVehicleId);
      expect(current).toBeNull();
    });
    
    it('should return most recent location', async () => {
      // Add multiple locations
      await trackingService.updateLocation({
        vehicleId: testVehicleId,
        latitude: 28.6139,
        longitude: 77.2090,
        timestamp: new Date('2024-01-15T10:00:00Z')
      });
      
      await trackingService.updateLocation({
        vehicleId: testVehicleId,
        latitude: 28.6150,
        longitude: 77.2100,
        timestamp: new Date('2024-01-15T10:30:00Z')
      });
      
      const current = await trackingService.getCurrentLocation(testVehicleId);
      
      expect(current?.location.latitude).toBeCloseTo(28.6150, 4);
      expect(current?.location.longitude).toBeCloseTo(77.2100, 4);
    });
  });
  
  // ==========================================================================
  // Session Management Tests
  // ==========================================================================
  
  describe('startSession', () => {
    
    // Requirement 14.1: Create session on transit
    it('should create new tracking session', async () => {
      const session = await trackingService.startSession(testVehicleId, testShipmentId);
      
      expect(session).toBeDefined();
      expect(session.id).toBeDefined();
      expect(session.vehicleId).toBe(testVehicleId);
      expect(session.shipmentId).toBe(testShipmentId);
      expect(session.status).toBe(SessionStatus.ACTIVE);
      expect(session.startTime).toBeDefined();
      expect(session.endTime).toBeNull();
    });
    
    // Requirement 14.7: Prevent multiple active sessions
    it('should reject creating second active session for same vehicle', async () => {
      await trackingService.startSession(testVehicleId, testShipmentId);
      
      const newShipmentId = await createTestShipment(testVehicleId);
      
      await expect(
        trackingService.startSession(testVehicleId, newShipmentId)
      ).rejects.toThrow('active session');
    });
    
    it('should allow new session after previous is closed', async () => {
      const session1 = await trackingService.startSession(testVehicleId, testShipmentId);
      await trackingService.endSession(session1.id);
      
      const newShipmentId = await createTestShipment(testVehicleId);
      const session2 = await trackingService.startSession(testVehicleId, newShipmentId);
      
      expect(session2).toBeDefined();
      expect(session2.id).not.toBe(session1.id);
    });
  });
  
  describe('endSession', () => {
    
    // Requirement 14.4, 14.5: Close session and set end_time
    it('should close active session', async () => {
      const session = await trackingService.startSession(testVehicleId, testShipmentId);
      
      await trackingService.endSession(session.id);
      
      const retrieved = await trackingService.getSession(session.id);
      expect(retrieved?.status).toBe(SessionStatus.COMPLETED);
      expect(retrieved?.endTime).toBeDefined();
    });
    
    it('should throw error for non-existent session', async () => {
      await expect(
        trackingService.endSession('00000000-0000-0000-0000-000000000000')
      ).rejects.toThrow('not found');
    });
    
    it('should not close already closed session', async () => {
      const session = await trackingService.startSession(testVehicleId, testShipmentId);
      await trackingService.endSession(session.id);
      
      await expect(
        trackingService.endSession(session.id)
      ).rejects.toThrow('not found');
    });
  });
  
  describe('getActiveSession', () => {
    
    it('should return active session for vehicle', async () => {
      const created = await trackingService.startSession(testVehicleId, testShipmentId);
      
      const active = await trackingService.getActiveSession(testVehicleId);
      
      expect(active).toBeDefined();
      expect(active?.id).toBe(created.id);
      expect(active?.status).toBe(SessionStatus.ACTIVE);
    });
    
    it('should return null if no active session', async () => {
      const active = await trackingService.getActiveSession(testVehicleId);
      expect(active).toBeNull();
    });
    
    it('should not return completed session', async () => {
      const session = await trackingService.startSession(testVehicleId, testShipmentId);
      await trackingService.endSession(session.id);
      
      const active = await trackingService.getActiveSession(testVehicleId);
      expect(active).toBeNull();
    });
  });
  
  // ==========================================================================
  // Get Shipment Tracking Tests
  // ==========================================================================
  
  describe('getShipmentTracking', () => {
    
    it('should return tracking data for shipment', async () => {
      // Start session and add location
      await trackingService.startSession(testVehicleId, testShipmentId);
      await trackingService.updateLocation({
        vehicleId: testVehicleId,
        latitude: 28.6139,
        longitude: 77.2090,
        timestamp: new Date()
      });
      
      const tracking = await trackingService.getShipmentTracking(testShipmentId);
      
      expect(tracking).toBeDefined();
      expect(tracking.shipmentId).toBe(testShipmentId);
      expect(tracking.vehicleId).toBe(testVehicleId);
      expect(tracking.currentLocation).toBeDefined();
      expect(tracking.session).toBeDefined();
    });
    
    it('should handle shipment with no vehicle assigned', async () => {
      const shipmentId = await createTestShipment();
      
      const tracking = await trackingService.getShipmentTracking(shipmentId);
      
      expect(tracking.vehicleId).toBeNull();
      expect(tracking.currentLocation).toBeNull();
      expect(tracking.session).toBeNull();
    });
  });
  
  // ==========================================================================
  // Edge Cases
  // ==========================================================================
  
  describe('Edge Cases', () => {
    
    it('should handle location at North Pole (latitude 90)', async () => {
      const locationData = {
        vehicleId: testVehicleId,
        latitude: 90,
        longitude: 0,
        timestamp: new Date()
      };
      
      const location = await trackingService.updateLocation(locationData);
      expect(location.location.latitude).toBe(90);
    });
    
    it('should handle location at South Pole (latitude -90)', async () => {
      const locationData = {
        vehicleId: testVehicleId,
        latitude: -90,
        longitude: 0,
        timestamp: new Date()
      };
      
      const location = await trackingService.updateLocation(locationData);
      expect(location.location.latitude).toBe(-90);
    });
    
    it('should handle location at International Date Line (longitude 180)', async () => {
      const locationData = {
        vehicleId: testVehicleId,
        latitude: 0,
        longitude: 180,
        timestamp: new Date()
      };
      
      const location = await trackingService.updateLocation(locationData);
      expect(location.location.longitude).toBe(180);
    });
    
    it('should handle location at Prime Meridian (longitude 0)', async () => {
      const locationData = {
        vehicleId: testVehicleId,
        latitude: 0,
        longitude: 0,
        timestamp: new Date()
      };
      
      const location = await trackingService.updateLocation(locationData);
      expect(location.location.longitude).toBe(0);
    });
    
    it('should handle optional speed, heading, accuracy', async () => {
      const locationData = {
        vehicleId: testVehicleId,
        latitude: 28.6139,
        longitude: 77.2090,
        timestamp: new Date()
      };
      
      const location = await trackingService.updateLocation(locationData);
      expect(location.speed).toBeNull();
      expect(location.heading).toBeNull();
      expect(location.accuracy).toBeNull();
    });
  });
});
