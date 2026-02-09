import { Router } from 'express';
import { getDashboardStats } from '../controllers/dashboard.controller';
import { authenticate } from '../middleware/auth.middleware';
import { cacheDashboardStats } from '../middleware/cache.middleware';

const router = Router();

// All dashboard routes require authentication
router.use(authenticate);

// GET /api/dashboard/stats - Get dashboard statistics (with caching)
router.get('/stats', cacheDashboardStats(), getDashboardStats);

export default router;
