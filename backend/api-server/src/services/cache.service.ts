import Redis from 'ioredis';
import crypto from 'crypto';

interface ShipmentFilters {
  status?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
}

interface CacheStats {
  hitRate: number;
  missRate: number;
  totalKeys: number;
  memoryUsage: number;
}

class CacheService {
  private redis: Redis | null = null;
  private isConnected: boolean = false;
  private hits: number = 0;
  private misses: number = 0;
  private inMemoryCache: Map<string, { value: any; expiry: number }> = new Map();

  constructor() {
    // Only connect to Redis if explicitly configured (not localhost)
    if (process.env.REDIS_URL && process.env.REDIS_URL !== 'redis://localhost:6379') {
      const redisUrl = process.env.REDIS_URL;
      
      this.redis = new Redis(redisUrl, {
        retryStrategy: (times) => {
          if (times > 10) {
            console.error('Redis: Max retry attempts reached, stopping reconnection');
            return null;
          }
          const delay = Math.min(times * 1000, 30000);
          console.log(`Redis: Reconnecting in ${delay}ms (attempt ${times})`);
          return delay;
        },
        maxRetriesPerRequest: 3,
        enableReadyCheck: true,
        lazyConnect: false,
        keyPrefix: 'msme:'
      });

      this.redis.on('connect', () => {
        this.isConnected = true;
        console.log('✅ Redis connected successfully');
      });

      this.redis.on('ready', () => {
        this.isConnected = true;
      console.log('✅ Redis ready to accept commands');
    });

    this.redis.on('error', (err) => {
      console.error('❌ Redis error:', err.message);
      this.isConnected = false;
    });

    this.redis.on('close', () => {
      console.log('⚠️  Redis connection closed');
      this.isConnected = false;
    });

    this.redis.on('reconnecting', () => {
      console.log('🔄 Redis reconnecting...');
    });
    } else {
      console.log('📦 Cache: Using in-memory cache (Redis not configured)');
    }
  }

  // Connection management
  isReady(): boolean {
    return this.isConnected;
  }

  async disconnect(): Promise<void> {
    try {
      await this.redis.quit();
      console.log('Redis disconnected gracefully');
    } catch (err) {
      console.error('Error disconnecting Redis:', err);
    }
  }

  // Basic cache operations
  async get<T>(key: string): Promise<T | null> {
    if (!this.redis || !this.isConnected) {
      // Use in-memory cache
      const cached = this.inMemoryCache.get(key);
      if (cached && cached.expiry > Date.now()) {
        this.hits++;
        return cached.value;
      }
      this.misses++;
      return null;
    }
    
    try {
      const data = await this.redis.get(key);
      if (data) {
        this.hits++;
        return JSON.parse(data);
      } else {
        this.misses++;
        return null;
      }
    } catch (err) {
      console.error('Cache get error:', err);
      this.misses++;
      return null;
    }
  }

  async set(key: string, value: any, ttlSeconds: number = 300): Promise<void> {
    if (!this.isConnected) return;
    
    try {
      await this.redis.setex(key, ttlSeconds, JSON.stringify(value));
    } catch (err) {
      console.error('Cache set error:', err);
    }
  }

  async del(key: string): Promise<void> {
    if (!this.isConnected) return;
    
    try {
      await this.redis.del(key);
    } catch (err) {
      console.error('Cache del error:', err);
    }
  }

  async delPattern(pattern: string): Promise<number> {
    if (!this.isConnected) return 0;
    
    try {
      let cursor = '0';
      let deletedCount = 0;
      
      // Use SCAN instead of KEYS for better performance
      do {
        const [nextCursor, keys] = await this.redis.scan(
          cursor,
          'MATCH',
          pattern,
          'COUNT',
          100
        );
        cursor = nextCursor;
        
        if (keys.length > 0) {
          const deleted = await this.redis.del(...keys);
          deletedCount += deleted;
        }
      } while (cursor !== '0');
      
      return deletedCount;
    } catch (err) {
      console.error('Cache delPattern error:', err);
      return 0;
    }
  }

  // Cache key generators
  getDashboardStatsKey(userId: string): string {
    return `dashboard:stats:${userId}`;
  }

  getShipmentListKey(
    userId: string,
    filters: ShipmentFilters,
    page: number,
    pageSize: number
  ): string {
    // Create a hash of filters for consistent key generation
    const filtersHash = this.hashFilters(filters);
    return `shipments:list:${userId}:${filtersHash}:${page}:${pageSize}`;
  }

  getVehicleListKey(msmeId: string): string {
    return `vehicles:list:${msmeId}`;
  }

  getDriverListKey(msmeId: string): string {
    return `drivers:list:${msmeId}`;
  }

  // Invalidation helpers
  async invalidateDashboardStats(userId: string): Promise<void> {
    try {
      const key = this.getDashboardStatsKey(userId);
      await this.del(key);
      console.log(`Cache invalidated: ${key}`);
    } catch (err) {
      console.error('Error invalidating dashboard stats:', err);
      // Don't throw - graceful degradation
    }
  }

  async invalidateShipmentLists(userId: string): Promise<void> {
    try {
      const pattern = `shipments:list:${userId}:*`;
      const deleted = await this.delPattern(pattern);
      console.log(`Cache invalidated: ${deleted} shipment list keys for user ${userId}`);
    } catch (err) {
      console.error('Error invalidating shipment lists:', err);
      // Don't throw - graceful degradation
    }
  }

  async invalidateVehicleLists(msmeId: string): Promise<void> {
    try {
      const key = this.getVehicleListKey(msmeId);
      await this.del(key);
      console.log(`Cache invalidated: ${key}`);
    } catch (err) {
      console.error('Error invalidating vehicle lists:', err);
      // Don't throw - graceful degradation
    }
  }

  async invalidateDriverLists(msmeId: string): Promise<void> {
    try {
      const key = this.getDriverListKey(msmeId);
      await this.del(key);
      console.log(`Cache invalidated: ${key}`);
    } catch (err) {
      console.error('Error invalidating driver lists:', err);
      // Don't throw - graceful degradation
    }
  }

  // Metrics
  async getCacheStats(): Promise<CacheStats> {
    const total = this.hits + this.misses;
    const hitRate = total > 0 ? (this.hits / total) * 100 : 0;
    const missRate = total > 0 ? (this.misses / total) * 100 : 0;

    let totalKeys = 0;
    let memoryUsage = 0;

    if (this.isConnected) {
      try {
        // Get total keys count
        const dbSize = await this.redis.dbsize();
        totalKeys = dbSize;

        // Get memory usage
        const info = await this.redis.info('memory');
        const match = info.match(/used_memory:(\d+)/);
        if (match) {
          memoryUsage = parseInt(match[1], 10);
        }
      } catch (err) {
        console.error('Error getting cache stats:', err);
      }
    }

    return {
      hitRate: parseFloat(hitRate.toFixed(2)),
      missRate: parseFloat(missRate.toFixed(2)),
      totalKeys,
      memoryUsage
    };
  }

  // Helper: Hash filters for consistent key generation
  private hashFilters(filters: ShipmentFilters): string {
    const normalized = JSON.stringify(filters, Object.keys(filters).sort());
    return crypto.createHash('md5').update(normalized).digest('hex').substring(0, 8);
  }
}

export const cacheService = new CacheService();
