import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Vehicle, Geofence, Warehouse, Point } from '../../types/tracking.types';
import api from '../../services/api';

// Geofence zone type from backend
interface GeofenceZone {
  zone_id: string;
  zone_name: string;
  zone_type: 'CONGESTION_ZONE' | 'WAREHOUSE_ZONE' | 'RESTRICTED_ZONE';
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  geometry: {
    type: 'polygon' | 'circle';
    coordinates?: number[][];
    center?: number[];
    radius_meters?: number;
  };
  rules: any;
  metadata: any;
}

// Route type from backend
interface Route {
  route_id: string;
  route_name: string;
  route_type: string;
  waypoints: Array<{ lat: number; lng: number; name: string }>;
  characteristics: {
    estimated_duration_minutes: number;
    estimated_distance_km: number;
    traffic_pattern: string;
  };
}

// Fix for default marker icons in Leaflet with Vite
// We'll use custom icons instead of the default ones
const defaultIcon = L.divIcon({
  className: 'custom-default-marker',
  html: `
    <div class="relative">
      <div class="bg-blue-500 text-white rounded-full w-6 h-6 flex items-center justify-center shadow-lg border-2 border-white">
        <svg class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
          <path fill-rule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clip-rule="evenodd"/>
        </svg>
      </div>
    </div>
  `,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

L.Marker.prototype.options.icon = defaultIcon;

export interface MapComponentProps {
  vehicles: Vehicle[];
  geofences: Geofence[];
  warehouses: Warehouse[];
  onVehicleClick?: (vehicleId: string) => void;
  onGeofenceClick?: (geofenceId: string) => void;
  onMapReady?: (map: L.Map) => void;
  centerOn?: Point;
  className?: string;
  showGeofenceZones?: boolean; // Show Phase-1 static geofence zones
  showRoutes?: boolean; // Show Phase-1 predefined routes
}

export const MapComponent: React.FC<MapComponentProps> = ({
  vehicles,
  geofences,
  warehouses,
  onVehicleClick,
  onGeofenceClick,
  onMapReady,
  centerOn,
  className = 'h-full w-full',
  showGeofenceZones = true,
  showRoutes = false,
}) => {
  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const vehicleMarkersRef = useRef<Map<string, L.Marker>>(new Map());
  const geofenceLayersRef = useRef<Map<string, L.Layer>>(new Map());
  const warehouseMarkersRef = useRef<Map<string, L.Marker>>(new Map());
  const zoneLayersRef = useRef<Map<string, L.Layer>>(new Map());
  const routeLayersRef = useRef<Map<string, L.Polyline>>(new Map());
  
  const [geofenceZones, setGeofenceZones] = useState<GeofenceZone[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);

  // Initialize map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    // Create map instance
    const map = L.map(mapContainerRef.current, {
      center: [20.5937, 78.9629], // Center of India
      zoom: 5,
      zoomControl: true,
      attributionControl: true,
    });

    // Add OpenStreetMap tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;

    // Notify parent component that map is ready
    if (onMapReady) {
      onMapReady(map);
    }

    // Cleanup on unmount
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [onMapReady]);

  // Fetch geofence zones from backend
  useEffect(() => {
    if (!showGeofenceZones) return;

    const fetchGeofenceZones = async () => {
      try {
        const response = await api.get('/geofences/config');
        if (response.data.success && response.data.data.geofences) {
          setGeofenceZones(response.data.data.geofences);
        }
      } catch (error) {
        console.error('Failed to fetch geofence zones:', error);
      }
    };

    fetchGeofenceZones();
  }, [showGeofenceZones]);

  // Fetch routes from backend
  useEffect(() => {
    if (!showRoutes) return;

    const fetchRoutes = async () => {
      try {
        const response = await api.get('/routes');
        if (response.data.success && response.data.data) {
          setRoutes(response.data.data);
        }
      } catch (error) {
        console.error('Failed to fetch routes:', error);
      }
    };

    fetchRoutes();
  }, [showRoutes]);

  // Render geofence zones on map
  useEffect(() => {
    if (!mapRef.current || !showGeofenceZones) return;

    const map = mapRef.current;

    // Clear existing zone layers
    zoneLayersRef.current.forEach(layer => layer.remove());
    zoneLayersRef.current.clear();

    // Add zone layers
    geofenceZones.forEach(zone => {
      // Determine color based on zone type and severity
      const getZoneColor = () => {
        if (zone.zone_type === 'CONGESTION_ZONE') {
          return zone.severity === 'HIGH' ? '#dc2626' : '#f59e0b'; // red or amber
        } else if (zone.zone_type === 'WAREHOUSE_ZONE') {
          return '#10b981'; // green
        } else if (zone.zone_type === 'RESTRICTED_ZONE') {
          return zone.severity === 'HIGH' ? '#7c2d12' : '#ea580c'; // dark red or orange
        }
        return '#6b7280'; // gray
      };

      const color = getZoneColor();
      let layer: L.Layer;

      if (zone.geometry.type === 'circle' && zone.geometry.center && zone.geometry.radius_meters) {
        // Render circular zone
        const [lat, lng] = zone.geometry.center;
        layer = L.circle([lat, lng], {
          radius: zone.geometry.radius_meters,
          color,
          fillColor: color,
          fillOpacity: 0.15,
          weight: 2,
          dashArray: '5, 5',
        }).addTo(map);
      } else if (zone.geometry.type === 'polygon' && zone.geometry.coordinates) {
        // Render polygon zone
        const coordinates = zone.geometry.coordinates.map(
          coord => [coord[0], coord[1]] as [number, number]
        );
        layer = L.polygon(coordinates, {
          color,
          fillColor: color,
          fillOpacity: 0.15,
          weight: 2,
          dashArray: '5, 5',
        }).addTo(map);
      } else {
        return;
      }

      // Add popup with zone details
      const popupContent = `
        <div class="p-3 min-w-[200px]">
          <h3 class="font-bold text-sm mb-2">${zone.zone_name}</h3>
          <div class="space-y-1 text-xs">
            <p><span class="font-semibold">Type:</span> ${zone.zone_type.replace(/_/g, ' ')}</p>
            <p><span class="font-semibold">Severity:</span> <span class="px-2 py-0.5 rounded text-white ${
              zone.severity === 'HIGH' ? 'bg-red-500' : 
              zone.severity === 'MEDIUM' ? 'bg-yellow-500' : 'bg-green-500'
            }">${zone.severity}</span></p>
            ${zone.rules.speed_limit_kmph ? `<p><span class="font-semibold">Speed Limit:</span> ${zone.rules.speed_limit_kmph} km/h</p>` : ''}
            ${zone.rules.max_dwell_time_minutes ? `<p><span class="font-semibold">Max Dwell Time:</span> ${zone.rules.max_dwell_time_minutes} min</p>` : ''}
            ${zone.rules.vehicle_restrictions?.max_height_meters ? `<p><span class="font-semibold">Max Height:</span> ${zone.rules.vehicle_restrictions.max_height_meters}m</p>` : ''}
            ${zone.rules.vehicle_restrictions?.max_weight_kg ? `<p><span class="font-semibold">Max Weight:</span> ${zone.rules.vehicle_restrictions.max_weight_kg}kg</p>` : ''}
          </div>
        </div>
      `;
      layer.bindPopup(popupContent);

      zoneLayersRef.current.set(zone.zone_id, layer);
    });
  }, [geofenceZones, showGeofenceZones]);

  // Render routes on map
  useEffect(() => {
    if (!mapRef.current || !showRoutes) return;

    const map = mapRef.current;

    // Clear existing route layers
    routeLayersRef.current.forEach(layer => layer.remove());
    routeLayersRef.current.clear();

    // Add route polylines
    routes.forEach(route => {
      // Determine color based on route type
      const getRouteColor = () => {
        if (route.route_type === 'FASTEST') return '#3b82f6'; // blue
        if (route.route_type === 'SAFE') return '#10b981'; // green
        if (route.route_type === 'HEAVY_VEHICLE') return '#8b5cf6'; // purple
        return '#6b7280'; // gray
      };

      const color = getRouteColor();
      const coordinates = route.waypoints.map(wp => [wp.lat, wp.lng] as [number, number]);

      const polyline = L.polyline(coordinates, {
        color,
        weight: 4,
        opacity: 0.7,
        dashArray: route.route_type === 'FASTEST' ? undefined : '10, 5',
      }).addTo(map);

      // Add popup with route details
      const popupContent = `
        <div class="p-3 min-w-[200px]">
          <h3 class="font-bold text-sm mb-2">${route.route_name}</h3>
          <div class="space-y-1 text-xs">
            <p><span class="font-semibold">Type:</span> ${route.route_type.replace(/_/g, ' ')}</p>
            <p><span class="font-semibold">Duration:</span> ${route.characteristics.estimated_duration_minutes} min</p>
            <p><span class="font-semibold">Distance:</span> ${route.characteristics.estimated_distance_km} km</p>
            <p><span class="font-semibold">Traffic:</span> ${route.characteristics.traffic_pattern}</p>
          </div>
        </div>
      `;
      polyline.bindPopup(popupContent);

      // Add waypoint markers
      route.waypoints.forEach((wp, index) => {
        const waypointIcon = L.divIcon({
          className: 'custom-waypoint-marker',
          html: `
            <div class="bg-white text-gray-700 rounded-full w-6 h-6 flex items-center justify-center shadow-md border-2" style="border-color: ${color}">
              <span class="text-xs font-bold">${index + 1}</span>
            </div>
          `,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });

        L.marker([wp.lat, wp.lng], { icon: waypointIcon })
          .bindPopup(`<div class="p-2"><p class="text-xs font-semibold">${wp.name}</p></div>`)
          .addTo(map);
      });

      routeLayersRef.current.set(route.route_id, polyline);
    });
  }, [routes, showRoutes]);

  // Center map on specific location
  useEffect(() => {
    if (mapRef.current && centerOn) {
      mapRef.current.setView([centerOn.latitude, centerOn.longitude], 13, {
        animate: true,
      });
    }
  }, [centerOn]);

  // Update vehicle markers
  useEffect(() => {
    if (!mapRef.current) return;

    const map = mapRef.current;
    const currentVehicleIds = new Set(vehicles.map(v => v.id));

    // Remove markers for vehicles that no longer exist
    vehicleMarkersRef.current.forEach((marker, vehicleId) => {
      if (!currentVehicleIds.has(vehicleId)) {
        marker.remove();
        vehicleMarkersRef.current.delete(vehicleId);
      }
    });

    // Add or update markers for current vehicles
    vehicles.forEach(vehicle => {
      if (!vehicle.currentLocation) return;

      const { latitude, longitude } = vehicle.currentLocation.location;
      const latLng = L.latLng(latitude, longitude);

      let marker = vehicleMarkersRef.current.get(vehicle.id);

      if (marker) {
        // Update existing marker position with animation
        marker.setLatLng(latLng);
      } else {
        // Create new marker with custom icon
        const vehicleIcon = L.divIcon({
          className: 'custom-vehicle-marker',
          html: `
            <div class="relative">
              <div class="bg-blue-500 text-white rounded-full w-8 h-8 flex items-center justify-center shadow-lg border-2 border-white">
                <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M8 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM15 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z"/>
                  <path d="M3 4a1 1 0 00-1 1v10a1 1 0 001 1h1.05a2.5 2.5 0 014.9 0H10a1 1 0 001-1V5a1 1 0 00-1-1H3zM14 7a1 1 0 00-1 1v6.05A2.5 2.5 0 0115.95 16H17a1 1 0 001-1v-5a1 1 0 00-.293-.707l-2-2A1 1 0 0015 7h-1z"/>
                </svg>
              </div>
            </div>
          `,
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        });

        marker = L.marker(latLng, { icon: vehicleIcon }).addTo(map);

        // Add popup with vehicle details
        const popupContent = `
          <div class="p-2">
            <h3 class="font-bold text-sm mb-1">${vehicle.registrationNumber}</h3>
            <p class="text-xs text-gray-600">Type: ${vehicle.type}</p>
            ${vehicle.driver ? `<p class="text-xs text-gray-600">Driver: ${vehicle.driver.name}</p>` : ''}
            ${vehicle.currentLocation.speed !== null ? `<p class="text-xs text-gray-600">Speed: ${vehicle.currentLocation.speed.toFixed(1)} km/h</p>` : ''}
            <p class="text-xs text-gray-500 mt-1">Updated: ${new Date(vehicle.currentLocation.timestamp).toLocaleTimeString()}</p>
          </div>
        `;
        marker.bindPopup(popupContent);

        // Add click handler
        if (onVehicleClick) {
          marker.on('click', () => onVehicleClick(vehicle.id));
        }

        vehicleMarkersRef.current.set(vehicle.id, marker);
      }
    });
  }, [vehicles, onVehicleClick]);

  // Update geofence layers
  useEffect(() => {
    if (!mapRef.current) return;

    const map = mapRef.current;
    const currentGeofenceIds = new Set(geofences.map(g => g.id));

    // Remove layers for geofences that no longer exist
    geofenceLayersRef.current.forEach((layer, geofenceId) => {
      if (!currentGeofenceIds.has(geofenceId)) {
        layer.remove();
        geofenceLayersRef.current.delete(geofenceId);
      }
    });

    // Add or update layers for current geofences
    geofences.forEach(geofence => {
      // Remove existing layer if it exists
      const existingLayer = geofenceLayersRef.current.get(geofence.id);
      if (existingLayer) {
        existingLayer.remove();
      }

      // Determine color based on geofence type
      const colorMap: Record<string, string> = {
        warehouse_zone: '#10b981', // green
        buyer_location: '#3b82f6', // blue
        risk_zone: '#ef4444', // red
        custom_zone: '#8b5cf6', // purple
      };
      const color = colorMap[geofence.type] || '#6b7280';

      let layer: L.Layer;

      if (geofence.geometry.type === 'circle') {
        // Render circular geofence
        const { center, radius } = geofence.geometry;
        layer = L.circle([center.latitude, center.longitude], {
          radius,
          color,
          fillColor: color,
          fillOpacity: 0.2,
          weight: 2,
        }).addTo(map);
      } else {
        // Render polygon geofence
        const coordinates = geofence.geometry.coordinates.map(
          coord => [coord.latitude, coord.longitude] as [number, number]
        );
        layer = L.polygon(coordinates, {
          color,
          fillColor: color,
          fillOpacity: 0.2,
          weight: 2,
        }).addTo(map);
      }

      // Add popup with geofence details
      const popupContent = `
        <div class="p-2">
          <h3 class="font-bold text-sm mb-1">${geofence.name}</h3>
          <p class="text-xs text-gray-600">Type: ${geofence.type.replace('_', ' ')}</p>
          ${geofence.geometry.type === 'circle' ? `<p class="text-xs text-gray-600">Radius: ${geofence.geometry.radius}m</p>` : ''}
        </div>
      `;
      layer.bindPopup(popupContent);

      // Add click handler
      if (onGeofenceClick) {
        layer.on('click', () => onGeofenceClick(geofence.id));
      }

      geofenceLayersRef.current.set(geofence.id, layer);
    });
  }, [geofences, onGeofenceClick]);

  // Update warehouse markers
  useEffect(() => {
    if (!mapRef.current) return;

    const map = mapRef.current;
    const currentWarehouseIds = new Set(warehouses.map(w => w.id));

    // Remove markers for warehouses that no longer exist
    warehouseMarkersRef.current.forEach((marker, warehouseId) => {
      if (!currentWarehouseIds.has(warehouseId)) {
        marker.remove();
        warehouseMarkersRef.current.delete(warehouseId);
      }
    });

    // Add markers for current warehouses
    warehouses.forEach(warehouse => {
      if (warehouse.latitude === undefined || warehouse.longitude === undefined) return;

      if (warehouseMarkersRef.current.has(warehouse.id)) return;

      const warehouseIcon = L.divIcon({
        className: 'custom-warehouse-marker',
        html: `
          <div class="relative">
            <div class="bg-green-500 text-white rounded-lg w-10 h-10 flex items-center justify-center shadow-lg border-2 border-white">
              <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 110 2h-3a1 1 0 01-1-1v-2a1 1 0 00-1-1H9a1 1 0 00-1 1v2a1 1 0 01-1 1H4a1 1 0 110-2V4zm3 1h2v2H7V5zm2 4H7v2h2V9zm2-4h2v2h-2V5zm2 4h-2v2h2V9z" clip-rule="evenodd"/>
              </svg>
            </div>
          </div>
        `,
        iconSize: [40, 40],
        iconAnchor: [20, 20],
      });

      const marker = L.marker([warehouse.latitude, warehouse.longitude], {
        icon: warehouseIcon,
      }).addTo(map);

      const popupContent = `
        <div class="p-2">
          <h3 class="font-bold text-sm mb-1">${warehouse.name}</h3>
          <p class="text-xs text-gray-600">${warehouse.location}</p>
        </div>
      `;
      marker.bindPopup(popupContent);

      warehouseMarkersRef.current.set(warehouse.id, marker);
    });
  }, [warehouses]);

  return <div ref={mapContainerRef} className={className} />;
};
