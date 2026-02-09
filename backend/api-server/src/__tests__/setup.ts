/**
 * Test Setup
 * 
 * Global setup for Jest tests including database connection,
 * environment variables, and test utilities.
 */

import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import { pool } from '../config/database';

// Load test environment variables
dotenv.config({ path: '.env' });

// Set test environment
process.env.NODE_ENV = 'test';

// Global test timeout
jest.setTimeout(10000);

// Clean up after all tests
afterAll(async () => {
  // Close database connection
  await pool.end();
});

// Helper to clean up test data
export async function cleanupTestData() {
  // Delete test data in reverse order of dependencies
  await pool.query('DELETE FROM tracking.alerts WHERE TRUE');
  await pool.query('DELETE FROM tracking.geofence_events WHERE TRUE');
  await pool.query('DELETE FROM tracking.vehicle_locations WHERE TRUE');
  await pool.query('DELETE FROM tracking.tracking_sessions WHERE TRUE');
  await pool.query('DELETE FROM tracking.geofences WHERE TRUE');
}

// Helper to create test user
export async function createTestUser(role: string = 'Admin') {
  const query = `
    INSERT INTO core.users (user_id, username, email, password_hash, role)
    VALUES (gen_random_uuid(), $1, $2, $3, $4)
    RETURNING user_id
  `;
  
  const username = `test_${Date.now()}_${Math.random().toString(36).substring(7)}`;
  const email = `${username}@test.com`;
  const passwordHash = 'test_hash';
  
  const result = await pool.query(query, [username, email, passwordHash, role]);
  return result.rows[0].user_id;
}

// Helper to create test vehicle
export async function createTestVehicle() {
  const query = `
    INSERT INTO core.vehicles (vehicle_id, registration_number, vehicle_type, capacity, status)
    VALUES (gen_random_uuid(), $1, $2, $3, $4)
    RETURNING vehicle_id
  `;
  
  const regNumber = `TEST-${Date.now()}`;
  const result = await pool.query(query, [regNumber, 'Truck', 1000, 'available']);
  return result.rows[0].vehicle_id;
}

// Helper to create test shipment
export async function createTestShipment(vehicleId?: string) {
  const query = `
    INSERT INTO core.shipments (
      shipment_id,
      tracking_number,
      origin_warehouse_id,
      destination_address,
      status,
      vehicle_id
    )
    VALUES (
      gen_random_uuid(),
      $1,
      (SELECT warehouse_id FROM warehouse.warehouses LIMIT 1),
      $2,
      $3,
      $4
    )
    RETURNING shipment_id
  `;
  
  const trackingNumber = `TRACK-${Date.now()}`;
  const result = await pool.query(query, [
    trackingNumber,
    'Test Destination',
    'pending',
    vehicleId || null
  ]);
  return result.rows[0].shipment_id;
}

// Helper to generate test JWT token
export function generateTestToken(userId: string, role: string = 'Admin') {
  const secret = process.env.JWT_SECRET || 'test-secret';
  return jwt.sign(
    {
      id: userId,
      role: role
    },
    secret,
    { expiresIn: '1h' }
  );
}
