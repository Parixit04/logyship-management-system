from datetime import datetime
import uuid
from extensions import db

class TrackingEvent(db.Model):
    __tablename__ = "tracking_events"
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    shipment_id = db.Column(db.String(36), db.ForeignKey("shipments.id"), nullable=False, index=True)
    status = db.Column(db.String(50), nullable=False)
    location = db.Column(db.String(200), nullable=True)
    description = db.Column(db.Text, nullable=True)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'shipment_id': self.shipment_id,
            'status': self.status,
            'location': self.location,
            'description': self.description,
            'timestamp': self.timestamp.isoformat() if self.timestamp else None
        }


class Shipment(db.Model):
    __tablename__ = "shipments"

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    tracking_number = db.Column(db.String(50), unique=True, nullable=False, index=True)

    shipment_type = db.Column(db.String(20), default="inbound")
    status = db.Column(db.String(30), default="pending")

    origin = db.Column(db.String(200), nullable=False)
    destination = db.Column(db.String(200), nullable=False)
    origin_address = db.Column(db.Text, nullable=True)
    destination_address = db.Column(db.Text, nullable=True)

    cargo_type = db.Column(db.String(50), nullable=False)
    cargo_description = db.Column(db.Text)

    weight_kg = db.Column(db.Float)
    volume_cbm = db.Column(db.Float)
    packages_count = db.Column(db.Integer, default=1)

    priority = db.Column(db.String(20), default="normal")

    expected_arrival = db.Column(db.DateTime)
    actual_arrival = db.Column(db.DateTime)
    expected_departure = db.Column(db.DateTime)
    actual_departure = db.Column(db.DateTime)

    truck_id = db.Column(db.String(36), db.ForeignKey("trucks.id"))
    dock_id = db.Column(db.String(36), db.ForeignKey("docks.id"))
    dock_schedule_id = db.Column(db.String(36), db.ForeignKey("dock_schedules.id"))

    driver_id = db.Column(db.String(36), db.ForeignKey("users.id"))
    customer_id = db.Column(db.String(36), db.ForeignKey("users.id"))
    created_by = db.Column(db.String(36), db.ForeignKey("users.id"), nullable=False)

    customer_reference = db.Column(db.String(100), nullable=True)
    notes = db.Column(db.Text)
    delay_reason = db.Column(db.Text)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships (explicit)
    creator = db.relationship(
        "User",
        foreign_keys=[created_by],
        back_populates="created_shipments"
    )

    customer = db.relationship(
        "User",
        foreign_keys=[customer_id],
        back_populates="customer_shipments"
    )

    driver = db.relationship(
        "User",
        foreign_keys=[driver_id],
        back_populates="driven_shipments"
    )

    events = db.relationship("TrackingEvent", backref="shipment_ref", lazy="dynamic", cascade="all, delete-orphan", order_by="desc(TrackingEvent.timestamp)")


    def update_status(self, new_status, reason=None, location=None, description=None):
        self.status = new_status
        if new_status == "delayed" and reason:
            self.delay_reason = reason
        if new_status == "at_dock":
            self.actual_arrival = datetime.utcnow()
        if new_status == "completed":
            self.actual_departure = datetime.utcnow()
        
        event = TrackingEvent(
            shipment_id=self.id,
            status=new_status,
            location=location or self.origin if new_status == 'pending' else None,
            description=description or reason or f"Shipment status updated to {new_status.replace('_', ' ').title()}"
        )
        db.session.add(event)

    def to_dict(self):
        """Convert shipment to dictionary"""
        return {
            'id': self.id,
            'tracking_number': self.tracking_number,
            'shipment_type': self.shipment_type,
            'status': self.status,
            'origin': self.origin,
            'destination': self.destination,
            'origin_address': self.origin_address,
            'destination_address': self.destination_address,
            'cargo_type': self.cargo_type,
            'cargo_description': self.cargo_description,
            'weight_kg': self.weight_kg,
            'volume_cbm': self.volume_cbm,
            'packages_count': self.packages_count,
            'priority': self.priority,
            'expected_arrival': self.expected_arrival.isoformat() if self.expected_arrival else None,
            'actual_arrival': self.actual_arrival.isoformat() if self.actual_arrival else None,
            'expected_departure': self.expected_departure.isoformat() if self.expected_departure else None,
            'actual_departure': self.actual_departure.isoformat() if self.actual_departure else None,
            'truck_id': self.truck_id,
            'dock_id': self.dock_id,
            'dock_schedule_id': self.dock_schedule_id,
            'driver_id': self.driver_id,
            'customer_id': self.customer_id,
            'created_by': self.created_by,
            'customer_reference': self.customer_reference,
            'notes': self.notes,
            'delay_reason': self.delay_reason,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }

    def __repr__(self):
        return f"<Shipment {self.tracking_number} - {self.status}>"
