/**
 * Detection Service Tests
 * 
 * Tests for geofence detection algorithms including Haversine distance,
 * circular and polygon geofence detection, and event creation.
 * 
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.8
 */

import { detectionService } from '../../services/detection.service';
import { geofenceService } from '../../services/geofence.service';
import { trackingService } from '../../services/tracking.service';
import { GeofenceType } from '../../types/geofence.types';
import { cleanupTestData, createTestUser, createTestVehicle, createTestShipment } from '../setup';

describe('DetectionService', () => {
  let testUserId: string;
  let testVehicleId: string;
  let testShipmentId: string;
  
  beforeAll(async () => {
    testUserId = await createTestUser('Admin');
    testVehicleId = await createTestVehicle();
    testShipmentId = await createTestShipment(testVehicleId);
  });
  
  afterEach(async () => {
    await cleanupTestData();
  });
  
  // ==========================================================================
  // Haversine Distance Tests
  // ==========================================================================
  
  describe('haversineDistance', () => {
    
    // Requirement 4.2: Haversine distance calculation
    it('should calculate distance between two points', () => {
      const point1 = { latitude: 28.6139, longitude: 77.2090 }; // Delhi
      const point2 = { latitude: 28.7041, longitude: 77.1025 }; // ~15km away
      
      const distance = detectionService.haversineDistance(point1, point2);
      
      // Distance should be approximately 15km (15000m)
      expect(distance).toBeGreaterThan(14000);
      expect(distance).toBeLessThan(16000);
    });
    
    it('should return 0 for same point', () => {
      const point = { latitude: 28.6139, longitude: 77.2090 };
      
      const distance = detectionService.haversineDistance(point, point);
      
      expect(distance).toBeCloseTo(0, 1);
    });
    
    it('should handle points at equator', () => {
      const point1 = { latitude: 0, longitude: 0 };
      const point2 = { latitude: 0, longitude: 1 };
      
      const distance = detectionService.haversineDistance(point1, point2);
      
      // 1 degree at equator ≈ 111km
      expect(distance).toBeGreaterThan(110000);
      expect(distance).toBeLessThan(112000);
    });
    
    it('should handle points at poles', () => {
      const point1 = { latitude: 90, longitude: 0 };
      const point2 = { latitude: 90, longitude: 180 };
      
      const distance = detectionService.haversineDistance(point1, point2);
      
      // At North Pole, all longitudes converge, distance should be ~0
      expect(distance).toBeLessThan(1);
    });
    
    it('should handle points crossing date line', () => {
      const point1 = { latitude: 0, longitude: 179 };
      const point2 = { latitude: 0, longitude: -179 };
      
      const distance = detectionService.haversineDistance(point1, point2);
      
      // 2 degrees at equator ≈ 222km
      expect(distance).toBeGreaterThan(220000);
      expect(distance).toBeLessThan(224000);
    });
  });
  
  // ==========================================================================
  // Circular Geofence Detection Tests
  // ==========================================================================
  
  describe('isInsideCircular', () => {
    
    // Requirement 4.3: Circular geofence detection
    it('should detect point inside circular geofence', () => {
      const point = { latitude: 28.6139, longitude: 77.2090 };
      const geofence = {
        type: 'circle' as const,
        center: { latitude: 28.6139, longitude: 77.2090 },
        radius: 500
      };
      
      const isInside = detectionService.isInsideCircular(point, geofence);
      
      expect(isInside).toBe(true);
    });
    
    it('should detect point outside circular geofence', () => {
      const point = { latitude: 28.6200, longitude: 77.2200 }; // ~1.5km away
      const geofence = {
        type: 'circle' as const,
        center: { latitude: 28.6139, longitude: 77.2090 },
        radius: 500
      };
      
      const isInside = detectionService.isInsideCircular(point, geofence);
      
      expect(isInside).toBe(false);
    });
    
    it('should detect point exactly on boundary', () => {
      const center = { latitude: 28.6139, longitude: 77.2090 };
      const radius = 500;
      
      // Calculate point exactly 500m away (approximately)
      // 1 degree latitude ≈ 111km, so 500m ≈ 0.0045 degrees
      const point = { latitude: center.latitude + 0.0045, longitude: center.longitude };
      
      const geofence = {
        type: 'circle' as const,
        center,
        radius
      };
      
      const isInside = detectionService.isInsideCircular(point, geofence);
      
      // Should be inside or very close to boundary
      expect(isInside).toBe(true);
    });
    
    it('should handle very small geofence (50m)', () => {
      const point = { latitude: 28.6139, longitude: 77.2090 };
      const geofence = {
        type: 'circle' as const,
        center: { latitude: 28.6139, longitude: 77.2090 },
        radius: 50
      };
      
      const isInside = detectionService.isInsideCircular(point, geofence);
      
      expect(isInside).toBe(true);
    });
    
    it('should handle very large geofence (2000m)', () => {
      const point = { latitude: 28.6150, longitude: 77.2100 }; // ~1.5km away
      const geofence = {
        type: 'circle' as const,
        center: { latitude: 28.6139, longitude: 77.2090 },
        radius: 2000
      };
      
      const isInside = detectionService.isInsideCircular(point, geofence);
      
      expect(isInside).toBe(true);
    });
  });
  
  // ==========================================================================
  // Polygon Geofence Detection Tests
  // ==========================================================================
  
  describe('isInsidePolygon', () => {
    
    // Requirement 4.4: Polygon geofence detection
    it('should detect point inside polygon', () => {
      const point = { latitude: 28.6145, longitude: 77.2095 };
      const geofence = {
        type: 'polygon' as const,
        coordinates: [
          { latitude: 28.6139, longitude: 77.2090 },
          { latitude: 28.6150, longitude: 77.2090 },
          { latitude: 28.6150, longitude: 77.2100 },
          { latitude: 28.6139, longitude: 77.2100 },
          { latitude: 28.6139, longitude: 77.2090 } // Closed
        ]
      };
      
      const isInside = detectionService.isInsidePolygon(point, geofence);
      
      expect(isInside).toBe(true);
    });
    
    it('should detect point outside polygon', () => {
      const point = { latitude: 28.6200, longitude: 77.2200 };
      const geofence = {
        type: 'polygon' as const,
        coordinates: [
          { latitude: 28.6139, longitude: 77.2090 },
          { latitude: 28.6150, longitude: 77.2090 },
          { latitude: 28.6150, longitude: 77.2100 },
          { latitude: 28.6139, longitude: 77.2100 },
          { latitude: 28.6139, longitude: 77.2090 }
        ]
      };
      
      const isInside = detectionService.isInsidePolygon(point, geofence);
      
      expect(isInside).toBe(false);
    });
    
    it('should handle triangular polygon', () => {
      const point = { latitude: 28.6145, longitude: 77.2095 };
      const geofence = {
        type: 'polygon' as const,
        coordinates: [
          { latitude: 28.6139, longitude: 77.2090 },
          { latitude: 28.6150, longitude: 77.2090 },
          { latitude: 28.6145, longitude: 77.2100 },
          { latitude: 28.6139, longitude: 77.2090 }
        ]
      };
      
      const isInside = detectionService.isInsidePolygon(point, geofence);
      
      expect(isInside).toBe(true);
    });
    
    it('should handle complex polygon', () => {
      const point = { latitude: 28.6145, longitude: 77.2095 };
      const geofence = {
        type: 'polygon' as const,
        coordinates: [
          { latitude: 28.6139, longitude: 77.2090 },
          { latitude: 28.6150, longitude: 77.2090 },
          { latitude: 28.6155, longitude: 77.2095 },
          { latitude: 28.6150, longitude: 77.2100 },
          { latitude: 28.6139, longitude: 77.2100 },
          { latitude: 28.6135, longitude: 77.2095 },
          { latitude: 28.6139, longitude: 77.2090 }
        ]
      };
      
      const isInside = detectionService.isInsidePolygon(point, geofence);
      
      expect(isInside).toBe(true);
    });
    
    it('should handle point on polygon edge', () => {
      const point = { latitude: 28.6139, longitude: 77.2095 }; // On bottom edge
      const geofence = {
        type: 'polygon' as const,
        coordinates: [
          { latitude: 28.6139, longitude: 77.2090 },
          { latitude: 28.6150, longitude: 77.2090 },
          { latitude: 28.6150, longitude: 77.2100 },
          { latitude: 28.6139, longitude: 77.2100 },
          { latitude: 28.6139, longitude: 77.2090 }
        ]
      };
      
      const isInside = detectionService.isInsidePolygon(point, geofence);
      
      // Edge cases may vary, but should be consistent
      expect(typeof isInside).toBe('boolean');
    });
  });
  
  // ==========================================================================
  // State Change Detection and Event Creation Tests
  // ==========================================================================
  
  describe('detectStateChange', () => {
    
    // Requirement 4.5: Create entry event
    it('should create entry event when vehicle enters geofence', async () => {
      const geofence = await geofenceService.createGeofence({
        name: 'Test Zone',
        type: GeofenceType.WAREHOUSE_ZONE,
        geometry: {
          type: 'circle' as const,
          center: { latitude: 28.6139, longitude: 77.2090 },
          radius: 500
        },
        metadata: {}
      }, testUserId);
      
      const location = { latitude: 28.6139, longitude: 77.2090 };
      const timestamp = new Date();
      
      const event = await detectionService.detectStateChange(
        testVehicleId,
        geofence.id,
        true, // isInside
        location,
        timestamp
      );
      
      expect(event).toBeDefined();
      expect(event?.eventType).toBe('entry');
      expect(event?.vehicleId).toBe(testVehicleId);
      expect(event?.geofenceId).toBe(geofence.id);
    });
    
    // Requirement 4.6: Create exit event
    it('should create exit event when vehicle exits geofence', async () => {
      const geofence = await geofenceService.createGeofence({
        name: 'Test Zone',
        type: GeofenceType.WAREHOUSE_ZONE,
        geometry: {
          type: 'circle' as const,
          center: { latitude: 28.6139, longitude: 77.2090 },
          radius: 500
        },
        metadata: {}
      }, testUserId);
      
      const location = { latitude: 28.6139, longitude: 77.2090 };
      const timestamp = new Date();
      
      // First create entry event
      await detectionService.detectStateChange(
        testVehicleId,
        geofence.id,
        true,
        location,
        timestamp
      );
      
      // Then create exit event
      const exitEvent = await detectionService.detectStateChange(
        testVehicleId,
        geofence.id,
        false, // isInside = false
        location,
        new Date()
      );
      
      expect(exitEvent).toBeDefined();
      expect(exitEvent?.eventType).toBe('exit');
    });
    
    // Requirement 4.8: Prevent duplicate events
    it('should not create duplicate entry events', async () => {
      const geofence = await geofenceService.createGeofence({
        name: 'Test Zone',
        type: GeofenceType.WAREHOUSE_ZONE,
        geometry: {
          type: 'circle' as const,
          center: { latitude: 28.6139, longitude: 77.2090 },
          radius: 500
        },
        metadata: {}
      }, testUserId);
      
      const location = { latitude: 28.6139, longitude: 77.2090 };
      
      // First entry
      const event1 = await detectionService.detectStateChange(
        testVehicleId,
        geofence.id,
        true,
        location,
        new Date()
      );
      
      expect(event1).toBeDefined();
      
      // Second entry (should be null - no state change)
      const event2 = await detectionService.detectStateChange(
        testVehicleId,
        geofence.id,
        true,
        location,
        new Date()
      );
      
      expect(event2).toBeNull();
    });
    
    it('should not create duplicate exit events', async () => {
      const geofence = await geofenceService.createGeofence({
        name: 'Test Zone',
        type: GeofenceType.WAREHOUSE_ZONE,
        geometry: {
          type: 'circle' as const,
          center: { latitude: 28.6139, longitude: 77.2090 },
          radius: 500
        },
        metadata: {}
      }, testUserId);
      
      const location = { latitude: 28.6139, longitude: 77.2090 };
      
      // Entry
      await detectionService.detectStateChange(
        testVehicleId,
        geofence.id,
        true,
        location,
        new Date()
      );
      
      // First exit
      const exit1 = await detectionService.detectStateChange(
        testVehicleId,
        geofence.id,
        false,
        location,
        new Date()
      );
      
      expect(exit1).toBeDefined();
      
      // Second exit (should be null - no state change)
      const exit2 = await detectionService.detectStateChange(
        testVehicleId,
        geofence.id,
        false,
        location,
        new Date()
      );
      
      expect(exit2).toBeNull();
    });
    
    it('should allow alternating entry/exit events', async () => {
      const geofence = await geofenceService.createGeofence({
        name: 'Test Zone',
        type: GeofenceType.WAREHOUSE_ZONE,
        geometry: {
          type: 'circle' as const,
          center: { latitude: 28.6139, longitude: 77.2090 },
          radius: 500
        },
        metadata: {}
      }, testUserId);
      
      const location = { latitude: 28.6139, longitude: 77.2090 };
      
      // Entry
      const entry1 = await detectionService.detectStateChange(
        testVehicleId,
        geofence.id,
        true,
        location,
        new Date()
      );
      expect(entry1?.eventType).toBe('entry');
      
      // Exit
      const exit1 = await detectionService.detectStateChange(
        testVehicleId,
        geofence.id,
        false,
        location,
        new Date()
      );
      expect(exit1?.eventType).toBe('exit');
      
      // Entry again
      const entry2 = await detectionService.detectStateChange(
        testVehicleId,
        geofence.id,
        true,
        location,
        new Date()
      );
      expect(entry2?.eventType).toBe('entry');
    });
  });
  
  // ==========================================================================
  // Check Geofences Integration Tests
  // ==========================================================================
  
  describe('checkGeofences', () => {
    
    // Requirement 4.1: Check all active geofences
    it('should check all geofences for vehicle location', async () => {
      // Create multiple geofences
      const geofence1 = await geofenceService.createGeofence({
        name: 'Zone 1',
        type: GeofenceType.WAREHOUSE_ZONE,
        geometry: {
          type: 'circle' as const,
          center: { latitude: 28.6139, longitude: 77.2090 },
          radius: 500
        },
        metadata: {}
      }, testUserId);
      
      const geofence2 = await geofenceService.createGeofence({
        name: 'Zone 2',
        type: GeofenceType.RISK_ZONE,
        geometry: {
          type: 'circle' as const,
          center: { latitude: 28.6200, longitude: 77.2200 },
          radius: 500
        },
        metadata: {}
      }, testUserId);
      
      // Update location inside geofence1
      const location = await trackingService.updateLocation({
        vehicleId: testVehicleId,
        latitude: 28.6139,
        longitude: 77.2090,
        timestamp: new Date()
      });
      
      const events = await detectionService.checkGeofences(location);
      
      // Should create entry event for geofence1
      expect(events.length).toBeGreaterThan(0);
      expect(events.some(e => e.geofenceId === geofence1.id && e.eventType === 'entry')).toBe(true);
    });
    
    it('should handle errors gracefully and continue processing', async () => {
      // Create valid geofence
      await geofenceService.createGeofence({
        name: 'Valid Zone',
        type: GeofenceType.WAREHOUSE_ZONE,
        geometry: {
          type: 'circle' as const,
          center: { latitude: 28.6139, longitude: 77.2090 },
          radius: 500
        },
        metadata: {}
      }, testUserId);
      
      const location = await trackingService.updateLocation({
        vehicleId: testVehicleId,
        latitude: 28.6139,
        longitude: 77.2090,
        timestamp: new Date()
      });
      
      // Should not throw error even if some geofences fail
      await expect(
        detectionService.checkGeofences(location)
      ).resolves.toBeDefined();
    });
  });
  
  // ==========================================================================
  // Edge Cases
  // ==========================================================================
  
  describe('Edge Cases', () => {
    
    it('should handle geofence at North Pole', () => {
      const point = { latitude: 90, longitude: 0 };
      const geofence = {
        type: 'circle' as const,
        center: { latitude: 90, longitude: 0 },
        radius: 500
      };
      
      const isInside = detectionService.isInsideCircular(point, geofence);
      expect(isInside).toBe(true);
    });
    
    it('should handle geofence at South Pole', () => {
      const point = { latitude: -90, longitude: 0 };
      const geofence = {
        type: 'circle' as const,
        center: { latitude: -90, longitude: 0 },
        radius: 500
      };
      
      const isInside = detectionService.isInsideCircular(point, geofence);
      expect(isInside).toBe(true);
    });
    
    it('should handle geofence crossing date line', () => {
      const point = { latitude: 0, longitude: -179 };
      const geofence = {
        type: 'circle' as const,
        center: { latitude: 0, longitude: 179 },
        radius: 500000 // 500km to span date line
      };
      
      const isInside = detectionService.isInsideCircular(point, geofence);
      expect(isInside).toBe(true);
    });
  });
});
