export interface User {
  id: number;
  email: string;
  name: string;
  role: string;
  msmeId?: string;
}

export interface Shipment {
  id: number;
  tracking_number: string;
  origin_warehouse_id: number;
  destination_warehouse_id: number;
  vehicle_id: number;
  driver_id: number;
  status: 'pending' | 'in_transit' | 'delivered' | 'cancelled';
  scheduled_pickup: string;
  actual_pickup?: string;
  estimated_delivery: string;
  actual_delivery?: string;
  current_location?: string;
  created_at: string;
  updated_at: string;
  msmeId?: string;
  buyerMsmeId?: string;
}

export interface Vehicle {
  id: number;
  registration_number: string;
  type: string;
  capacity: number;
  status: 'available' | 'in_use' | 'maintenance';
  current_location?: string;
}

export interface Driver {
  id: number;
  name: string;
  license_number: string;
  phone: string;
  status: 'available' | 'on_duty' | 'off_duty';
}

export interface Warehouse {
  id: number;
  name: string;
  location: string;
  capacity: number;
  current_stock: number;
}

export interface DashboardStats {
  totalShipments: number;
  activeShipments: number;
  deliveredToday: number;
  pendingShipments: number;
  totalVehicles: number;
  availableVehicles: number;
  totalDrivers: number;
  availableDrivers: number;
}
