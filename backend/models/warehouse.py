from datetime import datetime
import uuid
from extensions import db

class Warehouse(db.Model):
    __tablename__ = "logistics_warehouses"

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = db.Column(db.String(100), nullable=False)
    location = db.Column(db.String(255), nullable=False)
    capacity_sqft = db.Column(db.Float, nullable=False)
    manager_id = db.Column(db.String(36), db.ForeignKey("users.id"), nullable=True)
    status = db.Column(db.String(20), default="pending")  # pending, approved, rejected, maintenance

    # Optional detailed fields
    contact_phone = db.Column(db.String(20), nullable=True)
    contact_email = db.Column(db.String(120), nullable=True)
    operating_hours = db.Column(db.String(100), nullable=True)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    manager = db.relationship("User", foreign_keys=[manager_id])

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'location': self.location,
            'capacity_sqft': self.capacity_sqft,
            'manager_id': self.manager_id,
            'manager_name': f"{self.manager.first_name} {self.manager.last_name}" if self.manager else None,
            'status': self.status,
            'contact_phone': self.contact_phone,
            'contact_email': self.contact_email,
            'operating_hours': self.operating_hours,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }

    def __repr__(self):
        return f"<Warehouse {self.name} - {self.status}>"
