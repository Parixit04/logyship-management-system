"""
Dock and DockSchedule Models for LogyShip
Manages dock slots, scheduling, and live location tracking
"""

from datetime import datetime, timedelta
import uuid
from datetime import time

from extensions import db


class Dock(db.Model):
    """Dock model for loading/unloading bays with location tracking"""
    
    __tablename__ = 'docks'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    
    # =====================================================
    # Identification
    # =====================================================
    dock_number = db.Column(db.String(20), unique=True, nullable=False, index=True)
    name = db.Column(db.String(50), nullable=False)
    
    # =====================================================
    # Specifications
    # =====================================================
    dock_type = db.Column(db.String(30), default='standard')  # 'standard', 'oversized', 'refrigerated', 'hazmat'
    capacity_kg = db.Column(db.Float, default=50000)
    length_m = db.Column(db.Float, default=15)
    width_m = db.Column(db.Float, default=4)
    
    # =====================================================
    # Status
    # =====================================================
    status = db.Column(db.String(20), default='available')  # 'available', 'occupied', 'maintenance', 'reserved'
    
    # =====================================================
    # Equipment
    # =====================================================
    has_dock_leveler = db.Column(db.Boolean, default=True)
    has_refrigeration = db.Column(db.Boolean, default=False)
    has_hazmat_certification = db.Column(db.Boolean, default=False)
    
    # =====================================================
    # Operating Hours
    # =====================================================
    operating_hours_start = db.Column(db.Time, default=time(6, 0))
    operating_hours_end = db.Column(db.Time, default=time(22, 0))
    
    # =====================================================
    # Location Tracking
    # =====================================================
    latitude = db.Column(db.Float, nullable=True, index=True)
    longitude = db.Column(db.Float, nullable=True, index=True)
    location_accuracy_meters = db.Column(db.Float, nullable=True)
    location_updated_at = db.Column(db.DateTime, nullable=True)
    
    # =====================================================
    # Zone & Info
    # =====================================================
    zone = db.Column(db.String(20), default='A')
    location_notes = db.Column(db.Text, nullable=True)
    
    # =====================================================
    # Timestamps
    # =====================================================
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # =====================================================
    # Relationships
    # =====================================================
    schedules = db.relationship('DockSchedule', backref='dock', lazy='dynamic', cascade='all, delete-orphan')
    
    def to_dict(self):
        """Convert dock to dictionary"""
        return {
            'id': self.id,
            'dock_number': self.dock_number,
            'name': self.name,
            'dock_type': self.dock_type,
            'capacity_kg': self.capacity_kg,
            'length_m': self.length_m,
            'width_m': self.width_m,
            'status': self.status,
            'has_dock_leveler': self.has_dock_leveler,
            'has_refrigeration': self.has_refrigeration,
            'has_hazmat_certification': self.has_hazmat_certification,
            'operating_hours_start': self.operating_hours_start.isoformat() if self.operating_hours_start else None,
            'operating_hours_end': self.operating_hours_end.isoformat() if self.operating_hours_end else None,
            'latitude': self.latitude,
            'longitude': self.longitude,
            'location_accuracy_meters': self.location_accuracy_meters,
            'location_updated_at': self.location_updated_at.isoformat() if self.location_updated_at else None,
            'zone': self.zone,
            'location_notes': self.location_notes,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
    
    def is_available(self, start_time, end_time):
        """Check if dock is available for given time slot"""
        conflicting_schedules = DockSchedule.query.filter(
            DockSchedule.dock_id == self.id,
            DockSchedule.status.in_(['scheduled', 'in_progress']),
            DockSchedule.start_time < end_time,
            DockSchedule.end_time > start_time
        ).first()
        return conflicting_schedules is None
    
    def get_utilization(self, days=7):
        """Get dock utilization percentage for the last N days"""
        from_date = datetime.utcnow() - timedelta(days=days)
        total_scheduled = DockSchedule.query.filter(
            DockSchedule.dock_id == self.id,
            DockSchedule.start_time >= from_date
        ).count()
        
        # Calculate total available slots
        hours_per_day = 16  # 6 AM to 10 PM
        total_available = hours_per_day * days
        
        if total_available == 0:
            return 0
        
        return min(100, round((total_scheduled / total_available) * 100, 2))
    
    def __repr__(self):
        return f"<Dock {self.dock_number} - {self.status}>"


class DockSchedule(db.Model):
    """Dock schedule model for time slot allocation"""

    __tablename__ = 'dock_schedules'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))

    # ======================
    # Foreign keys
    # ======================
    dock_id = db.Column(db.String(36), db.ForeignKey('docks.id'), nullable=False)
    shipment_id = db.Column(db.String(36), db.ForeignKey('shipments.id'), nullable=True)
    truck_id = db.Column(db.String(36), db.ForeignKey('trucks.id'), nullable=True)
    scheduled_by = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)

    # ======================
    # Relationships (EXPLICIT)
    # ======================
    scheduler = db.relationship(
        "User",
        foreign_keys=[scheduled_by],
        back_populates="dock_schedules"
    )

    # ======================
    # Time slot
    # ======================
    start_time = db.Column(db.DateTime, nullable=False)
    end_time = db.Column(db.DateTime, nullable=False)

    # ======================
    # Status & activity
    # ======================
    status = db.Column(db.String(20), default='scheduled')
    activity_type = db.Column(db.String(30), default='loading')

    # ======================
    # Check-in/out
    # ======================
    checked_in_at = db.Column(db.DateTime, nullable=True)
    checked_out_at = db.Column(db.DateTime, nullable=True)

    expected_duration_minutes = db.Column(db.Integer, default=60)
    actual_duration_minutes = db.Column(db.Integer, nullable=True)

    # Notes
    notes = db.Column(db.Text, nullable=True)
    cancellation_reason = db.Column(db.Text, nullable=True)

    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'dock_id': self.dock_id,
            'dock': self.dock.to_dict() if self.dock else None,
            'shipment_id': self.shipment_id,
            'truck_id': self.truck_id,
            'scheduled_by': self.scheduled_by,
            'start_time': self.start_time.isoformat() if self.start_time else None,
            'end_time': self.end_time.isoformat() if self.end_time else None,
            'status': self.status,
            'activity_type': self.activity_type,
            'checked_in_at': self.checked_in_at.isoformat() if self.checked_in_at else None,
            'checked_out_at': self.checked_out_at.isoformat() if self.checked_out_at else None,
            'expected_duration_minutes': self.expected_duration_minutes,
            'actual_duration_minutes': self.actual_duration_minutes,
            'notes': self.notes,
            'cancellation_reason': self.cancellation_reason,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

    def check_in(self):
        self.checked_in_at = datetime.utcnow()
        self.status = 'in_progress'

    def check_out(self):
        self.checked_out_at = datetime.utcnow()
        self.status = 'completed'
        if self.checked_in_at:
            duration = self.checked_out_at - self.checked_in_at
            self.actual_duration_minutes = int(duration.total_seconds() / 60)

    def cancel(self, reason=None):
        self.status = 'cancelled'
        if reason:
            self.cancellation_reason = reason

    def __repr__(self):
        return f"<DockSchedule {self.dock_id} {self.start_time}–{self.end_time}>"

