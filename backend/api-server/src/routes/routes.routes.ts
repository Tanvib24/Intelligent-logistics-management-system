/**
 * Routes API Routes
 * 
 * Phase-1: Static route configuration endpoints
 */

import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import {
  getRoutes,
  getRoute,
  getRouteFallbacks,
  getVehicleRouteRecommendations,
  findAlternative
} from '../controllers/routes.controller';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Get all routes
router.get('/', getRoutes);

// Get route by ID
router.get('/:routeId', getRoute);

// Get fallback routes
router.get('/:routeId/fallbacks', getRouteFallbacks);

// Get route recommendations for vehicle
router.post('/recommendations', getVehicleRouteRecommendations);

// Find alternative route
router.post('/alternative', findAlternative);

export default router;
