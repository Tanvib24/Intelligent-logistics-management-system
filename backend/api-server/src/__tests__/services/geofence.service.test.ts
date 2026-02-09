/**
 * Geofence Service Tests
 * 
 * Tests for geofence CRUD operations, validation, and authorization.
 * 
 * Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7
 */

import { geofenceService } from '../../services/geofence.service';
import { GeofenceType } from '../../types/geofence.types';
import { cleanupTestData, createTestUser } from '../setup';

describe('GeofenceService', () => {
  let testUserId: string;
  let testUserId2: string;
  
  beforeAll(async () => {
    testUserId = await createTestUser('Admin');
    testUserId2 = await createTestUser('MSME_Seller');
  });
  
  afterEach(async () => {
    await cleanupTestData();
  });
  
  // ==========================================================================
  // Create Geofence Tests
  // ==========================================================================
  
  describe('createGeofence', () => {
    
    it('should create a circular geofence with valid data', async () => {
      const geofenceData = {
        name: 'Test Warehouse Zone',
        type: GeofenceType.WAREHOUSE_ZONE,
        geometry: {
          type: 'circle' as const,
          center: { latitude: 28.6139, longitude: 77.2090 },
          radius: 500
        },
        metadata: { description: 'Test zone' }
      };
      
      const geofence = await geofenceService.createGeofence(geofenceData, testUserId);
      
      expect(geofence).toBeDefined();
      expect(geofence.id).toBeDefined();
      expect(geofence.name).toBe('Test Warehouse Zone');
      expect(geofence.type).toBe(GeofenceType.WAREHOUSE_ZONE);
      expect(geofence.geometry.type).toBe('circle');
      expect(geofence.radius).toBe(500);
      expect(geofence.createdBy).toBe(testUserId);
    });
    
    it('should create a polygon geofence with valid data', async () => {
      const geofenceData = {
        name: 'Test Polygon Zone',
        type: GeofenceType.CUSTOM_ZONE,
        geometry: {
          type: 'polygon' as const,
          coordinates: [
            { latitude: 28.6139, longitude: 77.2090 },
            { latitude: 28.6150, longitude: 77.2100 },
            { latitude: 28.6140, longitude: 77.2110 },
            { latitude: 28.6139, longitude: 77.2090 } // Closed
          ]
        },
        metadata: {}
      };
      
      const geofence = await geofenceService.createGeofence(geofenceData, testUserId);
      
      expect(geofence).toBeDefined();
      expect(geofence.geometry.type).toBe('polygon');
      expect(geofence.radius).toBeNull();
    });
    
    // Requirement 2.1: Validate geometry type
    it('should reject invalid geometry type', async () => {
      const geofenceData = {
        name: 'Invalid Geofence',
        type: GeofenceType.CUSTOM_ZONE,
        geometry: {
          type: 'invalid' as any,
          center: { latitude: 28.6139, longitude: 77.2090 }
        },
        metadata: {}
      };
      
      await expect(
        geofenceService.createGeofence(geofenceData, testUserId)
      ).rejects.toThrow('Geometry type must be either "circle" or "polygon"');
    });
    
    // Requirement 2.2: Validate circular radius bounds
    it('should reject circular geofence with radius < 50m', async () => {
      const geofenceData = {
        name: 'Too Small',
        type: GeofenceType.CUSTOM_ZONE,
        geometry: {
          type: 'circle' as const,
          center: { latitude: 28.6139, longitude: 77.2090 },
          radius: 30
        },
        metadata: {}
      };
      
      await expect(
        geofenceService.createGeofence(geofenceData, testUserId)
      ).rejects.toThrow('radius must be between 50 and 2000 meters');
    });
    
    it('should reject circular geofence with radius > 2000m', async () => {
      const geofenceData = {
        name: 'Too Large',
        type: GeofenceType.CUSTOM_ZONE,
        geometry: {
          type: 'circle' as const,
          center: { latitude: 28.6139, longitude: 77.2090 },
          radius: 3000
        },
        metadata: {}
      };
      
      await expect(
        geofenceService.createGeofence(geofenceData, testUserId)
      ).rejects.toThrow('radius must be between 50 and 2000 meters');
    });
    
    it('should accept circular geofence with radius = 50m (boundary)', async () => {
      const geofenceData = {
        name: 'Min Radius',
        type: GeofenceType.CUSTOM_ZONE,
        geometry: {
          type: 'circle' as const,
          center: { latitude: 28.6139, longitude: 77.2090 },
          radius: 50
        },
        metadata: {}
      };
      
      const geofence = await geofenceService.createGeofence(geofenceData, testUserId);
      expect(geofence.radius).toBe(50);
    });
    
    it('should accept circular geofence with radius = 2000m (boundary)', async () => {
      const geofenceData = {
        name: 'Max Radius',
        type: GeofenceType.CUSTOM_ZONE,
        geometry: {
          type: 'circle' as const,
          center: { latitude: 28.6139, longitude: 77.2090 },
          radius: 2000
        },
        metadata: {}
      };
      
      const geofence = await geofenceService.createGeofence(geofenceData, testUserId);
      expect(geofence.radius).toBe(2000);
    });
    
    // Requirement 2.3: Validate polygon vertices
    it('should reject polygon with < 3 vertices', async () => {
      const geofenceData = {
        name: 'Invalid Polygon',
        type: GeofenceType.CUSTOM_ZONE,
        geometry: {
          type: 'polygon' as const,
          coordinates: [
            { latitude: 28.6139, longitude: 77.2090 },
            { latitude: 28.6150, longitude: 77.2100 }
          ]
        },
        metadata: {}
      };
      
      await expect(
        geofenceService.createGeofence(geofenceData, testUserId)
      ).rejects.toThrow('must have at least 3 vertices');
    });
    
    it('should auto-close polygon if not closed', async () => {
      const geofenceData = {
        name: 'Unclosed Polygon',
        type: GeofenceType.CUSTOM_ZONE,
        geometry: {
          type: 'polygon' as const,
          coordinates: [
            { latitude: 28.6139, longitude: 77.2090 },
            { latitude: 28.6150, longitude: 77.2100 },
            { latitude: 28.6140, longitude: 77.2110 }
            // Not closed
          ]
        },
        metadata: {}
      };
      
      const geofence = await geofenceService.createGeofence(geofenceData, testUserId);
      expect(geofence).toBeDefined();
      // Polygon should be auto-closed
    });
    
    // Requirement 2.4: Validate geofence type
    it('should reject invalid geofence type', async () => {
      const geofenceData = {
        name: 'Invalid Type',
        type: 'invalid_type' as any,
        geometry: {
          type: 'circle' as const,
          center: { latitude: 28.6139, longitude: 77.2090 },
          radius: 500
        },
        metadata: {}
      };
      
      await expect(
        geofenceService.createGeofence(geofenceData, testUserId)
      ).rejects.toThrow('Geofence type must be one of');
    });
    
    it('should accept all valid geofence types', async () => {
      const types = [
        GeofenceType.WAREHOUSE_ZONE,
        GeofenceType.BUYER_LOCATION,
        GeofenceType.RISK_ZONE,
        GeofenceType.CUSTOM_ZONE
      ];
      
      for (const type of types) {
        const geofenceData = {
          name: `Test ${type}`,
          type,
          geometry: {
            type: 'circle' as const,
            center: { latitude: 28.6139, longitude: 77.2090 },
            radius: 500
          },
          metadata: {}
        };
        
        const geofence = await geofenceService.createGeofence(geofenceData, testUserId);
        expect(geofence.type).toBe(type);
      }
    });
    
    // Coordinate validation
    it('should reject invalid latitude', async () => {
      const geofenceData = {
        name: 'Invalid Lat',
        type: GeofenceType.CUSTOM_ZONE,
        geometry: {
          type: 'circle' as const,
          center: { latitude: 95, longitude: 77.2090 },
          radius: 500
        },
        metadata: {}
      };
      
      await expect(
        geofenceService.createGeofence(geofenceData, testUserId)
      ).rejects.toThrow('Latitude must be between -90 and 90');
    });
    
    it('should reject invalid longitude', async () => {
      const geofenceData = {
        name: 'Invalid Lon',
        type: GeofenceType.CUSTOM_ZONE,
        geometry: {
          type: 'circle' as const,
          center: { latitude: 28.6139, longitude: 200 },
          radius: 500
        },
        metadata: {}
      };
      
      await expect(
        geofenceService.createGeofence(geofenceData, testUserId)
      ).rejects.toThrow('Longitude must be between -180 and 180');
    });
  });
  
  // ==========================================================================
  // Get Geofence Tests
  // ==========================================================================
  
  describe('getGeofence', () => {
    
    it('should retrieve geofence by ID', async () => {
      const geofenceData = {
        name: 'Test Zone',
        type: GeofenceType.WAREHOUSE_ZONE,
        geometry: {
          type: 'circle' as const,
          center: { latitude: 28.6139, longitude: 77.2090 },
          radius: 500
        },
        metadata: {}
      };
      
      const created = await geofenceService.createGeofence(geofenceData, testUserId);
      const retrieved = await geofenceService.getGeofence(created.id);
      
      expect(retrieved).toBeDefined();
      expect(retrieved?.id).toBe(created.id);
      expect(retrieved?.name).toBe('Test Zone');
    });
    
    it('should return null for non-existent geofence', async () => {
      const result = await geofenceService.getGeofence('00000000-0000-0000-0000-000000000000');
      expect(result).toBeNull();
    });
    
    it('should not return soft-deleted geofence', async () => {
      const geofenceData = {
        name: 'To Delete',
        type: GeofenceType.CUSTOM_ZONE,
        geometry: {
          type: 'circle' as const,
          center: { latitude: 28.6139, longitude: 77.2090 },
          radius: 500
        },
        metadata: {}
      };
      
      const created = await geofenceService.createGeofence(geofenceData, testUserId);
      await geofenceService.deleteGeofence(created.id, testUserId, 'Admin');
      
      const retrieved = await geofenceService.getGeofence(created.id);
      expect(retrieved).toBeNull();
    });
  });
  
  // ==========================================================================
  // Update Geofence Tests
  // ==========================================================================
  
  describe('updateGeofence', () => {
    
    // Requirement 2.6: Authorization check
    it('should allow owner to update geofence', async () => {
      const geofenceData = {
        name: 'Original Name',
        type: GeofenceType.CUSTOM_ZONE,
        geometry: {
          type: 'circle' as const,
          center: { latitude: 28.6139, longitude: 77.2090 },
          radius: 500
        },
        metadata: {}
      };
      
      const created = await geofenceService.createGeofence(geofenceData, testUserId2);
      
      const updated = await geofenceService.updateGeofence(
        created.id,
        { name: 'Updated Name' },
        testUserId2,
        'MSME_Seller'
      );
      
      expect(updated.name).toBe('Updated Name');
    });
    
    it('should allow Admin to update any geofence', async () => {
      const geofenceData = {
        name: 'Original Name',
        type: GeofenceType.CUSTOM_ZONE,
        geometry: {
          type: 'circle' as const,
          center: { latitude: 28.6139, longitude: 77.2090 },
          radius: 500
        },
        metadata: {}
      };
      
      const created = await geofenceService.createGeofence(geofenceData, testUserId2);
      
      const updated = await geofenceService.updateGeofence(
        created.id,
        { name: 'Admin Updated' },
        testUserId,
        'Admin'
      );
      
      expect(updated.name).toBe('Admin Updated');
    });
    
    it('should reject update by non-owner non-admin', async () => {
      const geofenceData = {
        name: 'Original Name',
        type: GeofenceType.CUSTOM_ZONE,
        geometry: {
          type: 'circle' as const,
          center: { latitude: 28.6139, longitude: 77.2090 },
          radius: 500
        },
        metadata: {}
      };
      
      const created = await geofenceService.createGeofence(geofenceData, testUserId);
      
      await expect(
        geofenceService.updateGeofence(
          created.id,
          { name: 'Unauthorized Update' },
          testUserId2,
          'MSME_Seller'
        )
      ).rejects.toThrow('permission to modify');
    });
  });
  
  // ==========================================================================
  // Delete Geofence Tests
  // ==========================================================================
  
  describe('deleteGeofence', () => {
    
    // Requirement 2.7: Soft delete
    it('should soft delete geofence', async () => {
      const geofenceData = {
        name: 'To Delete',
        type: GeofenceType.CUSTOM_ZONE,
        geometry: {
          type: 'circle' as const,
          center: { latitude: 28.6139, longitude: 77.2090 },
          radius: 500
        },
        metadata: {}
      };
      
      const created = await geofenceService.createGeofence(geofenceData, testUserId);
      await geofenceService.deleteGeofence(created.id, testUserId, 'Admin');
      
      const retrieved = await geofenceService.getGeofence(created.id);
      expect(retrieved).toBeNull();
    });
    
    it('should allow owner to delete geofence', async () => {
      const geofenceData = {
        name: 'To Delete',
        type: GeofenceType.CUSTOM_ZONE,
        geometry: {
          type: 'circle' as const,
          center: { latitude: 28.6139, longitude: 77.2090 },
          radius: 500
        },
        metadata: {}
      };
      
      const created = await geofenceService.createGeofence(geofenceData, testUserId2);
      
      await expect(
        geofenceService.deleteGeofence(created.id, testUserId2, 'MSME_Seller')
      ).resolves.not.toThrow();
    });
    
    it('should reject delete by non-owner non-admin', async () => {
      const geofenceData = {
        name: 'To Delete',
        type: GeofenceType.CUSTOM_ZONE,
        geometry: {
          type: 'circle' as const,
          center: { latitude: 28.6139, longitude: 77.2090 },
          radius: 500
        },
        metadata: {}
      };
      
      const created = await geofenceService.createGeofence(geofenceData, testUserId);
      
      await expect(
        geofenceService.deleteGeofence(created.id, testUserId2, 'MSME_Seller')
      ).rejects.toThrow('permission to delete');
    });
  });
  
  // ==========================================================================
  // List Geofences Tests
  // ==========================================================================
  
  describe('listGeofences', () => {
    
    it('should list all geofences', async () => {
      // Create multiple geofences
      for (let i = 0; i < 3; i++) {
        await geofenceService.createGeofence({
          name: `Zone ${i}`,
          type: GeofenceType.CUSTOM_ZONE,
          geometry: {
            type: 'circle' as const,
            center: { latitude: 28.6139, longitude: 77.2090 },
            radius: 500
          },
          metadata: {}
        }, testUserId);
      }
      
      const geofences = await geofenceService.listGeofences();
      expect(geofences.length).toBeGreaterThanOrEqual(3);
    });
    
    it('should filter by type', async () => {
      await geofenceService.createGeofence({
        name: 'Warehouse',
        type: GeofenceType.WAREHOUSE_ZONE,
        geometry: {
          type: 'circle' as const,
          center: { latitude: 28.6139, longitude: 77.2090 },
          radius: 500
        },
        metadata: {}
      }, testUserId);
      
      await geofenceService.createGeofence({
        name: 'Risk',
        type: GeofenceType.RISK_ZONE,
        geometry: {
          type: 'circle' as const,
          center: { latitude: 28.6139, longitude: 77.2090 },
          radius: 500
        },
        metadata: {}
      }, testUserId);
      
      const warehouses = await geofenceService.listGeofences({ 
        type: GeofenceType.WAREHOUSE_ZONE 
      });
      
      expect(warehouses.every(g => g.type === GeofenceType.WAREHOUSE_ZONE)).toBe(true);
    });
    
    it('should filter by creator', async () => {
      await geofenceService.createGeofence({
        name: 'User1 Zone',
        type: GeofenceType.CUSTOM_ZONE,
        geometry: {
          type: 'circle' as const,
          center: { latitude: 28.6139, longitude: 77.2090 },
          radius: 500
        },
        metadata: {}
      }, testUserId);
      
      await geofenceService.createGeofence({
        name: 'User2 Zone',
        type: GeofenceType.CUSTOM_ZONE,
        geometry: {
          type: 'circle' as const,
          center: { latitude: 28.6139, longitude: 77.2090 },
          radius: 500
        },
        metadata: {}
      }, testUserId2);
      
      const user1Geofences = await geofenceService.listGeofences({ 
        createdBy: testUserId 
      });
      
      expect(user1Geofences.every(g => g.createdBy === testUserId)).toBe(true);
    });
  });
});
