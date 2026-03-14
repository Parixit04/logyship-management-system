"""
Enhanced Shipment Model with multiple service types
Supports Express Parcel, PTL, FTL, Warehousing
"""
from datetime import datetime
import uuid
from extensions import db


class ShipmentService(db.Model):
    """Shipment service types"""
    __tablename__ = "shipment_services"
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = db.Column(db.String(50), nullable=False, unique=True)  # EXPRESS, PTL, FTL, WAREHOUSE
    description = db.Column(db.Text)
    base_rate = db.Column(db.Float)  # Base rate per kg
    minimum_charge = db.Column(db.Float)  # Minimum shipment charge
    transit_days_min = db.Column(db.Integer)  # Minimum transit time
    transit_days_max = db.Column(db.Integer)  # Maximum transit time
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class RateCard(db.Model):
    """Custom pricing for customers"""
    __tablename__ = "rate_cards"
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    customer_id = db.Column(db.String(36), db.ForeignKey("users.id"), nullable=False)
    service_id = db.Column(db.String(36), db.ForeignKey("shipment_services.id"), nullable=False)
    
    # Pricing tiers
    weight_from = db.Column(db.Float)  # Weight range start (kg)
    weight_to = db.Column(db.Float)    # Weight range end (kg)
    rate_per_kg = db.Column(db.Float)  # Custom rate
    minimum_charge = db.Column(db.Float)  # Minimum for this tier
    
    # Regional pricing
    zone = db.Column(db.String(20))  # LOCAL, NATIONAL, INTERNATIONAL
    origin_state = db.Column(db.String(50), nullable=True)
    destination_state = db.Column(db.String(50), nullable=True)
    
    effective_from = db.Column(db.DateTime)
    effective_to = db.Column(db.DateTime)
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class PickupRequest(db.Model):
    """Door-step pickup scheduling"""
    __tablename__ = "pickup_requests"
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    customer_id = db.Column(db.String(36), db.ForeignKey("users.id"), nullable=False)
    shipment_id = db.Column(db.String(36), db.ForeignKey("shipments.id"), nullable=True)
    
    pickup_address = db.Column(db.Text, nullable=False)
    pickup_city = db.Column(db.String(100))
    pickup_state = db.Column(db.String(100))
    pickup_pincode = db.Column(db.String(10))
    
    requested_date = db.Column(db.DateTime)
    requested_time_slot = db.Column(db.String(20))  # MORNING, AFTERNOON, EVENING
    
    status = db.Column(db.String(20), default="pending")  # pending, confirmed, completed, cancelled
    driver_id = db.Column(db.String(36), db.ForeignKey("users.id"), nullable=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class Warehouse(db.Model):
    """Warehouse/fulfillment center"""
    __tablename__ = "warehouses"
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    warehouse_code = db.Column(db.String(50), unique=True, nullable=False)
    name = db.Column(db.String(100), nullable=False)
    
    address = db.Column(db.Text)
    city = db.Column(db.String(100))
    state = db.Column(db.String(100))
    pincode = db.Column(db.String(10))
    
    latitude = db.Column(db.Float)
    longitude = db.Column(db.Float)
    
    capacity_sqft = db.Column(db.Float)  # Storage capacity
    manager_id = db.Column(db.String(36), db.ForeignKey("users.id"), nullable=True)
    
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class DockResource(db.Model):
    """Trucks, staff, and equipment at docks"""
    __tablename__ = "dock_resources"
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    dock_id = db.Column(db.String(36), db.ForeignKey("docks.id"), nullable=False)
    resource_type = db.Column(db.String(20))  # TRUCK, STAFF, EQUIPMENT
    
    # For trucks
    truck_id = db.Column(db.String(36), db.ForeignKey("trucks.id"), nullable=True)
    driver_id = db.Column(db.String(36), db.ForeignKey("users.id"), nullable=True)
    
    # For staff
    staff_name = db.Column(db.String(100), nullable=True)
    staff_role = db.Column(db.String(50), nullable=True)  # LOADER, UNLOADER, SUPERVISOR
    
    availability_status = db.Column(db.String(20), default="available")  # available, busy, break
    shift_start = db.Column(db.Time)
    shift_end = db.Column(db.Time)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class DockSlotBooking(db.Model):
    """Reservations for dock slots"""
    __tablename__ = "dock_slot_bookings"
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    schedule_id = db.Column(db.String(36), db.ForeignKey("dock_schedules.id"), nullable=False)
    shipment_id = db.Column(db.String(36), db.ForeignKey("shipments.id"), nullable=False)
    truck_id = db.Column(db.String(36), db.ForeignKey("trucks.id"), nullable=True)
    
    booking_type = db.Column(db.String(20))  # LOADING, UNLOADING
    estimated_duration_mins = db.Column(db.Integer)  # How long will it take
    
    status = db.Column(db.String(20), default="booked")  # booked, in_progress, completed, cancelled
    
    actual_start_time = db.Column(db.DateTime)
    actual_end_time = db.Column(db.DateTime)
    
    notes = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class RTOTracking(db.Model):
    """Return to Origin (RTO) tracking"""
    __tablename__ = "rto_tracking"
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    shipment_id = db.Column(db.String(36), db.ForeignKey("shipments.id"), nullable=False)
    
    reason = db.Column(db.Text)  # Why is it being returned
    initiated_by = db.Column(db.String(50))  # CUSTOMER, SYSTEM, MANUAL
    initiated_date = db.Column(db.DateTime)
    
    status = db.Column(db.String(20), default="initiated")  # initiated, in_transit, delivered, failed
    estimated_return_date = db.Column(db.DateTime)
    actual_return_date = db.Column(db.DateTime)
    
    refund_amount = db.Column(db.Float)
    refund_status = db.Column(db.String(20))  # pending, processed
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class AddressIntelligence(db.Model):
    """Address validation and standardization"""
    __tablename__ = "address_intelligence"
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    
    # Raw input
    raw_address = db.Column(db.Text)
    
    # Standardized
    standardized_address = db.Column(db.Text)
    building_name = db.Column(db.String(200))
    street = db.Column(db.String(200))
    city = db.Column(db.String(100))
    state = db.Column(db.String(100))
    pincode = db.Column(db.String(10))
    
    latitude = db.Column(db.Float)
    longitude = db.Column(db.Float)
    
    confidence_score = db.Column(db.Float)  # 0-100 confidence
    delivery_difficulty = db.Column(db.String(20))  # EASY, MODERATE, DIFFICULT
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
