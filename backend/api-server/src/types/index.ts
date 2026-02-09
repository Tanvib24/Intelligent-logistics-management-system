// User roles
export enum UserRole {
  SUPER_ADMIN = 'Super_Admin',
  ADMIN = 'Admin',
  MSME_SELLER = 'MSME_Seller',
  MSME_BUYER = 'MSME_Buyer',
  DRIVER = 'Driver'
}

// JWT payload
export interface JWTPayload {
  userId: string;
  email: string;
  role: UserRole;
  msmeId?: string;
  driverId?: string;
  iat?: number;
  exp?: number;
}

// Request with authenticated user
export interface AuthRequest extends Express.Request {
  user?: JWTPayload;
}

// Standard API response
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  events?: string[];
  timestamp: string;
}

// Pagination
export interface PaginationParams {
  page: number;
  limit: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// User entity
export interface User {
  userId: string;
  email: string;
  passwordHash: string;
  name: string;
  role: UserRole;
  msmeId?: string;
  driverId?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt?: Date;
}

// Shipment statuses
export enum ShipmentStatus {
  CREATED = 'created',
  ASSIGNED = 'assigned',
  ROUTE_ASSIGNED = 'route_assigned',
  IN_TRANSIT = 'in_transit',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
  FAILED = 'failed'
}

// Driver statuses
export enum DriverStatus {
  AVAILABLE = 'available',
  ON_DELIVERY = 'on_delivery',
  UNAVAILABLE = 'unavailable',
  ON_LEAVE = 'on_leave',
  INACTIVE = 'inactive'
}

// Vehicle statuses
export enum VehicleStatus {
  AVAILABLE = 'available',
  IN_USE = 'in_use',
  MAINTENANCE = 'maintenance',
  INACTIVE = 'inactive'
}

// Warehouse statuses
export enum WarehouseStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive'
}

// Address
export interface Address {
  street: string;
  city: string;
  state: string;
  pincode: string;
  latitude?: number;
  longitude?: number;
}

// Shipment item
export interface ShipmentItem {
  productName: string;
  quantity: number;
  unit: string;
}

// Re-export geofence types
export * from './geofence.types';

// Re-export tracking types
export * from './tracking.types';
