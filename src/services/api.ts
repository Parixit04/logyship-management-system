// API Service for LogyShip
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Helper to get auth token
const getToken = () => localStorage.getItem('logyship_token');

// Helper for API requests
async function fetchAPI(endpoint: string, options: RequestInit = {}) {
  const url = `${API_BASE_URL}${endpoint}`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...options.headers as Record<string, string>,
  };

  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const data = await response.json();

  if (!response.ok) {
    const error = new Error(data.error || data.msg || data.message || 'Something went wrong') as Error & {
      details?: unknown;
      status?: number;
    };
    error.details = data.errors;
    error.status = response.status;
    throw error;
  }

  return data;
}

// Auth API
export const authAPI = {
  login: (email: string, password: string) =>
    fetchAPI('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (userData: any) =>
    fetchAPI('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    }),

  getMe: () => fetchAPI('/auth/me'),

  updateProfile: (data: any) =>
    fetchAPI('/auth/me', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  changePassword: (currentPassword: string, newPassword: string) =>
    fetchAPI('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
    }),

  logout: () => fetchAPI('/auth/logout', { method: 'POST' }),
};

// Shipments API
export const shipmentsAPI = {
  getAll: (params?: Record<string, string>) => {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetchAPI(`/shipments/${queryString}`);
  },

  getById: (id: string) => fetchAPI(`/shipments/${id}`),

  create: (data: any) =>
    fetchAPI('/shipments', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: async (id: string, data: any) => {
    const res = await fetchAPI(`/shipments/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    window.dispatchEvent(new Event('shipments_updated'));
    return res;
  },

  updateStatus: async (id: string, status: string, delayReason?: string, location?: string, description?: string) => {
    const res = await fetchAPI(`/shipments/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, delay_reason: delayReason, location, description }),
    });
    window.dispatchEvent(new Event('shipments_updated'));
    return res;
  },

  assignTruck: async (id: string, truckId: string) => {
    const res = await fetchAPI(`/shipments/${id}/assign_truck`, {
      method: 'POST',
      body: JSON.stringify({ truck_id: truckId }),
    });
    window.dispatchEvent(new Event('shipments_updated'));
    return res;
  },

  delete: (id: string) => fetchAPI(`/shipments/${id}`, { method: 'DELETE' }),

  track: (trackingNumber: string) =>
    fetchAPI(`/shipments/track/${trackingNumber}`),

  getStats: () => fetchAPI('/shipments/stats'),

  getTrend: (days?: number) =>
    fetchAPI(`/shipments/trend?days=${days || 7}`),
};

// Docks API
export const docksAPI = {
  getAll: (params?: Record<string, string>) => {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetchAPI(`/docks/${queryString}`);
  },

  getById: (id: string) => fetchAPI(`/docks/${id}`),

  create: (data: any) =>
    fetchAPI('/docks', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: any) =>
    fetchAPI(`/docks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  checkAvailability: (id: string, startTime: string, endTime: string) =>
    fetchAPI(`/docks/${id}/availability?start_time=${startTime}&end_time=${endTime}`),

  getUtilization: (id: string, days?: number) =>
    fetchAPI(`/docks/${id}/utilization?days=${days || 7}`),

  getStats: () => fetchAPI('/docks/stats'),

  delete: (id: string) => fetchAPI(`/docks/${id}`, { method: 'DELETE' }),
};

// Dock Schedules API
export const schedulesAPI = {
  getAll: (params?: Record<string, string>) => {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetchAPI(`/docks/schedules${queryString}`);
  },

  getById: (id: string) => fetchAPI(`/docks/schedules/${id}`),

  create: (data: any) =>
    fetchAPI('/docks/schedules', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  checkIn: (id: string) =>
    fetchAPI(`/docks/schedules/${id}/checkin`, { method: 'POST' }),

  checkOut: (id: string) =>
    fetchAPI(`/docks/schedules/${id}/checkout`, { method: 'POST' }),

  cancel: (id: string, reason?: string) =>
    fetchAPI(`/docks/schedules/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
};

// Trucks API
export const trucksAPI = {
  getAll: (params?: Record<string, string>) => {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetchAPI(`/trucks/${queryString}`);
  },

  getById: (id: string) => fetchAPI(`/trucks/${id}`),

  create: (data: any) =>
    fetchAPI('/trucks', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: any) =>
    fetchAPI(`/trucks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  updateLocation: (id: string, data: any) =>
    fetchAPI(`/tracking/trucks/${id}/location/update`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  assignDriver: (id: string, driverId: string) =>
    fetchAPI(`/trucks/${id}/assign-driver`, {
      method: 'POST',
      body: JSON.stringify({ driver_id: driverId }),
    }),

  getStats: () => fetchAPI('/trucks/stats'),

  delete: (id: string) => fetchAPI(`/trucks/${id}`, { method: 'DELETE' }),
};

// Analytics API
export const analyticsAPI = {
  getDashboard: () => fetchAPI('/analytics/dashboard'),

  getShipmentTrend: (days?: number) =>
    fetchAPI(`/analytics/shipments/trend?days=${days || 7}`),

  getShipmentsByStatus: () => fetchAPI('/analytics/shipments/by-status'),

  getDockUtilization: () => fetchAPI('/analytics/docks/utilization'),

  getPerformance: () => fetchAPI('/analytics/performance'),

  getRealtime: () => fetchAPI('/analytics/realtime'),
};

// Rate Calculator API
export const rateAPI = {
  calculate: (data: any) =>
    fetchAPI('/rate/calculate', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getServices: () => fetchAPI('/rate/services'),
};

// Users API
export const usersAPI = {
  getAll: (params?: Record<string, string>) => {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetchAPI(`/users/${queryString}`);
  },

  getById: (id: string) => fetchAPI(`/users/${id}`),

  update: (id: string, data: any) =>
    fetchAPI(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (id: string) => fetchAPI(`/users/${id}`, { method: 'DELETE' }),

  getDrivers: () => fetchAPI('/users/drivers'),

  getStats: () => fetchAPI('/users/stats'),
};

export const inquiriesAPI = {
  create: (data: any) =>
    fetchAPI('/inquiries/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getAll: () => fetchAPI('/inquiries/'),
  resolve: (id: string | number) => fetchAPI(`/inquiries/${id}/resolve`, { method: 'PATCH' }),
};

export const partnersAPI = {
  create: (data: any) =>
    fetchAPI('/partners/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getAll: (status?: string) => {
    const query = status ? `?status=${status}` : '';
    return fetchAPI(`/partners/${query}`);
  },
  approve: (id: string) =>
    fetchAPI(`/partners/${id}/approve`, {
      method: 'POST',
    }),
  reject: (id: string) =>
    fetchAPI(`/partners/${id}/reject`, {
      method: 'POST',
    }),
  delete: (id: string) => fetchAPI(`/partners/${id}`, { method: 'DELETE' }),
};

// Warehouses API
export const warehousesAPI = {
  getAll: (params?: Record<string, string>) => {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetchAPI(`/warehouses/${queryString}`);
  },

  getById: (id: string) => fetchAPI(`/warehouses/${id}`),

  create: (data: any) =>
    fetchAPI('/warehouses/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  approve: (id: string) =>
    fetchAPI(`/warehouses/${id}/approve`, { method: 'POST' }),

  delete: (id: string) => fetchAPI(`/warehouses/${id}`, { method: 'DELETE' }),
};

export default {
  auth: authAPI,
  shipments: shipmentsAPI,
  docks: docksAPI,
  schedules: schedulesAPI,
  trucks: trucksAPI,
  analytics: analyticsAPI,
  users: usersAPI,
  rate: rateAPI,
  inquiries: inquiriesAPI,
  partners: partnersAPI,
  warehouses: warehousesAPI,
};
