import api from '../../services/api';

/**
 * Shared API utilities for role-based dashboards
 * All business logic stays in backend - frontend only consumes APIs
 */

export const dashboardApi = {
  // Stats
  getStats: () => api.get('/dashboard/stats'),
  
  // Shipments
  getShipments: (params?: any) => api.get('/shipments', { params }),
  getShipment: (id: string) => api.get(`/shipments/${id}`),
  
  // Vehicles
  getVehicles: (params?: any) => api.get('/vehicles', { params }),
  getVehicle: (id: string) => api.get(`/vehicles/${id}`),
  
  // Drivers
  getDrivers: (params?: any) => api.get('/drivers', { params }),
  getDriver: (id: string) => api.get(`/drivers/${id}`),
  
  // Warehouses
  getWarehouses: (params?: any) => api.get('/warehouses', { params }),
  getWarehouse: (id: string) => api.get(`/warehouses/${id}`),
  
  // Tracking
  getTracking: (shipmentId: string) => api.get(`/tracking/${shipmentId}`),
  getVehicleTracking: (vehicleId: string) => api.get(`/tracking/vehicle/${vehicleId}`),
};

export default dashboardApi;
