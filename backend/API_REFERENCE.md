# LogyShip API - Complete Endpoint Reference

## Authentication Endpoints

### Register User
```
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123",
  "first_name": "John",
  "last_name": "Doe",
  "phone": "555-1234",
  "role": "customer",
  "company_name": "Acme Corp"
}

Response: 201 Created
{
  "message": "User registered successfully",
  "user": {...},
  "access_token": "eyJ..."
}
```

### Login
```
POST /api/auth/login
Content-Type: application/json

{
  "email": "admin@test.com",
  "password": "admin123"
}

Response: 200 OK
{
  "message": "Login successful",
  "user": {...},
  "access_token": "eyJ..."
}
```

### Get Current User
```
GET /api/auth/me
Authorization: Bearer <access_token>

Response: 200 OK
{
  "user": {...}
}
```

---

## Truck Fleet Management

### List All Trucks
```
GET /api/trucks
Authorization: Bearer <access_token>

Query Parameters:
  ?status=available
  ?type=dry_van

Response: 200 OK
{
  "trucks": [
    {
      "id": "uuid",
      "truck_number": "TEST-TRUCK-001",
      "license_plate": "LY-001-TEST",
      "truck_type": "dry_van",
      "capacity_kg": 25000,
      "status": "available",
      "tracking_enabled": true,
      "current_latitude": 40.7128,
      "current_longitude": -74.006,
      "current_speed_kmh": 60,
      "current_bearing_degrees": 90,
      "created_at": "2026-02-21T16:49:19"
    }
  ]
}
```

### Get Single Truck
```
GET /api/trucks/<truck_id>
Authorization: Bearer <access_token>

Response: 200 OK
{
  "truck": {...}
}
```

### Create Truck
```
POST /api/trucks
Authorization: Bearer <access_token> (manager required)
Content-Type: application/json

{
  "truck_number": "TRUCK-003",
  "license_plate": "LY-003-NEW",
  "vin": "VIN003NEW123456",
  "truck_type": "flatbed",
  "make": "MAN",
  "model": "TGX",
  "year": 2023,
  "capacity_kg": 30000,
  "volume_cbm": 90,
  "gps_device_id": "GPS003",
  "tracking_enabled": true,
  "registration_expiry": "2027-02-21",
  "insurance_expiry": "2026-08-21",
  "inspection_due": "2026-05-21"
}

Response: 201 Created
{
  "message": "Truck created successfully",
  "truck": {...}
}
```

### Update Truck
```
PUT /api/trucks/<truck_id>
Authorization: Bearer <access_token> (manager required)

{
  "status": "maintenance",
  "mileage_km": 125000
}

Response: 200 OK
```

### Update Truck Location
```
POST /api/trucks/<truck_id>/location/update
Authorization: Bearer <access_token>

{
  "latitude": 40.7200,
  "longitude": -74.0100,
  "speed_kmh": 75,
  "bearing_degrees": 180
}

Response: 200 OK
```

### Assign Driver to Truck
```
POST /api/trucks/<truck_id>/assign-driver
Authorization: Bearer <access_token> (manager required)

{
  "driver_id": "uuid"
}

Response: 200 OK
```

### Schedule Maintenance
```
POST /api/trucks/<truck_id>/maintenance
Authorization: Bearer <access_token> (manager required)

{
  "next_maintenance_due": "2026-03-21T00:00:00"
}

Response: 200 OK
```

### Get Truck Statistics
```
GET /api/trucks/stats
Authorization: Bearer <access_token>

Response: 200 OK
{
  "total_trucks": 2,
  "available_trucks": 2,
  "in_use_trucks": 0,
  "maintenance_trucks": 0,
  "out_of_service": 0
}
```

---

## Dock Management

### List All Docks
```
GET /api/docks
Authorization: Bearer <access_token>

Query Parameters:
  ?status=available
  ?zone=A
  ?type=standard

Response: 200 OK
{
  "docks": [
    {
      "id": "uuid",
      "dock_number": "TEST-DOCK-01",
      "name": "Loading Bay 1",
      "dock_type": "standard",
      "capacity_kg": 50000,
      "status": "available",
      "zone": "A",
      "latitude": 40.7128,
      "longitude": -74.006,
      "location_accuracy_meters": 10
    }
  ]
}
```

### Get Single Dock
```
GET /api/docks/<dock_id>
Authorization: Bearer <access_token>

Response: 200 OK
{
  "dock": {...}
}
```

### Create Dock
```
POST /api/docks
Authorization: Bearer <access_token> (manager required)

{
  "dock_number": "DOCK-03",
  "name": "Hazmat Bay",
  "dock_type": "hazmat",
  "capacity_kg": 40000,
  "length_m": 14,
  "width_m": 4,
  "zone": "C",
  "latitude": 40.7200,
  "longitude": -74.0100,
  "has_dock_leveler": true,
  "has_hazmat_certification": true
}

Response: 201 Created
```

### Update Dock Location
```
PUT /api/docks/<dock_id>/location
Authorization: Bearer <access_token> (manager required)

{
  "latitude": 40.7300,
  "longitude": -74.0200,
  "location_accuracy_meters": 5
}

Response: 200 OK
```

### Check Dock Availability
```
GET /api/docks/<dock_id>/availability
Authorization: Bearer <access_token>

Query Parameters:
  ?start_time=2026-02-22T09:00:00
  ?end_time=2026-02-22T12:00:00

Response: 200 OK
{
  "dock_id": "uuid",
  "is_available": true
}
```

### Get Dock Utilization
```
GET /api/docks/<dock_id>/utilization
Authorization: Bearer <access_token>

Query Parameters:
  ?days=7

Response: 200 OK
{
  "dock_id": "uuid",
  "utilization_percentage": 65.5,
  "period_days": 7
}
```

---

## Shipment Management

### List All Shipments
```
GET /api/shipments
Authorization: Bearer <access_token>

Query Parameters:
  ?status=pending
  ?priority=high
  ?page=1
  ?per_page=20

Response: 200 OK
{
  "shipments": [...],
  "total": 2,
  "pages": 1,
  "current_page": 1
}
```

### Get Single Shipment
```
GET /api/shipments/<shipment_id>
Authorization: Bearer <access_token>

Response: 200 OK
{
  "shipment": {
    "id": "uuid",
    "tracking_number": "TEST-LS-20260221-001",
    "status": "pending",
    "origin": "Los Angeles, CA",
    "destination": "New York, NY",
    "cargo_type": "Electronics",
    "weight_kg": 5000,
    "priority": "normal"
  }
}
```

### Create Shipment
```
POST /api/shipments
Authorization: Bearer <access_token>

{
  "origin": "Chicago, IL",
  "destination": "Atlanta, GA",
  "origin_address": "123 Port St",
  "destination_address": "456 Dock Ave",
  "cargo_type": "Machinery",
  "cargo_description": "Industrial equipment",
  "weight_kg": 12000,
  "volume_cbm": 50,
  "packages_count": 20,
  "priority": "high",
  "customer_reference": "CUST-2026-001",
  "expected_arrival": "2026-02-25T15:00:00",
  "expected_departure": "2026-02-22T08:00:00"
}

Response: 201 Created
{
  "message": "Shipment created successfully",
  "shipment": {...}
}
```

### Update Shipment
```
PUT /api/shipments/<shipment_id>
Authorization: Bearer <access_token>

{
  "status": "in_transit",
  "truck_id": "uuid",
  "driver_id": "uuid",
  "dock_id": "uuid"
}

Response: 200 OK
```

### Update Shipment Status
```
PATCH /api/shipments/<shipment_id>/status
Authorization: Bearer <access_token>

{
  "status": "completed",
  "delay_reason": "Traffic"
}

Response: 200 OK
```

### Public Tracking (No Auth)
```
GET /api/shipments/track/<tracking_number>

Response: 200 OK
{
  "tracking_number": "TEST-LS-20260221-001",
  "status": "in_transit",
  "origin": "Los Angeles, CA",
  "destination": "New York, NY",
  "expected_arrival": "2026-02-25T15:00:00",
  "actual_arrival": null
}
```

### Get Shipment Statistics
```
GET /api/shipments/stats
Authorization: Bearer <access_token>

Response: 200 OK
{
  "stats": {
    "total": 2,
    "pending": 1,
    "in_transit": 0,
    "at_dock": 0,
    "completed": 1,
    "delayed": 0
  }
}
```

---

## Analytics & Dashboard

### Get Dashboard Data
```
GET /api/analytics/dashboard
Authorization: Bearer <access_token>

Response: 200 OK
{
  "shipments": {
    "total": 2,
    "pending": 1,
    "in_transit": 0,
    "at_dock": 0,
    "completed_today": 0,
    "delayed": 0
  },
  "docks": {
    "total": 2,
    "available": 2,
    "occupied": 0,
    "utilization": 0.0
  },
  "trucks": {
    "total": 2,
    "available": 2,
    "in_use": 0,
    "maintenance": 0
  },
  "on_time_delivery_rate": 0,
  "avg_wait_time_minutes": 0,
  "updated_at": "2026-02-21T16:53:51"
}
```

### Shipment Trend (Last 7 Days)
```
GET /api/analytics/shipments/trend
Authorization: Bearer <access_token>

Query Parameters:
  ?days=7

Response: 200 OK
{
  "trend": [
    {"date": "2026-02-14", "count": 0},
    {"date": "2026-02-15", "count": 0},
    ...
    {"date": "2026-02-21", "count": 2}
  ]
}
```

### Performance Metrics
```
GET /api/analytics/performance
Authorization: Bearer <access_token>

Response: 200 OK
{
  "on_time_delivery_rate": 100.0,
  "average_loading_time_minutes": 45.0,
  "dock_efficiency": 95.0,
  "total_completed": 10
}
```

### Real-Time Data
```
GET /api/analytics/realtime
Authorization: Bearer <access_token>

Response: 200 OK
{
  "active_shipments": 1,
  "trucks_at_dock": 0,
  "waiting_trucks": 1,
  "completed_today": 0,
  "timestamp": "2026-02-21T16:53:51"
}
```

---

## Location Tracking

### Get Truck Current Location
```
GET /api/tracking/trucks/<truck_id>/location
Authorization: Bearer <access_token>

Response: 200 OK
{
  "id": "uuid",
  "latitude": 40.7128,
  "longitude": -74.006,
  "speed_kmh": 60,
  "bearing_degrees": 90,
  "timestamp": "2026-02-21T16:53:51"
}
```

### Get Location History
```
GET /api/tracking/trucks/<truck_id>/location/history
Authorization: Bearer <access_token>

Query Parameters:
  ?hours=24
  ?limit=100

Response: 200 OK
{
  "history": [
    {
      "latitude": 40.7128,
      "longitude": -74.006,
      "speed_kmh": 0,
      "bearing_degrees": 0,
      "recorded_at": "2026-02-21T16:49:19"
    }
  ]
}
```

### Manage Geofences
```
GET /api/tracking/geofences
POST /api/tracking/geofences
DELETE /api/tracking/geofences/<id>

POST payload:
{
  "name": "NYC Warehouse Zone",
  "latitude": 40.7128,
  "longitude": -74.006,
  "radius_meters": 500,
  "zone_type": "warehouse",
  "dock_id": "uuid"
}
```

### Location Alerts
```
GET /api/tracking/alerts
POST /api/tracking/alerts/<id>/acknowledge
POST /api/tracking/alerts/<id>/resolve

Response includes:
{
  "id": "uuid",
  "alert_type": "geofence_entry",
  "title": "Truck entered geofence",
  "status": "active",
  "severity": "info",
  "created_at": "2026-02-21T16:53:51"
}
```

### Calculate Distance
```
POST /api/tracking/distance/calculate
Authorization: Bearer <access_token>

{
  "lat1": 40.7128,
  "lon1": -74.006,
  "lat2": 34.0522,
  "lon2": -118.2437
}

Response: 200 OK
{
  "distance_km": 3935.75,
  "distance_m": 3935754.23,
  "distance_miles": 2445.16
}
```

---

## Error Responses

### 400 Bad Request
```json
{
  "error": "Missing required field: truck_number"
}
```

### 401 Unauthorized
```json
{
  "error": "Invalid email or password"
}
```

### 403 Forbidden
```json
{
  "error": "Manager access required"
}
```

### 404 Not Found
```json
{
  "error": "Truck not found"
}
```

### 409 Conflict
```json
{
  "error": "Truck number already exists"
}
```

---

## Status Codes

| Code | Meaning |
|------|---------|
| 200 | OK - Request successful |
| 201 | Created - Resource created successfully |
| 400 | Bad Request - Invalid input |
| 401 | Unauthorized - Authentication required |
| 403 | Forbidden - Insufficient permissions |
| 404 | Not Found - Resource doesn't exist |
| 409 | Conflict - Duplicate resource |
| 500 | Server Error - Internal error |

---

## Authentication

All endpoints (except public tracking) require JWT Bearer token:

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

Tokens expire in 24 hours. Obtain new token by logging in.

---

**Last Updated**: 2026-02-21  
**API Version**: 1.0  
**Status**: Production Ready ✅
