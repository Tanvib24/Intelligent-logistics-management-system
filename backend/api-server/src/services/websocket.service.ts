/**
 * WebSocket Service
 * 
 * Handles Socket.IO server setup, authentication, and real-time event broadcasting
 * 
 * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 11.6
 */

import { Server as HTTPServer } from 'http';
import { Server, Socket } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import Redis from 'ioredis';
import { verifyToken } from '../utils/auth';
import { JWTPayload, UserRole } from '../types';
import { Point } from '../types/geofence.types';

// ============================================================================
// WebSocket Types
// ============================================================================

interface AuthenticatedSocket extends Socket {
  user?: JWTPayload;
}

interface LocationUpdatePayload {
  vehicleId: string;
  location: Point;
  speed: number | null;
  heading: number | null;
  timestamp: Date;
}

interface GeofenceEventPayload {
  eventId: string;
  geofenceId: string;
  geofenceName: string;
  vehicleId: string;
  eventType: 'entry' | 'exit';
  timestamp: Date;
  location: Point;
}

interface AlertPayload {
  alertId: string;
  type: string;
  priority: 'high' | 'medium' | 'low';
  message: string;
  timestamp: Date;
  metadata?: any;
}

// ============================================================================
// WebSocket Service
// ============================================================================

export class WebSocketService {
  private io: Server | null = null;
  private pubClient: Redis | null = null;
  private subClient: Redis | null = null;
  
  /**
   * Initialize Socket.IO server with Redis adapter
   * 
   * Requirements:
   * - 5.1: Establish WebSocket connections using Socket.IO
   * - 11.6: Use Redis pub/sub for horizontal scaling
   */
  async initialize(httpServer: HTTPServer): Promise<void> {
    // Create Socket.IO server
    this.io = new Server(httpServer, {
      cors: {
        origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
        credentials: true,
      },
      transports: ['websocket', 'polling'],
    });
    
    // Set up Redis adapter for horizontal scaling (optional)
    if (process.env.REDIS_HOST && process.env.REDIS_HOST !== 'localhost') {
      try {
        this.pubClient = new Redis({
          host: process.env.REDIS_HOST,
          port: parseInt(process.env.REDIS_PORT || '6379'),
          password: process.env.REDIS_PASSWORD,
        });
        
        this.subClient = this.pubClient.duplicate();
        
        this.io.adapter(createAdapter(this.pubClient, this.subClient));
        
        console.log('Socket.IO Redis adapter configured');
      } catch (error) {
        console.error('Failed to configure Redis adapter:', error);
        console.log('Socket.IO will run without Redis adapter');
      }
    } else {
      console.log('Socket.IO running without Redis (single instance mode)');
    }
    
    // Set up authentication middleware
    this.io.use(this.authenticationMiddleware.bind(this));
    
    // Handle connections
    this.io.on('connection', this.handleConnection.bind(this));
    
    console.log('Socket.IO server initialized');
  }
  
  /**
   * Authentication middleware for WebSocket connections
   * 
   * Requirement 5.2: Authenticate WebSocket connections using JWT tokens
   */
  private authenticationMiddleware(socket: AuthenticatedSocket, next: (err?: Error) => void): void {
    try {
      // Get token from handshake auth or query
      const token = socket.handshake.auth.token || socket.handshake.query.token;
      
      if (!token) {
        return next(new Error('Authentication token required'));
      }
      
      // Verify JWT token
      const payload = verifyToken(token as string);
      
      // Attach user to socket
      socket.user = payload;
      
      next();
    } catch (error) {
      next(new Error('Invalid or expired token'));
    }
  }
  
  /**
   * Handle new WebSocket connection
   * 
   * Requirements:
   * - 5.3: Validate user permissions for subscriptions
   * - 5.6: Support subscription channels
   * - 5.7: Clean up on disconnect
   */
  private handleConnection(socket: AuthenticatedSocket): void {
    const user = socket.user;
    
    if (!user) {
      socket.disconnect();
      return;
    }
    
    console.log(`WebSocket connected: ${user.userId} (${user.role})`);
    
    // Handle subscription requests
    socket.on('subscribe_vehicle', (vehicleId: string) => {
      this.handleVehicleSubscription(socket, vehicleId);
    });
    
    socket.on('subscribe_shipment', (shipmentId: string) => {
      this.handleShipmentSubscription(socket, shipmentId);
    });
    
    socket.on('subscribe_all', () => {
      this.handleAllVehiclesSubscription(socket);
    });
    
    socket.on('unsubscribe', (channel: string) => {
      this.handleUnsubscribe(socket, channel);
    });
    
    // Handle disconnection
    socket.on('disconnect', () => {
      console.log(`WebSocket disconnected: ${user.userId}`);
      // Socket.IO automatically cleans up rooms on disconnect
    });
    
    // Send connection status
    socket.emit('connection_status', {
      status: 'connected',
      userId: user.userId,
      role: user.role,
      timestamp: new Date(),
    });
  }
  
  /**
   * Handle vehicle subscription
   * 
   * Requirement 5.3: Validate user has permission to view vehicle
   */
  private handleVehicleSubscription(socket: AuthenticatedSocket, vehicleId: string): void {
    const user = socket.user!;
    
    // TODO: Add proper authorization check
    // - Admin: can subscribe to any vehicle
    // - MSME_Seller: can subscribe to vehicles for their shipments
    // - MSME_Buyer: can subscribe to vehicles for purchased shipments
    // - Driver: can subscribe to own vehicle only
    
    // For now, allow all authenticated users
    const channel = `vehicle:${vehicleId}`;
    socket.join(channel);
    
    socket.emit('subscription_confirmed', {
      channel,
      vehicleId,
      timestamp: new Date(),
    });
    
    console.log(`User ${user.userId} subscribed to ${channel}`);
  }
  
  /**
   * Handle shipment subscription
   * 
   * Requirement 5.3: Validate user has permission to view shipment
   */
  private handleShipmentSubscription(socket: AuthenticatedSocket, shipmentId: string): void {
    const user = socket.user!;
    
    // TODO: Add proper authorization check
    // - Admin: can subscribe to any shipment
    // - MSME_Seller: can subscribe to own shipments
    // - MSME_Buyer: can subscribe to purchased shipments
    
    // For now, allow all authenticated users
    const channel = `shipment:${shipmentId}`;
    socket.join(channel);
    
    socket.emit('subscription_confirmed', {
      channel,
      shipmentId,
      timestamp: new Date(),
    });
    
    console.log(`User ${user.userId} subscribed to ${channel}`);
  }
  
  /**
   * Handle all vehicles subscription (Admin only)
   * 
   * Requirement 5.6: Support 'all_vehicles' channel for Admin only
   */
  private handleAllVehiclesSubscription(socket: AuthenticatedSocket): void {
    const user = socket.user!;
    
    // Only Admin and Super_Admin can subscribe to all vehicles
    if (user.role !== UserRole.ADMIN && user.role !== UserRole.SUPER_ADMIN) {
      socket.emit('subscription_error', {
        error: 'Insufficient permissions',
        message: 'Only administrators can subscribe to all vehicles',
      });
      return;
    }
    
    const channel = 'all_vehicles';
    socket.join(channel);
    
    socket.emit('subscription_confirmed', {
      channel,
      timestamp: new Date(),
    });
    
    console.log(`Admin ${user.userId} subscribed to ${channel}`);
  }
  
  /**
   * Handle unsubscribe request
   */
  private handleUnsubscribe(socket: AuthenticatedSocket, channel: string): void {
    socket.leave(channel);
    
    socket.emit('unsubscribe_confirmed', {
      channel,
      timestamp: new Date(),
    });
    
    console.log(`User ${socket.user!.userId} unsubscribed from ${channel}`);
  }
  
  /**
   * Broadcast location update to subscribed clients
   * 
   * Requirements:
   * - 3.6: Broadcast location updates via WebSocket
   * - 5.4: Emit location_update event within 100ms
   */
  broadcastLocationUpdate(payload: LocationUpdatePayload): void {
    if (!this.io) {
      console.error('Socket.IO not initialized');
      return;
    }
    
    const { vehicleId } = payload;
    
    // Broadcast to vehicle-specific channel
    this.io.to(`vehicle:${vehicleId}`).emit('location_update', payload);
    
    // Broadcast to all_vehicles channel (Admin only)
    this.io.to('all_vehicles').emit('location_update', payload);
    
    // TODO: Also broadcast to shipment channel if vehicle is on active shipment
  }
  
  /**
   * Broadcast geofence event to subscribed clients
   * 
   * Requirement 5.5: Emit geofence_event event to subscribed clients
   */
  broadcastGeofenceEvent(payload: GeofenceEventPayload): void {
    if (!this.io) {
      console.error('Socket.IO not initialized');
      return;
    }
    
    const { vehicleId } = payload;
    
    // Broadcast to vehicle-specific channel
    this.io.to(`vehicle:${vehicleId}`).emit('geofence_event', payload);
    
    // Broadcast to all_vehicles channel (Admin only)
    this.io.to('all_vehicles').emit('geofence_event', payload);
    
    // TODO: Also broadcast to shipment channel if vehicle is on active shipment
  }
  
  /**
   * Broadcast alert to subscribed clients
   */
  broadcastAlert(payload: AlertPayload): void {
    if (!this.io) {
      console.error('Socket.IO not initialized');
      return;
    }
    
    // Broadcast to all connected clients
    // TODO: Add role-based filtering for alerts
    this.io.emit('alert', payload);
  }
  
  /**
   * Get Socket.IO server instance
   */
  getIO(): Server | null {
    return this.io;
  }
  
  /**
   * Close WebSocket server and Redis connections
   */
  async close(): Promise<void> {
    if (this.io) {
      this.io.close();
      console.log('Socket.IO server closed');
    }
    
    if (this.pubClient) {
      await this.pubClient.quit();
      console.log('Redis pub client closed');
    }
    
    if (this.subClient) {
      await this.subClient.quit();
      console.log('Redis sub client closed');
    }
  }
}

// Export singleton instance
export const websocketService = new WebSocketService();
