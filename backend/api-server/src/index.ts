// Load environment variables FIRST before any other imports
import dotenv from 'dotenv';
dotenv.config();

import { createServer } from 'http';
import app from './app';
import { testSupabaseConnection } from './config/supabase';
import { websocketService } from './services/websocket.service';

const PORT = process.env.PORT || 3000;

// Start server
const startServer = async () => {
  try {
    // Test Supabase connection only (no PostgreSQL)
    console.log('🔄 Testing Supabase connection...');
    const supabaseConnected = await testSupabaseConnection();
    
    if (supabaseConnected) {
      console.log('✅ Database: Supabase (REST API + Auth)');
    } else {
      console.log('⚠️  Supabase connection had warnings, but continuing...');
    }
    
    // Create HTTP server
    const httpServer = createServer(app);
    
    // Initialize WebSocket server
    await websocketService.initialize(httpServer);
    
    // Start HTTP server
    httpServer.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`WebSocket server ready`);
    });
    
    // Graceful shutdown
    const gracefulShutdown = async (signal: string) => {
      console.log(`\n${signal} received. Starting graceful shutdown...`);
      
      httpServer.close(async () => {
        console.log('HTTP server closed');
        
        await websocketService.close();
        console.log('WebSocket server closed');
        
        console.log('Supabase connections closed');
        
        process.exit(0);
      });
      
      // Force shutdown after 10 seconds
      setTimeout(() => {
        console.error('Forced shutdown after timeout');
        process.exit(1);
      }, 10000);
    };
    
    // Handle shutdown signals
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
    
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
