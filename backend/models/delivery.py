"""
Delivery Module for LogyShip
Handles delivery attempts, proof of delivery, and delivery confirmations
"""

from extensions import db
from datetime import datetime
import uuid


class DeliveryAttempt(db.Model):
    """Track delivery attempts for a shipment"""
    __tablename__ = 'delivery_attempts'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    shipment_id = db.Column(db.String(36), db.ForeignKey('shipments.id'), nullable=False)
    driver_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)
    
    attempt_number = db.Column(db.Integer, default=1)
    attempted_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Attempt details
    status = db.Column(db.String(20))  # SUCCESS, FAILED, RESCHEDULED, UNABLE_TO_LOCATE
    
    # Reason for failure
    failure_reason = db.Column(db.String(255), nullable=True)  # CUSTOMER_NOT_AVAILABLE, WRONG_ADDRESS, REFUSED, etc.
    
    # Location
    latitude = db.Column(db.Float)
    longitude = db.Column(db.Float)
    
    # Next attempt
    rescheduled_date = db.Column(db.DateTime, nullable=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class ProofOfDelivery(db.Model):
    """Store proof of delivery documents"""
    __tablename__ = 'proof_of_delivery'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    shipment_id = db.Column(db.String(36), db.ForeignKey('shipments.id'), nullable=False)
    delivery_attempt_id = db.Column(db.String(36), db.ForeignKey('delivery_attempts.id'), nullable=False)
    
    # Recipient details
    recipient_name = db.Column(db.String(100), nullable=False)
    recipient_signature = db.Column(db.Text, nullable=True)  # Base64 or path to signature image
    
    # Photos
    delivery_photo_url = db.Column(db.String(500), nullable=True)
    package_condition_photo_url = db.Column(db.String(500), nullable=True)
    
    # Package condition
    package_condition = db.Column(db.String(20))  # INTACT, DAMAGED, MISSING_ITEMS, etc.
    condition_notes = db.Column(db.Text, nullable=True)
    
    # Delivery details
    delivery_timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    delivery_location = db.Column(db.String(255), nullable=True)
    
    # OTP verification
    otp_code = db.Column(db.String(6), nullable=True)
    otp_verified = db.Column(db.Boolean, default=False)
    otp_verified_at = db.Column(db.DateTime, nullable=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class DeliveryFeedback(db.Model):
    """Customer feedback after delivery"""
    __tablename__ = 'delivery_feedback'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    shipment_id = db.Column(db.String(36), db.ForeignKey('shipments.id'), nullable=False)
    customer_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)
    driver_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)
    
    # Ratings (1-5)
    delivery_timeliness_rating = db.Column(db.Integer)  # 1-5
    driver_behavior_rating = db.Column(db.Integer)  # 1-5
    package_condition_rating = db.Column(db.Integer)  # 1-5
    overall_experience_rating = db.Column(db.Integer)  # 1-5
    
    # Comments
    comments = db.Column(db.Text, nullable=True)
    issues_reported = db.Column(db.Text, nullable=True)
    
    # Recommendations
    would_recommend = db.Column(db.Boolean, default=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class DeliveryException(db.Model):
    """Track delivery exceptions and issues"""
    __tablename__ = 'delivery_exceptions'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    shipment_id = db.Column(db.String(36), db.ForeignKey('shipments.id'), nullable=False)
    
    # Exception type
    exception_type = db.Column(db.String(50), nullable=False)  # OUT_OF_DELIVERY_AREA, DAMAGED_IN_TRANSIT, LOST, WEATHER_DELAY, etc.
    
    # Details
    description = db.Column(db.Text)
    severity = db.Column(db.String(20))  # LOW, MEDIUM, HIGH, CRITICAL
    
    # Action
    action_taken = db.Column(db.String(255), nullable=True)
    action_taken_by = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=True)
    action_timestamp = db.Column(db.DateTime, nullable=True)
    
    # Resolution
    resolution = db.Column(db.String(255), nullable=True)
    resolved_at = db.Column(db.DateTime, nullable=True)
    is_resolved = db.Column(db.Boolean, default=False)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class DeliveryRoute(db.Model):
    """Planned delivery routes for drivers"""
    __tablename__ = 'delivery_routes'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    driver_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)
    truck_id = db.Column(db.String(36), db.ForeignKey('trucks.id'), nullable=False)
    
    # Route details
    route_date = db.Column(db.Date, nullable=False)
    route_name = db.Column(db.String(100), nullable=False)
    
    # Route optimization
    total_distance_km = db.Column(db.Float)
    estimated_delivery_count = db.Column(db.Integer)
    estimated_completion_time_mins = db.Column(db.Integer)
    
    # Status
    status = db.Column(db.String(20), default='planned')  # planned, in_progress, completed, on_hold
    
    # Actual metrics
    actual_distance_km = db.Column(db.Float, nullable=True)
    actual_delivery_count = db.Column(db.Integer, nullable=True)
    actual_completion_time_mins = db.Column(db.Integer, nullable=True)
    
    # Route stops
    route_json = db.Column(db.Text, nullable=True)  # JSON array of stops
    
    started_at = db.Column(db.DateTime, nullable=True)
    completed_at = db.Column(db.DateTime, nullable=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class DeliverySlot(db.Model):
    """Delivery time slot preferences"""
    __tablename__ = 'delivery_slots'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    shipment_id = db.Column(db.String(36), db.ForeignKey('shipments.id'), nullable=False)
    customer_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)
    
    # Preferred slot
    preferred_date = db.Column(db.Date, nullable=False)
    slot_type = db.Column(db.String(20), nullable=False)  # MORNING, AFTERNOON, EVENING, WEEKEND
    start_time = db.Column(db.Time)
    end_time = db.Column(db.Time)
    
    # Alternative slots
    is_flexible = db.Column(db.Boolean, default=False)
    alternative_dates = db.Column(db.Text, nullable=True)  # JSON array
    
    # Contact preference
    contact_via = db.Column(db.String(20))  # SMS, WHATSAPP, EMAIL, CALL
    contact_number = db.Column(db.String(20), nullable=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
