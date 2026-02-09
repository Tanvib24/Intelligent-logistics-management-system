import { useState, useEffect } from 'react';
import { MapComponent } from '../components/map/MapComponent';
import { Card } from '../components/ui/Card';
import { Vehicle, Geofence, Warehouse, Point } from '../types/tracking.types';
import api from '../services/api';
import { toastService } from '../services/toast.service';

export const Tracking: React.FC = () => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [geofences, setGeofences] = useState<Geofence[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [centerOn, setCenterOn] = useState<Point | undefined>();
  const [showGeofenceZones, setShowGeofenceZones] = useState(true);
  const [showRoutes, setShowRoutes] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);

      // Load vehicles with current locations
      const vehiclesResponse = await api.get('/vehicles');
      const vehiclesData = vehiclesResponse.data.data;
      // Handle both response formats: { vehicles: [...] } or direct array
      const vehiclesList = Array.isArray(vehiclesData) ? vehiclesData : (vehiclesData.vehicles || []);

      // Load geofences
      const geofencesResponse = await api.get('/geofences');
      const geofencesData = geofencesResponse.data.data;
      // Geofences returns array directly
      const geofencesList = Array.isArray(geofencesData) ? geofencesData : [];

      // Load warehouses
      const warehousesResponse = await api.get('/warehouses');
      const warehousesData = warehousesResponse.data.data;
      // Handle both response formats: { warehouses: [...] } or direct array
      const warehousesList = Array.isArray(warehousesData) ? warehousesData : (warehousesData.warehouses || []);

      setVehicles(vehiclesList);
      setGeofences(geofencesList);
      setWarehouses(warehousesList);
    } catch (error: any) {
      console.error('Error loading tracking data:', error);
      toastService.error(error.response?.data?.error?.message || 'Failed to load tracking data');
    } finally {
      setLoading(false);
    }
  };

  const handleVehicleClick = (vehicleId: string) => {
    const vehicle = vehicles.find(v => v.id === vehicleId);
    if (vehicle?.currentLocation) {
      setCenterOn(vehicle.currentLocation.location);
    }
  };

  const handleGeofenceClick = (geofenceId: string) => {
    const geofence = geofences.find(g => g.id === geofenceId);
    if (geofence) {
      if (geofence.geometry.type === 'circle') {
        setCenterOn(geofence.geometry.center);
      } else if (geofence.geometry.coordinates.length > 0) {
        setCenterOn(geofence.geometry.coordinates[0]);
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading tracking data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="mb-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Real-Time Vehicle Tracking</h1>
            <p className="text-gray-600 mt-1">
              Monitor vehicle locations, geofences, and warehouse zones in real-time
            </p>
          </div>
          
          {/* Map Layer Controls */}
          <div className="flex gap-2">
            <button
              onClick={() => setShowGeofenceZones(!showGeofenceZones)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                showGeofenceZones
                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              {showGeofenceZones ? '✓' : ''} Geofence Zones
            </button>
            <button
              onClick={() => setShowRoutes(!showRoutes)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                showRoutes
                  ? 'bg-purple-600 text-white hover:bg-purple-700'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              {showRoutes ? '✓' : ''} Routes
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Map - takes 3 columns on large screens */}
        <div className="lg:col-span-3">
          <Card className="h-full p-0 overflow-hidden">
            <MapComponent
              vehicles={vehicles}
              geofences={geofences}
              warehouses={warehouses}
              onVehicleClick={handleVehicleClick}
              onGeofenceClick={handleGeofenceClick}
              centerOn={centerOn}
              className="h-full min-h-[600px]"
              showGeofenceZones={showGeofenceZones}
              showRoutes={showRoutes}
            />
          </Card>
        </div>

        {/* Sidebar - takes 1 column on large screens */}
        <div className="lg:col-span-1 space-y-4">
          {/* Vehicle Status Panel */}
          <Card>
            <h2 className="text-lg font-semibold mb-3">Active Vehicles</h2>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {vehicles.length === 0 ? (
                <p className="text-sm text-gray-500">No active vehicles</p>
              ) : (
                vehicles.map(vehicle => (
                  <div
                    key={vehicle.id}
                    className="p-2 bg-gray-50 rounded cursor-pointer hover:bg-gray-100 transition-colors"
                    onClick={() => handleVehicleClick(vehicle.id)}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-sm">{vehicle.registrationNumber}</span>
                      <span className={`text-xs px-2 py-1 rounded ${
                        vehicle.currentLocation ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-600'
                      }`}>
                        {vehicle.currentLocation ? 'Active' : 'Offline'}
                      </span>
                    </div>
                    {vehicle.driver && (
                      <p className="text-xs text-gray-600 mt-1">{vehicle.driver.name}</p>
                    )}
                    {vehicle.currentLocation && (
                      <p className="text-xs text-gray-500 mt-1">
                        Updated: {new Date(vehicle.currentLocation.timestamp).toLocaleTimeString()}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </Card>

          {/* Geofence List Panel */}
          <Card>
            <h2 className="text-lg font-semibold mb-3">Geofences</h2>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {geofences.length === 0 ? (
                <p className="text-sm text-gray-500">No geofences defined</p>
              ) : (
                geofences.map(geofence => (
                  <div
                    key={geofence.id}
                    className="p-2 bg-gray-50 rounded cursor-pointer hover:bg-gray-100 transition-colors"
                    onClick={() => handleGeofenceClick(geofence.id)}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-sm">{geofence.name}</span>
                      <span className={`text-xs px-2 py-1 rounded ${
                        geofence.type === 'risk_zone' ? 'bg-red-100 text-red-800' :
                        geofence.type === 'warehouse_zone' ? 'bg-green-100 text-green-800' :
                        geofence.type === 'buyer_location' ? 'bg-blue-100 text-blue-800' :
                        'bg-purple-100 text-purple-800'
                      }`}>
                        {geofence.type.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 mt-1">
                      {geofence.geometry.type === 'circle' 
                        ? `Radius: ${geofence.geometry.radius}m` 
                        : `Polygon (${geofence.geometry.coordinates.length} points)`}
                    </p>
                  </div>
                ))
              )}
            </div>
          </Card>

          {/* Warehouse List Panel */}
          <Card>
            <h2 className="text-lg font-semibold mb-3">Warehouses</h2>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {warehouses.length === 0 ? (
                <p className="text-sm text-gray-500">No warehouses</p>
              ) : (
                warehouses.map(warehouse => (
                  <div
                    key={warehouse.id}
                    className="p-2 bg-gray-50 rounded"
                  >
                    <span className="font-medium text-sm block">{warehouse.name}</span>
                    <p className="text-xs text-gray-600 mt-1">{warehouse.location}</p>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
