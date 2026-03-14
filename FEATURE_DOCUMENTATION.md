# LogyShip - Complete Feature Documentation

LogyShip is a professional logistics management platform inspired by Delhivery.com with real-time tracking, door-step pickup scheduling, and dock slot booking features.

## Table of Contents
1. [Project Overview](#project-overview)
2. [Architecture](#architecture)
3. [Features](#features)
4. [API Endpoints](#api-endpoints)
5. [Database Models](#database-models)
6. [Frontend Pages](#frontend-pages)
7. [Installation & Setup](#installation--setup)
8. [Testing](#testing)

---

## Project Overview

**LogyShip** is a full-stack logistics management system designed to streamline shipment booking, tracking, and delivery operations. It provides a seamless experience for customers, businesses, drivers, and administrators.

### Key Capabilities
- Real-time shipment tracking with GPS integration
- Door-step pickup scheduling with flexible time slots
- Dock slot booking and resource management
- Live delivery tracking with proof of delivery
- Advanced analytics and reporting
- Customer feedback and ratings system

### Tech Stack
- **Frontend**: React + TypeScript + Tailwind CSS
- **Backend**: Flask + SQLAlchemy + PostgreSQL
- **Real-time**: WebSockets + Redis
- **Maps**: Leaflet + OpenStreetMap
- **Charts**: Recharts + Chart.js

---

## Architecture

### System Components

```
┌─────────────────┐
│   Frontend      │
│  (React/TS)     │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   API Gateway   │
│    (Flask)      │
└────────┬────────┘
         │
    ┌────┴────┬──────────┬──────────┐
    ▼         ▼          ▼          ▼
┌────────┐ ┌──────┐ ┌────────┐ ┌────────┐
│Auth    │ │Track │ │Pickup  │ │Delivery│
│Routes  │ │Routes│ │Routes  │ │Routes  │
└────────┘ └──────┘ └────────┘ └────────┘
    │         │         │           │
    └─────────┴─────────┴───────────┘
            │
            ▼
    ┌──────────────────┐
    │  SQLAlchemy ORM  │
    └────────┬─────────┘
             │
             ▼
    ┌──────────────────┐
    │    PostgreSQL    │
    │    Database      │
    └──────────────────┘
```

### Data Flow
1. **Booking**: Customer → API → Database → Email Notification
2. **Tracking**: Real-time GPS data → WebSocket → Frontend Live Map
3. **Pickup**: Customer request → Driver assignment → Completion
4. **Delivery**: Route optimization → Proof of delivery → Customer feedback

---

## Features

### 1. Shipment Booking
- Real-time price quotes based on origin, destination, and weight
- Multiple service tiers (Express, Standard, Economy)
- Instant booking confirmation
- Digital waybill generation
- Custom pickup scheduling

### 2. Live Tracking
- Real-time GPS tracking with map visualization
- Shipment timeline with status updates
- Current location and driver information
- Estimated delivery date
- SMS/Email/Push notifications

### 3. Pickup Scheduling
- Door-step pickup requests
- Flexible time slots (Morning, Afternoon, Evening)
- Driver assignment and optimization
- Completion confirmation with photos

### 4. Dock Management
- Dock slot booking system
- Real-time availability calendar
- Resource allocation (trucks, staff, equipment)
- Loading/unloading scheduling
- Time slot conflict detection

### 5. Delivery Management
- Multiple delivery attempts tracking
- Proof of delivery (photos + signatures)
- OTP verification for secure delivery
- Customer feedback and ratings (1-5 stars)
- Delivery exceptions and RTO (Return to Origin)

### 6. Analytics & Reporting
- Shipment statistics and trends
- Revenue analytics
- Delivery success rates
- Driver performance metrics
- Customer satisfaction scores

---

## API Endpoints

### Authentication
```
POST   /api/auth/login
POST   /api/auth/register
POST   /api/auth/logout
POST   /api/auth/refresh
```

### Shipment Management
```
GET    /api/shipments              (List all shipments)
POST   /api/shipments              (Create shipment)
GET    /api/shipments/{id}         (Get shipment details)
PUT    /api/shipments/{id}         (Update shipment)
DELETE /api/shipments/{id}         (Cancel shipment)
```

### Pickup Scheduling
```
POST   /api/pickup/request-pickup              (Request pickup)
GET    /api/pickup/my-pickups                  (Get customer pickups)
GET    /api/pickup/pending-pickups             (Get pending for drivers)
POST   /api/pickup/pickups/{id}/accept         (Driver accepts)
POST   /api/pickup/pickups/{id}/complete       (Mark complete)
POST   /api/pickup/pickups/{id}/cancel         (Cancel pickup)
```

### Dock Slot Booking
```
GET    /api/docks/available-slots              (Get available slots)
POST   /api/docks/book-slot                    (Book slot)
GET    /api/docks/my-bookings                  (Get user bookings)
POST   /api/docks/bookings/{id}/start          (Start booking)
POST   /api/docks/bookings/{id}/complete       (Complete booking)
POST   /api/docks/bookings/{id}/cancel         (Cancel booking)
GET    /api/docks/dock-schedule/{dock_id}     (Get dock schedule)
```

### Delivery Management
```
GET    /api/delivery/delivery-attempts/{id}    (Get attempts)
POST   /api/delivery/delivery-attempts         (Record attempt)
POST   /api/delivery/proof-of-delivery         (Upload POD)
POST   /api/delivery/delivery-feedback         (Submit feedback)
GET    /api/delivery/delivery-feedback/{id}    (Get feedback)
POST   /api/delivery/delivery-exceptions       (Report exception)
GET    /api/delivery/delivery-routes/today     (Get today's route)
POST   /api/delivery/delivery-slots            (Set preferences)
```

### Tracking
```
GET    /api/tracking/{shipment_id}             (Track shipment)
GET    /api/tracking/live/{shipment_id}        (Live tracking)
GET    /api/tracking/history/{shipment_id}     (Tracking history)
```

### Analytics
```
GET    /api/analytics/shipments                (Shipment analytics)
GET    /api/analytics/revenue                  (Revenue analytics)
GET    /api/analytics/delivery                 (Delivery analytics)
GET    /api/analytics/drivers                  (Driver performance)
```

---

## Database Models

### Core Models

#### User
```python
- id: UUID
- email: String (unique)
- password_hash: String
- first_name, last_name: String
- phone: String
- role: Enum (customer, driver, manager, admin)
- address: String
- created_at, updated_at: DateTime
```

#### Shipment
```python
- id: UUID
- customer_id: FK (User)
- pickup_address, delivery_address: String
- pickup_pincode, delivery_pincode: String
- weight: Float
- service_type: String (EXPRESS, STANDARD, ECONOMY)
- status: String (pending, picked_up, in_transit, delivered)
- amount: Float
- created_at, delivered_at: DateTime
```

#### PickupRequest
```python
- id: UUID
- customer_id: FK (User)
- shipment_id: FK (Shipment)
- pickup_address, city, state, pincode: String
- requested_date: DateTime
- requested_time_slot: String (MORNING, AFTERNOON, EVENING)
- driver_id: FK (User)
- status: String (pending, confirmed, completed, cancelled)
- created_at, updated_at: DateTime
```

#### DockSlotBooking
```python
- id: UUID
- schedule_id: FK (Dock)
- shipment_id: FK (Shipment)
- truck_id: FK (Truck)
- booking_type: String (LOADING, UNLOADING)
- estimated_duration_mins: Integer
- status: String (booked, in_progress, completed)
- actual_start_time, actual_end_time: DateTime
```

#### DeliveryAttempt
```python
- id: UUID
- shipment_id: FK (Shipment)
- driver_id: FK (User)
- attempt_number: Integer
- status: String (SUCCESS, FAILED, RESCHEDULED)
- failure_reason: String
- latitude, longitude: Float
- rescheduled_date: DateTime
```

#### ProofOfDelivery
```python
- id: UUID
- shipment_id: FK (Shipment)
- delivery_attempt_id: FK (DeliveryAttempt)
- recipient_name: String
- recipient_signature: Text (base64/path)
- delivery_photo_url: String
- package_condition: String (INTACT, DAMAGED, MISSING)
- otp_verified: Boolean
- delivery_timestamp: DateTime
```

#### DeliveryFeedback
```python
- id: UUID
- shipment_id: FK (Shipment)
- customer_id: FK (User)
- driver_id: FK (User)
- delivery_timeliness_rating: Integer (1-5)
- driver_behavior_rating: Integer (1-5)
- overall_experience_rating: Integer (1-5)
- comments: Text
- would_recommend: Boolean
```

---

## Frontend Pages

### Public Pages
- **DelhiveryLanding** (`/`) - Professional landing page with service showcase
- **LiveTrackingPage** (`/track`) - Real-time shipment tracking
- **ShipmentBookingPage** (`/book-shipment`) - Booking with live quotes

### Protected Pages
- **CustomerDashboardPage** (`/dashboard`) - Customer analytics & shipments
- **PickupSchedulingPage** (`/pickup-scheduling`) - Door-step pickup booking
- **DockSlotBookingPage** (`/dock-booking`) - Dock slot reservations
- **ShipmentsPage** (`/shipments`) - Shipment management
- **AnalyticsPage** (`/analytics`) - Advanced analytics
- **DriverPage** (`/driver`) - Driver interface
- **UsersPage** (`/users`) - User management

---

## Installation & Setup

### Prerequisites
- Python 3.8+
- Node.js 16+
- PostgreSQL 12+
- Git

### Backend Setup
```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create database
flask db upgrade

# Seed data
python seed_data.py

# Run server
python app.py
```

### Frontend Setup
```bash
cd app

# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build
```

---

## Testing

### Running Backend Tests
```bash
# Unit tests
python -m pytest backend/tests/

# Integration tests
python test_new_features.py

# API tests
python -m pytest backend/tests/test_api.py -v
```

### Running Frontend Tests
```bash
# Unit tests
npm run test

# Coverage
npm run test:coverage

# E2E tests
npm run test:e2e
```

### Postman Collection
Import `NEW_FEATURES_API_TESTING.md` endpoints into Postman for manual API testing.

---

## Performance Metrics

### Targets
- API response time: < 200ms (95th percentile)
- Page load time: < 2 seconds
- Tracking update frequency: Real-time (< 5 seconds)
- Database query time: < 100ms
- Success rate: > 99.5%

### Monitoring
- Sentry for error tracking
- New Relic for performance monitoring
- CloudWatch for logs

---

## Security

### Implemented
- JWT authentication with refresh tokens
- Password hashing with bcrypt
- CORS protection
- SQL injection prevention (SQLAlchemy ORM)
- Rate limiting on API endpoints
- HTTPS/TLS encryption

### Best Practices
- Secrets stored in environment variables
- Database backups daily
- Access logging enabled
- Input validation on all endpoints

---

## Deployment

### Development
```bash
npm run dev           # Frontend
python app.py         # Backend
```

### Production
```bash
# Docker deployment
docker-compose up

# Or manual deployment
gunicorn app:app --workers 4
npm run build && npm run serve
```

---

## Troubleshooting

### Common Issues

**Database Connection Error**
```
Solution: Check DATABASE_URL environment variable
```

**API CORS Error**
```
Solution: Ensure frontend URL is in CORS_ORIGINS
```

**Map Not Loading**
```
Solution: Check Leaflet and OpenStreetMap API access
```

---

## Future Enhancements

1. **International Shipping** - Support for cross-border shipments
2. **Returns Management** - Automated return shipment handling
3. **AI Routing** - Machine learning for optimal route planning
4. **Subscription Plans** - Monthly/annual billing for businesses
5. **Mobile App** - Native iOS/Android applications
6. **Integration APIs** - Shopify, WooCommerce, BigCommerce
7. **Blockchain Tracking** - Immutable shipment records
8. **Green Logistics** - Carbon footprint tracking

---

## Support

- Documentation: https://docs.logyship.com
- Email: support@logyship.com
- Phone: +91-XXXX-XXXX-XXXX
- Chat: https://chat.logyship.com

---

## License

LogyShip © 2026. All rights reserved.
