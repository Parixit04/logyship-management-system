// User Types
export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  phone?: string;
  role: 'admin' | 'manager' | 'customer' | 'driver';
  is_active: boolean;
  is_verified: boolean;
  company_name?: string;
  company_id?: string;
  created_at: string;
  last_login?: string;
}

// Shipment Types
export interface Shipment {
  id: string;
  tracking_number: string;
  shipment_type: 'inbound' | 'outbound';
  status: 'pending' | 'in_transit' | 'at_dock' | 'loading' | 'completed' | 'delayed' | 'cancelled';
  origin: string;
  destination: string;
  origin_address?: string;
  destination_address?: string;
  cargo_type: string;
  cargo_description?: string;
  weight_kg?: number;
  volume_cbm?: number;
  packages_count: number;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  expected_arrival?: string;
  actual_arrival?: string;
  expected_departure?: string;
  actual_departure?: string;
  truck_id?: string;
  driver_id?: string;
  dock_id?: string;
  dock_schedule_id?: string;
  customer_id?: string;
  customer_reference?: string;
  notes?: string;
  delay_reason?: string;
  created_at: string;
  updated_at: string;
}

// Dock Types
export interface Dock {
  id: string;
  dock_number: string;
  name: string;
  dock_type: 'standard' | 'oversized' | 'refrigerated' | 'hazmat';
  capacity_kg: number;
  length_m: number;
  width_m: number;
  status: 'available' | 'occupied' | 'maintenance' | 'reserved';
  has_dock_leveler: boolean;
  has_refrigeration: boolean;
  has_hazmat_certification: boolean;
  operating_hours_start?: string;
  operating_hours_end?: string;
  zone: string;
  location_notes?: string;
  created_at: string;
}

export interface DockSchedule {
  id: string;
  dock_id: string;
  dock?: Dock;
  shipment_id?: string;
  truck_id?: string;
  scheduled_by: string;
  start_time: string;
  end_time: string;
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled' | 'no_show';
  activity_type: 'loading' | 'unloading' | 'inspection' | 'maintenance';
  checked_in_at?: string;
  checked_out_at?: string;
  expected_duration_minutes: number;
  actual_duration_minutes?: number;
  notes?: string;
  cancellation_reason?: string;
  created_at: string;
}

// Truck Types
export interface Truck {
  id: string;
  truck_number: string;
  license_plate: string;
  vin?: string;
  truck_type: 'dry_van' | 'refrigerated' | 'flatbed' | 'tanker' | 'hazmat';
  make?: string;
  model?: string;
  year?: number;
  capacity_kg: number;
  volume_cbm: number;
  length_m: number;
  status: 'available' | 'in_use' | 'maintenance' | 'out_of_service';
  active_shipment?: {
    id: string;
    tracking_number: string;
    origin: string;
    destination: string;
  } | null;
  current_latitude?: number;
  current_longitude?: number;
  last_location_update?: string;
  driver_id?: string;
  registration_expiry?: string;
  insurance_expiry?: string;
  inspection_due?: string;
  last_maintenance?: string;
  next_maintenance_due?: string;
  mileage_km: number;
  gps_device_id?: string;
  created_at: string;
}

// Warehouse Types
export interface Warehouse {
  id: string;
  name: string;
  location: string;
  capacity_sqft: number;
  manager_id?: string;
  manager_name?: string;
  status: 'pending' | 'approved' | 'rejected' | 'maintenance';
  contact_phone?: string;
  contact_email?: string;
  operating_hours?: string;
  created_at: string;
  updated_at: string;
}

// Analytics Types
export interface DashboardData {
  shipments: {
    total: number;
    pending: number;
    in_transit: number;
    at_dock: number;
    completed_today: number;
    delayed: number;
  };
  docks: {
    total: number;
    available: number;
    occupied: number;
    utilization: number;
  };
  trucks: {
    total: number;
    available: number;
    in_use: number;
  };
  today_schedules: number;
  avg_wait_time_minutes: number;
  updated_at: string;
}

export interface RealtimeData {
  active_shipments: number;
  trucks_at_dock: number;
  waiting_trucks: number;
  completed_today: number;
  timestamp: string;
}

// Auth Types
export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  phone?: string;
  company_name?: string;
  role?: string;
}

export interface AuthResponse {
  message: string;
  user: User;
  access_token: string;
}

// UI Types
export interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: string[];
}

export interface StatCardProps {
  title: string;
  value: number | string;
  change?: number;
  icon: React.ComponentType<{ className?: string }>;
  trend?: 'up' | 'down' | 'neutral';
  color?: 'blue' | 'green' | 'orange' | 'red' | 'purple';
}

export interface ChartData {
  name: string;
  value: number;
  [key: string]: any;
}
