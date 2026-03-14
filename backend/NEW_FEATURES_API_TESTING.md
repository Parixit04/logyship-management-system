# LogyShip API Testing Guide - New Features

This guide covers testing the new Pickup Scheduling, Dock Slot Booking, and Shipment Booking features.

## Base URL
```
http://localhost:5000/api
```

## Authentication
All endpoints require JWT token in Authorization header:
```
Authorization: Bearer {token}
```

Get token by logging in:
```bash
POST /auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password"
}
```

---

## 1. PICKUP SCHEDULING ENDPOINTS

### 1.1 Request Door-step Pickup
**Endpoint:** `POST /pickup/request-pickup`

**Required Roles:** Customer

**Request Body:**
```json
{
  "pickup_address": "123 Main Street, Apartment 4B",
  "pickup_city": "New Delhi",
  "pickup_state": "Delhi",
  "pickup_pincode": "110001",
  "requested_date": "2026-02-25",
  "requested_time_slot": "MORNING"
}
```

**Time Slot Options:**
- `MORNING` (9:00 AM - 12:00 PM)
- `AFTERNOON` (1:00 PM - 4:00 PM)
- `EVENING` (5:00 PM - 8:00 PM)

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/pickup/request-pickup \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "pickup_address": "123 Main St, Apt 4B",
    "pickup_city": "New Delhi",
    "pickup_state": "Delhi",
    "pickup_pincode": "110001",
    "requested_date": "2026-02-25",
    "requested_time_slot": "MORNING"
  }'
```

**Success Response (201):**
```json
{
  "message": "Pickup request created",
  "pickup_id": "uuid-here",
  "scheduled_time": "2026-02-25T09:00:00",
  "status": "pending"
}
```

---

### 1.2 Get My Pickups
**Endpoint:** `GET /pickup/my-pickups`

**Required Roles:** Customer

**Example cURL:**
```bash
curl -X GET http://localhost:5000/api/pickup/my-pickups \
  -H "Authorization: Bearer {token}"
```

**Success Response (200):**
```json
{
  "pickups": [
    {
      "id": "uuid",
      "address": "123 Main St, Apt 4B",
      "city": "New Delhi",
      "pincode": "110001",
      "scheduled_time": "2026-02-25T09:00:00",
      "time_slot": "MORNING",
      "status": "pending",
      "shipment_id": null,
      "driver": null
    }
  ]
}
```

---

### 1.3 Get Pending Pickups (For Drivers/Managers)
**Endpoint:** `GET /pickup/pending-pickups`

**Required Roles:** Manager, Admin, Driver

**Example cURL:**
```bash
curl -X GET http://localhost:5000/api/pickup/pending-pickups \
  -H "Authorization: Bearer {token}"
```

**Success Response (200):**
```json
{
  "pending_pickups": [
    {
      "id": "uuid",
      "customer": "John Doe",
      "address": "123 Main St",
      "city": "New Delhi",
      "pincode": "110001",
      "phone": "9876543210",
      "scheduled_time": "2026-02-25T09:00:00",
      "time_slot": "MORNING",
      "shipment_id": null
    }
  ]
}
```

---

### 1.4 Accept Pickup (Driver)
**Endpoint:** `POST /pickup/pickups/{pickup_id}/accept`

**Required Roles:** Driver

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/pickup/pickups/uuid-here/accept \
  -H "Authorization: Bearer {token}"
```

**Success Response (200):**
```json
{
  "message": "Pickup accepted",
  "pickup_id": "uuid",
  "customer_address": "123 Main St, Apt 4B",
  "scheduled_time": "2026-02-25T09:00:00"
}
```

---

### 1.5 Complete Pickup (Driver)
**Endpoint:** `POST /pickup/pickups/{pickup_id}/complete`

**Required Roles:** Driver

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/pickup/pickups/uuid-here/complete \
  -H "Authorization: Bearer {token}"
```

**Success Response (200):**
```json
{
  "message": "Pickup completed",
  "pickup_id": "uuid"
}
```

---

### 1.6 Cancel Pickup
**Endpoint:** `POST /pickup/pickups/{pickup_id}/cancel`

**Required Roles:** Customer (own only), Manager, Admin

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/pickup/pickups/uuid-here/cancel \
  -H "Authorization: Bearer {token}"
```

**Success Response (200):**
```json
{
  "message": "Pickup cancelled"
}
```

---

## 2. DOCK SLOT BOOKING ENDPOINTS

### 2.1 Get Available Slots
**Endpoint:** `GET /docks/available-slots`

**Query Parameters:**
- `dock_id` (optional): Filter by specific dock
- `date` (required): YYYY-MM-DD format
- `booking_type` (optional): LOADING or UNLOADING (default: LOADING)

**Example cURL:**
```bash
curl -X GET "http://localhost:5000/api/docks/available-slots?date=2026-02-25&booking_type=LOADING" \
  -H "Authorization: Bearer {token}"
```

**Success Response (200):**
```json
{
  "available_slots": [
    {
      "dock_id": "uuid",
      "dock_name": "Dock A",
      "dock_city": "New Delhi",
      "slot_time": "2026-02-25T06:00:00",
      "booking_type": "LOADING"
    },
    {
      "dock_id": "uuid",
      "dock_name": "Dock A",
      "dock_city": "New Delhi",
      "slot_time": "2026-02-25T07:00:00",
      "booking_type": "LOADING"
    }
  ]
}
```

---

### 2.2 Book Dock Slot
**Endpoint:** `POST /docks/book-slot`

**Request Body:**
```json
{
  "dock_id": "uuid-of-dock",
  "booking_date": "2026-02-25",
  "booking_time": "14:00",
  "booking_type": "LOADING",
  "estimated_duration_mins": 60,
  "truck_id": "uuid-optional",
  "shipment_id": "uuid-optional"
}
```

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/docks/book-slot \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "dock_id": "uuid-here",
    "booking_date": "2026-02-25",
    "booking_time": "14:00",
    "booking_type": "LOADING",
    "estimated_duration_mins": 60
  }'
```

**Success Response (201):**
```json
{
  "message": "Dock slot booked successfully",
  "booking_id": "uuid",
  "dock_name": "Dock A",
  "booking_datetime": "2026-02-25T14:00:00",
  "duration_mins": 60,
  "status": "booked"
}
```

---

### 2.3 Get My Bookings
**Endpoint:** `GET /docks/my-bookings`

**Example cURL:**
```bash
curl -X GET http://localhost:5000/api/docks/my-bookings \
  -H "Authorization: Bearer {token}"
```

**Success Response (200):**
```json
{
  "bookings": [
    {
      "id": "uuid",
      "dock_name": "Dock A",
      "booking_date": "2026-02-25",
      "booking_time": "14:00",
      "booking_type": "LOADING",
      "duration": 60,
      "truck_id": null,
      "status": "booked"
    }
  ]
}
```

---

### 2.4 Start Booking
**Endpoint:** `POST /docks/bookings/{booking_id}/start`

**Required Roles:** Manager, Admin, Dock Operator

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/docks/bookings/uuid-here/start \
  -H "Authorization: Bearer {token}"
```

**Success Response (200):**
```json
{
  "message": "Booking started",
  "booking_id": "uuid"
}
```

---

### 2.5 Complete Booking
**Endpoint:** `POST /docks/bookings/{booking_id}/complete`

**Required Roles:** Manager, Admin, Dock Operator

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/docks/bookings/uuid-here/complete \
  -H "Authorization: Bearer {token}"
```

**Success Response (200):**
```json
{
  "message": "Booking completed",
  "booking_id": "uuid"
}
```

---

### 2.6 Cancel Booking
**Endpoint:** `POST /docks/bookings/{booking_id}/cancel`

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/docks/bookings/uuid-here/cancel \
  -H "Authorization: Bearer {token}"
```

**Success Response (200):**
```json
{
  "message": "Booking cancelled"
}
```

---

### 2.7 Get Dock Schedule
**Endpoint:** `GET /docks/dock-schedule/{dock_id}`

**Query Parameters:**
- `from` (required): YYYY-MM-DD format
- `to` (required): YYYY-MM-DD format

**Example cURL:**
```bash
curl -X GET "http://localhost:5000/api/docks/dock-schedule/uuid-here?from=2026-02-25&to=2026-02-26" \
  -H "Authorization: Bearer {token}"
```

**Success Response (200):**
```json
{
  "dock": {
    "id": "uuid",
    "name": "Dock A",
    "city": "New Delhi",
    "address": "123 Dock Street"
  },
  "bookings": [
    {
      "id": "uuid",
      "shipment_id": null,
      "truck_id": null,
      "booking_type": "LOADING",
      "start_time": "2026-02-25T14:00:00",
      "end_time": null,
      "duration_mins": 60,
      "status": "booked"
    }
  ]
}
```

---

## 3. TESTING WORKFLOW

### Complete Pickup Request Flow
```bash
# 1. Customer requests pickup
curl -X POST http://localhost:5000/api/pickup/request-pickup \
  -H "Authorization: Bearer {customer_token}" \
  -d '...'

# 2. Driver views pending pickups
curl -X GET http://localhost:5000/api/pickup/pending-pickups \
  -H "Authorization: Bearer {driver_token}"

# 3. Driver accepts pickup
curl -X POST http://localhost:5000/api/pickup/pickups/{pickup_id}/accept \
  -H "Authorization: Bearer {driver_token}"

# 4. Driver completes pickup
curl -X POST http://localhost:5000/api/pickup/pickups/{pickup_id}/complete \
  -H "Authorization: Bearer {driver_token}"
```

### Complete Dock Booking Flow
```bash
# 1. Check available slots
curl -X GET "http://localhost:5000/api/docks/available-slots?date=2026-02-25" \
  -H "Authorization: Bearer {token}"

# 2. Book a slot
curl -X POST http://localhost:5000/api/docks/book-slot \
  -H "Authorization: Bearer {token}" \
  -d '...'

# 3. Start booking (Manager/Dock Operator)
curl -X POST http://localhost:5000/api/docks/bookings/{booking_id}/start \
  -H "Authorization: Bearer {manager_token}"

# 4. Complete booking (Manager/Dock Operator)
curl -X POST http://localhost:5000/api/docks/bookings/{booking_id}/complete \
  -H "Authorization: Bearer {manager_token}"
```

---

## 4. ERROR HANDLING

### Common Error Responses

**400 - Bad Request:**
```json
{
  "error": "Required field is missing"
}
```

**401 - Unauthorized:**
```json
{
  "error": "Missing or invalid token"
}
```

**403 - Forbidden:**
```json
{
  "error": "Only drivers can accept pickups"
}
```

**404 - Not Found:**
```json
{
  "error": "Pickup request not found"
}
```

**409 - Conflict:**
```json
{
  "error": "Time slot is already booked"
}
```

---

## 5. POSTMAN COLLECTION

Import this into Postman as a collection:

```json
{
  "info": {
    "name": "LogyShip New Features API",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Pickup Scheduling",
      "item": [
        {
          "name": "Request Pickup",
          "request": {
            "method": "POST",
            "url": "{{base_url}}/pickup/request-pickup",
            "header": [
              {"key": "Authorization", "value": "Bearer {{token}}"},
              {"key": "Content-Type", "value": "application/json"}
            ]
          }
        }
      ]
    }
  ]
}
```

---

## 6. NOTES

- All timestamps are in UTC (ISO 8601 format)
- Dates must be in YYYY-MM-DD format
- Times must be in HH:MM format (24-hour)
- All responses include appropriate HTTP status codes
- Errors include descriptive messages for debugging
