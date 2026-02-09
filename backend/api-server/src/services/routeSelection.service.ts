/**
 * Route Selection Service
 * 
 * PHASE-1 IMPLEMENTATION
 * - Static route configuration
 * - No dynamic pathfinding algorithms
 * - Vehicle-aware route recommendations
 * - Deterministic and auditable
 * 
 * CORE PRINCIPLE: Routes are predefined labels, not computed paths
 */

import routesConfig from '../config/routes.config.json';

// ==========================================================================
// Types
// ==========================================================================

interface RouteWaypoint {
  lat: number;
  lng: number;
  name: string;
}

interface RouteCharacteristics {
  estimated_duration_minutes: number;
  estimated_distance_km: number;
  road_quality: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR';
  traffic_pattern: 'LOW' | 'MODERATE' | 'HIGH';
  suitable_for_vehicle_types: string[];
}

interface RouteRestrictions {
  max_vehicle_height_meters: number | null;
  max_vehicle_weight_kg: number | null;
  time_restrictions: {
    start: string;
    end: string;
  } | null;
}

interface Route {
  route_id: string;
  route_name: string;
  route_type: 'FASTEST' | 'SAFE' | 'HEAVY_VEHICLE' | 'AVOID_RESTRICTIONS';
  origin: {
    name: string;
    coordinates: number[];
  };
  destination: {
    name: string;
    coordinates: number[];
  };
  waypoints: RouteWaypoint[];
  characteristics: RouteCharacteristics;
  restrictions: RouteRestrictions;
  metadata: any;
}

interface VehicleInfo {
  vehicle_id: string;
  vehicle_type: string;
  vehicle_height_meters?: number;
  vehicle_weight_kg?: number;
}

interface RouteRecommendation {
  route: Route;
  compatibility_score: number;
  compatibility_reasons: string[];
  warnings: string[];
  is_recommended: boolean;
}

// ==========================================================================
// Route Selection Logic
// ==========================================================================

/**
 * Get all available routes
 */
export function getAllRoutes(): Route[] {
  return routesConfig.routes as Route[];
}

/**
 * Get route by ID
 */
export function getRouteById(routeId: string): Route | null {
  const routes = routesConfig.routes as Route[];
  return routes.find(r => r.route_id === routeId) || null;
}

/**
 * Get fallback routes for a given route
 */
export function getFallbackRoutes(routeId: string): Route[] {
  const assignments = routesConfig.route_assignments as any;
  const fallbackIds = assignments[routeId]?.fallbacks || [];
  
  const routes = routesConfig.routes as Route[];
  return fallbackIds
    .map((id: string) => routes.find(r => r.route_id === id))
    .filter((r: Route | undefined): r is Route => r !== undefined);
}

/**
 * Check if vehicle is compatible with route
 */
export function isVehicleCompatible(vehicle: VehicleInfo, route: Route): {
  compatible: boolean;
  reasons: string[];
} {
  const reasons: string[] = [];
  let compatible = true;

  // Check vehicle type compatibility
  if (!route.characteristics.suitable_for_vehicle_types.includes(vehicle.vehicle_type)) {
    compatible = false;
    reasons.push(`Vehicle type '${vehicle.vehicle_type}' not suitable for this route`);
  }

  // Check height restrictions
  if (route.restrictions.max_vehicle_height_meters && vehicle.vehicle_height_meters) {
    if (vehicle.vehicle_height_meters > route.restrictions.max_vehicle_height_meters) {
      compatible = false;
      reasons.push(
        `Vehicle height ${vehicle.vehicle_height_meters}m exceeds route limit ${route.restrictions.max_vehicle_height_meters}m`
      );
    }
  }

  // Check weight restrictions
  if (route.restrictions.max_vehicle_weight_kg && vehicle.vehicle_weight_kg) {
    if (vehicle.vehicle_weight_kg > route.restrictions.max_vehicle_weight_kg) {
      compatible = false;
      reasons.push(
        `Vehicle weight ${vehicle.vehicle_weight_kg}kg exceeds route limit ${route.restrictions.max_vehicle_weight_kg}kg`
      );
    }
  }

  // Check time restrictions
  if (route.restrictions.time_restrictions) {
    const currentTime = new Date().toTimeString().substring(0, 5);
    const { start, end } = route.restrictions.time_restrictions;
    
    if (currentTime < start || currentTime > end) {
      compatible = false;
      reasons.push(`Route only available between ${start} and ${end}`);
    }
  }

  if (compatible) {
    reasons.push('Vehicle meets all route requirements');
  }

  return { compatible, reasons };
}

/**
 * Get route recommendations for a vehicle
 * Returns routes sorted by compatibility score
 */
export function getRouteRecommendations(vehicle: VehicleInfo): RouteRecommendation[] {
  const routes = routesConfig.routes as Route[];
  const recommendations: RouteRecommendation[] = [];

  for (const route of routes) {
    const { compatible, reasons } = isVehicleCompatible(vehicle, route);
    const warnings: string[] = [];
    let score = 0;

    if (compatible) {
      // Base score for compatibility
      score = 50;

      // Bonus for vehicle type match
      if (route.characteristics.suitable_for_vehicle_types.includes(vehicle.vehicle_type)) {
        score += 20;
      }

      // Bonus for route quality
      const qualityScores = { EXCELLENT: 15, GOOD: 10, FAIR: 5, POOR: 0 };
      score += qualityScores[route.characteristics.road_quality] || 0;

      // Penalty for high traffic
      const trafficPenalties = { LOW: 0, MODERATE: -5, HIGH: -10 };
      score += trafficPenalties[route.characteristics.traffic_pattern] || 0;

      // Bonus for faster routes
      if (route.route_type === 'FASTEST') {
        score += 10;
      }

      // Warnings for marginal compatibility
      if (route.restrictions.max_vehicle_height_meters && vehicle.vehicle_height_meters) {
        const clearance = route.restrictions.max_vehicle_height_meters - vehicle.vehicle_height_meters;
        if (clearance < 0.5) {
          warnings.push(`Low height clearance: only ${clearance.toFixed(2)}m margin`);
          score -= 5;
        }
      }

      if (route.restrictions.max_vehicle_weight_kg && vehicle.vehicle_weight_kg) {
        const weightMargin = route.restrictions.max_vehicle_weight_kg - vehicle.vehicle_weight_kg;
        const marginPercent = (weightMargin / route.restrictions.max_vehicle_weight_kg) * 100;
        if (marginPercent < 10) {
          warnings.push(`Low weight margin: only ${marginPercent.toFixed(1)}% under limit`);
          score -= 5;
        }
      }
    }

    recommendations.push({
      route,
      compatibility_score: Math.max(0, score),
      compatibility_reasons: reasons,
      warnings,
      is_recommended: compatible && score >= 50
    });
  }

  // Sort by compatibility score (descending)
  recommendations.sort((a, b) => b.compatibility_score - a.compatibility_score);

  return recommendations;
}

/**
 * Find best alternative route when current route has issues
 * Used by Exception Resolution Agent for reroute proposals
 */
export function findAlternativeRoute(
  currentRouteId: string,
  vehicle: VehicleInfo,
  reason: 'congestion' | 'restriction' | 'breakdown' | 'other'
): Route | null {
  // Get fallback routes first
  const fallbacks = getFallbackRoutes(currentRouteId);
  
  // Filter compatible fallbacks
  const compatibleFallbacks = fallbacks.filter(route => {
    const { compatible } = isVehicleCompatible(vehicle, route);
    return compatible;
  });

  if (compatibleFallbacks.length === 0) {
    // No fallbacks available, try all other routes
    const allRoutes = getAllRoutes().filter(r => r.route_id !== currentRouteId);
    const compatibleRoutes = allRoutes.filter(route => {
      const { compatible } = isVehicleCompatible(vehicle, route);
      return compatible;
    });

    if (compatibleRoutes.length === 0) {
      return null; // No alternative routes available
    }

    // Return first compatible route
    return compatibleRoutes[0];
  }

  // Select best fallback based on reason
  if (reason === 'congestion') {
    // Prefer routes with low traffic
    const lowTrafficRoutes = compatibleFallbacks.filter(
      r => r.characteristics.traffic_pattern === 'LOW'
    );
    if (lowTrafficRoutes.length > 0) {
      return lowTrafficRoutes[0];
    }
  }

  if (reason === 'restriction') {
    // Prefer routes suitable for heavy vehicles
    const heavyVehicleRoutes = compatibleFallbacks.filter(
      r => r.route_type === 'HEAVY_VEHICLE' || r.route_type === 'AVOID_RESTRICTIONS'
    );
    if (heavyVehicleRoutes.length > 0) {
      return heavyVehicleRoutes[0];
    }
  }

  // Default: return first compatible fallback
  return compatibleFallbacks[0];
}

/**
 * Calculate ETA impact of switching routes
 */
export function calculateETAImpact(fromRoute: Route, toRoute: Route): {
  time_difference_minutes: number;
  distance_difference_km: number;
  impact_description: string;
} {
  const timeDiff = toRoute.characteristics.estimated_duration_minutes - 
                   fromRoute.characteristics.estimated_duration_minutes;
  const distDiff = toRoute.characteristics.estimated_distance_km - 
                   fromRoute.characteristics.estimated_distance_km;

  let description = '';
  if (timeDiff > 0) {
    description = `Route will take ${timeDiff} minutes longer`;
  } else if (timeDiff < 0) {
    description = `Route will save ${Math.abs(timeDiff)} minutes`;
  } else {
    description = 'Route has similar duration';
  }

  if (distDiff > 0) {
    description += ` and is ${distDiff.toFixed(1)}km longer`;
  } else if (distDiff < 0) {
    description += ` and is ${Math.abs(distDiff).toFixed(1)}km shorter`;
  }

  return {
    time_difference_minutes: timeDiff,
    distance_difference_km: distDiff,
    impact_description: description
  };
}
