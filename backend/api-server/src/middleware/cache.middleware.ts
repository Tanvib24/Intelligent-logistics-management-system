import { Request, Response, NextFunction } from 'express';
import { cacheService } from '../services/cache.service';

// Generic cache middleware factory
export function cacheResponse(
  keyGenerator: (req: Request) => string,
  ttlSeconds: number
) {
  return async (req: Request, res: Response, next: NextFunction) => {
    // Skip caching if Redis is not connected
    if (!cacheService.isReady()) {
      return next();
    }

    const cacheKey = keyGenerator(req);

    try {
      // Try to get cached data
      const cachedData = await cacheService.get(cacheKey);

      if (cachedData) {
        // Cache hit - return cached data
        res.setHeader('X-Cache-Status', 'HIT');
        return res.status(200).json(cachedData);
      }

      // Cache miss - continue to controller
      res.setHeader('X-Cache-Status', 'MISS');

      // Store original json method
      const originalJson = res.json.bind(res);

      // Override json method to cache the response
      res.json = function (data: any) {
        // Only cache successful responses (status 200)
        if (res.statusCode === 200) {
          cacheService.set(cacheKey, data, ttlSeconds).catch((err) => {
            console.error('Error caching response:', err);
          });
        }

        // Call original json method
        return originalJson(data);
      };

      next();
    } catch (err) {
      console.error('Cache middleware error:', err);
      // On error, continue without caching
      next();
    }
  };
}

// Dashboard stats cache middleware (5 min TTL)
export function cacheDashboardStats() {
  return cacheResponse((req: Request) => {
    const userId = (req as any).user?.id || 'anonymous';
    return cacheService.getDashboardStatsKey(userId);
  }, 300); // 5 minutes
}

// Shipment list cache middleware (2 min TTL)
export function cacheShipmentList() {
  return cacheResponse((req: Request) => {
    const userId = (req as any).user?.id || 'anonymous';
    const filters = {
      status: req.query.status as string,
      startDate: req.query.startDate as string,
      endDate: req.query.endDate as string,
      search: req.query.search as string
    };
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 10;
    
    return cacheService.getShipmentListKey(userId, filters, page, pageSize);
  }, 120); // 2 minutes
}

// Vehicle list cache middleware (10 min TTL)
export function cacheVehicleList() {
  return cacheResponse((req: Request) => {
    const msmeId = (req as any).user?.msmeId || 'default';
    return cacheService.getVehicleListKey(msmeId);
  }, 600); // 10 minutes
}

// Driver list cache middleware (10 min TTL)
export function cacheDriverList() {
  return cacheResponse((req: Request) => {
    const msmeId = (req as any).user?.msmeId || 'default';
    return cacheService.getDriverListKey(msmeId);
  }, 600); // 10 minutes
}
